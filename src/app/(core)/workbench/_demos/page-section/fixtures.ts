import type {
  AnchorLinkBlock,
  ContentBlock,
  CtaBlock,
  LinkButtonBlock,
  LinkCardBlock,
  PageSectionBlock,
  RichText,
} from "@/content/model"

/** An anchor link fixture. */
function anchorLink(
  id: string,
  label: string,
  href: string,
  openInNewTab = false
): AnchorLinkBlock {
  return { kind: "anchorLink", id, label, href, openInNewTab }
}

/**
 * Canonical fixtures for the page-section demo.
 *
 * The main specimen reconstructs the legacy "Forward With Honor" band from the
 * real copy so the demo proves the whole shape: heading, intro prose, two link
 * cards side by side, fine print, and the newsletter cta — all authored as one
 * section body.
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
    href: "https://pghrugby.us10.list-manage.com/subscribe?u=00d6da5b4f0c90d626366c7e8&id=45a42c9944",
    variant: "primary",
    size: null,
    openInNewTab: true,
    ...overrides,
  }
}

const mensCard: LinkCardBlock = {
  kind: "linkCard",
  id: "page-section-mens",
  title: "Men's Team",
  href: "/mens-team",
  summary: "Competitive rugby across the men's divisions.",
  links: [
    anchorLink("page-section-mens-schedule", "Schedule", "/mens-schedule"),
    anchorLink("page-section-mens-standings", "Standings", "/mens-standings"),
  ],
}

const womensCard: LinkCardBlock = {
  kind: "linkCard",
  id: "page-section-womens",
  title: "Women's Team",
  href: "/womens-team",
  summary: "Competitive rugby across the women's divisions.",
  links: [
    anchorLink("page-section-womens-schedule", "Schedule", "/womens-schedule"),
    anchorLink("page-section-womens-standings", "Standings", "/womens-standings"),
  ],
}

const newsletter: CtaBlock = {
  kind: "ctaBlock",
  id: "page-section-newsletter",
  title: "Stay close to the Forge",
  text: "Join our newsletter for club updates, competition results, and upcoming events.",
  action: button("page-section-newsletter-action"),
}

/** One node in the demo document: a paragraph, or an embedded block. */
type Node = { p: string } | { block: ContentBlock }

/**
 * Build a canonical rich-text document from a linear list of nodes.
 *
 * Paragraphs and block references are interleaved in author order; the canonical
 * blocks are keyed by id, the way the adapter hands them to the renderer.
 *
 * @param nodes - The document's nodes, in order.
 * @returns The canonical rich text.
 */
function contentFrom(nodes: Node[]): RichText {
  const children: unknown[] = []
  const blockRefs: { id: string }[] = []
  const blocks: Record<string, ContentBlock> = {}

  for (const node of nodes) {
    if ("p" in node) {
      children.push({
        type: "paragraph",
        children: [{ type: "span", value: node.p }],
      })
    } else {
      children.push({ type: "block", item: node.block.id })
      blockRefs.push({ id: node.block.id })
      blocks[node.block.id] = node.block
    }
  }

  return {
    document: {
      value: { schema: "dast", document: { type: "root", children } },
      blocks: blockRefs,
    },
    blocks,
  }
}

const forwardContent = contentFrom([
  { p: "Welcome to the Pittsburgh Forge Rugby Club." },
  {
    p: "Proudly rooted in Pittsburgh since 1964, the Forge is one of the largest and most dynamic rugby clubs in the Midwest. We field three competitive men's teams and two outstanding women's teams — five divisions across Men's D1, D3, and D4 and Women's D1 and D2.",
  },
  {
    p: "Our teams compete in Midwest Division 1 with regular playoff appearances and national recognition, including a current #4 national ranking for our Women's side.",
  },
  { block: mensCard },
  { block: womensCard },
  {
    p: "PFRC is a 501c3 non-profit organization dedicated to fostering participation in Rugby Union in and around the City of Pittsburgh. Currently, we compete in five divisions; Men's Division 1, 3, and 4 and Women's Division 1 & 2.",
  },
  { p: "Stay posted for future expansion of our senior & youth competitions." },
  { block: newsletter },
])

/** Every page-section variant the component supports. */
export const pageSectionVariants = {
  forwardWithHonor: {
    kind: "pageSection",
    id: "page-section-forward",
    title: "Forward With Honor.",
    content: forwardContent,
    theme: "light",
    background: null,
  } satisfies PageSectionBlock,
  dark: {
    kind: "pageSection",
    id: "page-section-dark",
    title: "Forward With Honor.",
    content: forwardContent,
    theme: "dark",
    background: null,
  } satisfies PageSectionBlock,
  backgroundOverride: {
    kind: "pageSection",
    id: "page-section-background",
    title: "A custom background",
    content: contentFrom([
      {
        p: "The background field overrides only the band colour. Text colour still follows the theme, so the chosen colour must keep that text at 4.5:1 contrast.",
      },
    ]),
    theme: "light",
    background: "#f8f9fa",
  } satisfies PageSectionBlock,
} as const
