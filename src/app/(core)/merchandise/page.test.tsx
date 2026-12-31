import type { ReactNode } from "react"

import { decode } from "html-entities"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import MerchandisePage from "./page"
import {
  merchandiseIntro,
  merchandiseTitle,
  merchandiseVendors,
} from "./_data/vendors"

// The real Sidebar is an async server component that reads DatoCMS, so the
// layout is stubbed to a pass-through wrapper. This test is about the page's
// own content and the vendor cards it renders.
vi.mock("@layouts/sidebar", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

const html = renderToStaticMarkup(<MerchandisePage />)
// Character entities (e.g. the apostrophe in "Forge's") are decoded so the
// copy reads as the visitor sees it.
const text = decode(html)

describe("MerchandisePage", () => {
  it("renders the page title", () => {
    expect(text).toContain(merchandiseTitle)
  })

  it("renders the intro copy", () => {
    expect(text).toContain(merchandiseIntro)
  })

  it("renders a card for each of the three vendors", () => {
    expect(merchandiseVendors).toHaveLength(3)

    for (const vendor of merchandiseVendors) {
      expect(text).toContain(vendor.name)
      expect(text).toContain(vendor.description)
      expect(text).toContain(vendor.linkLabel)
    }
  })

  it("renders each vendor logo with a descriptive alt", () => {
    for (const vendor of merchandiseVendors) {
      expect(html).toContain(`alt="${vendor.logo.alt}"`)
      expect(html).toContain(encodeURIComponent(vendor.logo.src))
    }
  })

  it("links the logo and the CTA to the same storefront", () => {
    // Two links per card: the logo anchor (named by aria-label) and the CTA
    // button. The heading and description are not links.
    expect((html.match(/<a /g) ?? []).length).toBe(merchandiseVendors.length * 2)

    for (const vendor of merchandiseVendors) {
      expect(html).toContain(`aria-label="Visit the ${vendor.name} store"`)
    }
  })

  it("links each vendor out to its storefront in a new tab", () => {
    for (const vendor of merchandiseVendors) {
      const anchor = html.match(
        new RegExp(`<a[^>]*href="${escapeRegExp(vendor.url)}"[^>]*>`)
      )?.[0]

      expect(anchor, `${vendor.name} link missing`).toBeDefined()
      expect(anchor).toContain('target="_blank"')
      expect(anchor).toContain('rel="noopener noreferrer"')
    }
  })
})

/**
 * Escapes regex metacharacters in a literal string so a URL can be matched
 * exactly inside rendered HTML.
 */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}
