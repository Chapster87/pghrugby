import type { AnchorLinkBlock, LinkCardBlock } from "@/content/model"

/**
 * Canonical fixtures for the link-card demo.
 *
 * Plain objects, no CMS and no `__typename`: the same shape the adapter hands the
 * renderer.
 */

/** An anchor link fixture. */
function anchorLink(
  id: string,
  label: string,
  href: string,
  openInNewTab = false
): AnchorLinkBlock {
  return { kind: "anchorLink", id, label, href, openInNewTab }
}

/** One link card, with the defaults filled in. */
function card(
  id: string,
  overrides: Partial<Omit<LinkCardBlock, "kind" | "id">> = {}
): LinkCardBlock {
  return {
    kind: "linkCard",
    id,
    title: "Men's Team",
    href: "/mens-team",
    summary: "Competitive rugby across the men's divisions.",
    links: [
      anchorLink("link-card-schedule", "Schedule", "/mens-schedule"),
      anchorLink("link-card-standings", "Standings", "/mens-standings"),
    ],
    ...overrides,
  }
}

/** Every link-card variant the component supports. */
export const linkCardVariants = {
  linked: card("link-card-linked"),
  plainTitle: card("link-card-plain", {
    title: "Club History",
    href: null,
    summary: "A heading with no destination renders as plain text.",
    links: [anchorLink("link-card-story", "Read the story", "/history")],
  }),
  noSummary: card("link-card-no-summary", {
    title: "Women's Team",
    href: "/womens-team",
    summary: null,
  }),
  noLinks: card("link-card-no-links", {
    title: "Volunteer",
    href: "/contact",
    summary: "A card with only a heading and a summary.",
    links: [],
  }),
} satisfies Record<string, LinkCardBlock>
