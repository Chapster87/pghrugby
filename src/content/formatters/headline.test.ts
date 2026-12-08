import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { parseHeadline } from "./headline"

/**
 * Render a parsed headline the way the hero does, so the assertions see the
 * escaped HTML React actually produces rather than a node tree.
 */
function render(title: string): string {
  return renderToStaticMarkup(createElement("h1", null, parseHeadline(title)))
}

describe("parseHeadline", () => {
  it("renders plain text unchanged", () => {
    expect(render("Forged in Pittsburgh.")).toBe(
      "<h1>Forged in Pittsburgh.</h1>"
    )
  })

  it("renders the words inside one em run as emphasis", () => {
    expect(render("Forged in <em>Pittsburgh.</em>")).toBe(
      "<h1>Forged in <em>Pittsburgh.</em></h1>"
    )
  })

  it("rejects a nested tag set instead of parsing it", () => {
    expect(render("<em><em>Pittsburgh.</em></em>")).toBe(
      "<h1>&lt;em&gt;&lt;em&gt;Pittsburgh.&lt;/em&gt;&lt;/em&gt;</h1>"
    )
  })

  it("rejects an unclosed em tag", () => {
    expect(render("Forged in <em>Pittsburgh.")).toBe(
      "<h1>Forged in &lt;em&gt;Pittsburgh.</h1>"
    )
  })

  it("rejects any other tag", () => {
    expect(render("Forged in <strong>Pittsburgh.</strong>")).toBe(
      "<h1>Forged in &lt;strong&gt;Pittsburgh.&lt;/strong&gt;</h1>"
    )
  })

  it("rejects two em runs instead of parsing the first", () => {
    expect(render("<em>One.</em> and <em>Two.</em>")).toBe(
      "<h1>&lt;em&gt;One.&lt;/em&gt; and &lt;em&gt;Two.&lt;/em&gt;</h1>"
    )
  })

  it("rejects an empty em run", () => {
    expect(render("Forged in <em></em>Pittsburgh.")).toBe(
      "<h1>Forged in &lt;em&gt;&lt;/em&gt;Pittsburgh.</h1>"
    )
  })

  it("keeps the text after the closing tag intact", () => {
    expect(render("Forged in <em>Pittsburgh.</em> and then home.")).toBe(
      "<h1>Forged in <em>Pittsburgh.</em> and then home.</h1>"
    )
  })

  it("escapes a script tag rather than executing it", () => {
    expect(render("<script>alert(1)</script>")).toBe(
      "<h1>&lt;script&gt;alert(1)&lt;/script&gt;</h1>"
    )
  })
})
