import type {
  ExternalMediaBlock,
  HomepageHero,
  LinkButtonBlock,
  MetaItemBlock,
} from "@/content/model"

/**
 * Canonical fixtures for the hero demo.
 *
 * Plain objects: no CMS, no `__typename`, no Cloudinary JSON. The media URLs
 * point at Cloudinary's public demo account so they really load; the copy is
 * the club's own hero copy, reused from the live homepage.
 */

function button(
  id: string,
  overrides: Partial<Omit<LinkButtonBlock, "kind" | "id">> = {}
): LinkButtonBlock {
  return {
    kind: "linkButton",
    id,
    label: "Join the team",
    href: "/contact",
    variant: "primary",
    size: null,
    openInNewTab: false,
    ...overrides,
  }
}

const videoMedia: ExternalMediaBlock = {
  kind: "externalMedia",
  id: "hero-media-video",
  desktop: {
    type: "video",
    src: "https://res.cloudinary.com/demo/video/upload/dog.mp4",
    poster: "https://res.cloudinary.com/demo/video/upload/so_0/dog.jpg",
    width: null,
    height: null,
  },
  mobile: null,
  alt: null,
  autoplay: true,
  loop: true,
  priority: true,
}

const imageMedia: ExternalMediaBlock = {
  kind: "externalMedia",
  id: "hero-media-image",
  desktop: {
    type: "image",
    src: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    poster: null,
    width: 1200,
    height: 800,
  },
  mobile: null,
  alt: "Players training on a Pittsburgh pitch",
  autoplay: false,
  loop: false,
  priority: true,
}

/** A meta item fixture: one short string in the hero's dot-separated row. */
function metaItem(id: string, text: string): MetaItemBlock {
  return { kind: "metaItem", id, text }
}

const defaultMeta: MetaItemBlock[] = [
  metaItem("hero-meta-womens", "Women's - D1, D2"),
  metaItem("hero-meta-mens", "Men's - D1, D3, D4"),
  metaItem("hero-meta-pittsburgh", "Pittsburgh, PA"),
]

/** Every hero variant worth eyeballing, keyed by name. */
export const heroVariants = {
  video: {
    id: "hero-video",
    title: "Forged in <em>Pittsburgh.</em>",
    subline:
      "A historic Pittsburgh rugby club with three men's teams and two women's teams - competing, developing, and building the game.",
    media: videoMedia,
    primaryAction: button("hero-video-primary"),
    secondaryAction: button("hero-video-secondary", {
      label: "See fixtures",
      href: "/mens-schedule",
      variant: "secondary",
    }),
    meta: defaultMeta,
  } satisfies HomepageHero,
  imageSingleAction: {
    id: "hero-image-single",
    title: "Forged in <em>Pittsburgh.</em>",
    subline:
      "A historic Pittsburgh rugby club with three men's teams and two women's teams.",
    media: imageMedia,
    primaryAction: button("hero-image-primary"),
    secondaryAction: null,
    meta: defaultMeta,
  } satisfies HomepageHero,
  minimal: {
    id: "hero-minimal",
    title: "Forged in <em>Pittsburgh.</em>",
    subline: "Three men's teams and two women's teams.",
    media: imageMedia,
    primaryAction: button("hero-minimal-primary"),
    secondaryAction: null,
    meta: [],
  } satisfies HomepageHero,
} as const
