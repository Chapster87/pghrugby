import type { LinkCardBlock } from "@/content/model"

/**
 * Canonical fixtures for the link-card demo.
 *
 * Plain objects, no CMS and no `__typename`: the same shape the adapter hands the
 * renderer.
 */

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
      { label: "Schedule", href: "/mens-schedule" },
      { label: "Standings", href: "/mens-standings" },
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
    links: [{ label: "Read the story", href: "/history" }],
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
