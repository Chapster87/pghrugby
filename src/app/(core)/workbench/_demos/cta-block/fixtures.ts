import type { CtaBlock, LinkButtonBlock } from "@/content/model"

/**
 * Canonical fixtures for the cta-block demo. Plain objects, no CMS.
 */

/** A link button fixture. */
function button(
  id: string,
  overrides: Partial<Omit<LinkButtonBlock, "kind" | "id">> = {}
): LinkButtonBlock {
  return {
    kind: "linkButton",
    id,
    label: "Subscribe",
    href: "https://example.test/subscribe",
    variant: "primary",
    size: null,
    openInNewTab: true,
    ...overrides,
  }
}

/** One cta block, with the defaults filled in. */
function cta(
  id: string,
  overrides: Partial<Omit<CtaBlock, "kind" | "id">> = {}
): CtaBlock {
  return {
    kind: "ctaBlock",
    id,
    title: "Stay close to the Forge",
    text: "Join our newsletter for club updates, competition results, and upcoming events.",
    action: button(`${id}-action`),
    ...overrides,
  }
}

/** Every cta variant the component supports. */
export const ctaBlockVariants = {
  withText: cta("cta-with-text"),
  withoutText: cta("cta-without-text", {
    title: "Volunteer with the Forge",
    text: null,
    action: button("cta-without-text-action", {
      label: "Get involved",
      href: "/contact",
      openInNewTab: false,
    }),
  }),
} satisfies Record<string, CtaBlock>
