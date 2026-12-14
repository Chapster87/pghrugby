/**
 * The canonical content model.
 *
 * This is the contract every content source is mapped onto: the DatoCMS adapter
 * today, ForgeCMS natively later. Nothing here may name a CMS concept — no
 * `__typename`, no `cloudinary`, no `secure_url` — because a component that
 * understood those would have to understand every source at once, which is the
 * duplication this module exists to remove.
 *
 * The shapes are deliberately smaller than DatoCMS's. Three of its block types
 * describe an image and differ only in where the URL came from; here that is one
 * `image` block, and provenance is the adapter's problem.
 */

/** One image, with whatever dimensions the source could supply. */
export type ContentImage = {
  /** Absolute URL of the image. */
  src: string
  /** Alt text; an empty string when the source carries none. */
  alt: string
  /** Intrinsic width in pixels, or null when the source does not know it. */
  width: number | null
  /** Intrinsic height in pixels, or null when the source does not know it. */
  height: number | null
}

/** How an inline image sits in the prose. */
export type InlineImageAlignment = "left" | "center" | "right"

/** How wide an inline image renders. */
export type InlineImageWidth = "normal" | "wide" | "full"

/** A link wrapped around an inline image. */
export type InlineImageLink = {
  /** Absolute or site-relative URL. */
  href: string
  /** Whether the link opens in a new tab. */
  openInNewTab: boolean
}

/**
 * A single image in the flow of a record body.
 *
 * The caption is a string field, so a draft read carries stega in it; the
 * renderer must not trim or normalize it.
 */
export type InlineImageBlock = {
  kind: "inlineImage"
  /** The source record's id, stable across renders. */
  id: string
  image: ContentImage
  /** The caption, or null when the source carries none. */
  caption: string | null
  /** How the image sits in the prose. */
  alignment: InlineImageAlignment
  /** How wide the image renders. */
  width: InlineImageWidth
  /** The link wrapped around the image, or null when it has none. */
  link: InlineImageLink | null
}

/** A set of images rendered together. */
export type ImageGalleryBlock = {
  kind: "imageGallery"
  id: string
  images: ContentImage[]
}

/**
 * One external media asset: an image or a video, as the source describes it.
 *
 * `type` is the media's own kind, not a presentation choice, so the renderer
 * picks its element from it. A video's `poster` is the first-frame still the
 * adapter derived from the upload; an image's is null, because the image is its
 * own still. Dimensions are optional for the same reason they are on
 * `ContentImage`: a bare URL carries none.
 */
export type ExternalMediaSource = {
  /** Whether this source is an image or a video file. */
  type: "image" | "video"
  /** Absolute URL of the image, or of the video file. */
  src: string
  /** First-frame still for a video, or null for an image or an underivable one. */
  poster: string | null
  /** Intrinsic width in pixels, or null when the source does not know it. */
  width: number | null
  /** Intrinsic height in pixels, or null when the source does not know it. */
  height: number | null
}

/**
 * A Cloudinary-backed image or video, with an optional narrower-viewport source.
 *
 * `desktop` is required and is what renders at every width when `mobile` is
 * null. A video is decorative (`aria-hidden`): `alt` describes image sources
 * only, and `autoplay` / `loop` are ignored for an image.
 */
export type ExternalMediaBlock = {
  kind: "externalMedia"
  id: string
  /** The wide-viewport source; its type decides the media kind. */
  desktop: ExternalMediaSource
  /** The narrow-viewport source, or null to use `desktop` at every width. */
  mobile: ExternalMediaSource | null
  /** Alt text for the image sources, or null when none was authored. */
  alt: string | null
  /** Whether a video plays on its own. */
  autoplay: boolean
  /** Whether a video restarts when it ends. */
  loop: boolean
  /**
   * Whether the media is above the fold, so an image loads eagerly.
   * Ignored for a video, which the browser loads on its own schedule.
   */
  priority: boolean
}

/** A video file. */
export type VideoBlock = {
  kind: "video"
  id: string
  src: string
}

/**
 * A call-to-action link.
 *
 * `label` and `href` are required: a link button without either is not a link
 * button, so an adapter that cannot supply both must return null rather than an
 * empty button.
 */
export type LinkButtonBlock = {
  kind: "linkButton"
  id: string
  label: string
  href: string
  variant: string | null
  size: string | null
  openInNewTab: boolean
}

/** How a columns block divides its width between two columns. */
export type ColumnsSplit = "50/50" | "60/40" | "40/60" | "65/35" | "35/65"

/** The space between columns, in both the side-by-side and stacked layouts. */
export type ColumnsGap = "none" | "small" | "medium" | "large"

/** Where a column's content sits when the other column is taller. */
export type ColumnsAlignment = "top" | "middle" | "bottom"

/**
 * Two pieces of content placed side by side.
 *
 * `columns` is a list even though the source supplies exactly two: the shape is
 * the layout, and a third column later must not change the model. Each column is
 * a whole rich-text document, so an image with a caption and a paragraph are the
 * same kind of thing here — which is why one block covers both cases.
 *
 * A column may be null. An empty column keeps its cell, because the layout is
 * why the block exists; only a block with every column empty renders nothing.
 */
export type ColumnsBlock = {
  kind: "columns"
  id: string
  /**
   * An anchor id for the section, or null when the editor left it empty.
   *
   * Functional, not editorial: it lands in the DOM as `id`, so the adapter
   * strips stega from it. The source normalises it to a slug before it arrives.
   */
  sectionId: string | null
  /** How the available width is divided. */
  split: ColumnsSplit
  /** The gap between cells, also used when the columns stack. */
  gap: ColumnsGap
  /** Where a cell's content sits against the row's height. */
  alignment: ColumnsAlignment
  /** The columns in page order; null for an empty column. */
  columns: (RichText | null)[]
}

/**
 * A standalone anchor: a label, a URL and an optional new-tab flag.
 *
 * Used as an embed inside other blocks (a `link_card`'s link row, the hero's
 * meta row is a separate block because it carries no href), and registered in
 * the content registry so it can also be embedded in a body.
 */
export type AnchorLinkBlock = {
  kind: "anchorLink"
  id: string
  /** The visible label. */
  label: string
  /** Absolute or site-relative URL. */
  href: string
  /** Whether the link opens in a new tab. */
  openInNewTab: boolean
}

/** One short string inside a `meta_item`, rendered in the hero's dot-separated row. */
export type MetaItemBlock = {
  kind: "metaItem"
  id: string
  /** The short string, e.g. "Women's - D1, D2". */
  text: string
}

/**
 * A bordered side panel: a heading that may link out, a one-line summary, and a
 * short row of gold-underlined links.
 *
 * The motivating case is the two team cards in the homepage's "Forward With
 * Honor" band, but nothing here is team-specific. `href` is optional: with no
 * value the heading is plain text.
 */
export type LinkCardBlock = {
  kind: "linkCard"
  id: string
  /** The card heading, e.g. "Men's Team". */
  title: string
  /** Where the heading links, or null when it does not. */
  href: string | null
  /** One short supporting line, or null. */
  summary: string | null
  /** Up to four labelled links, rendered as a row. */
  links: AnchorLinkBlock[]
}

/**
 * A single call to action in a panel: a heading, optional copy, and one button.
 *
 * Deliberately generic — the same shape serves a newsletter, a volunteer call or
 * a donation. The button is a shared `link_button`, so there is one way to build
 * a button and its variant carries the styling.
 */
export type CtaBlock = {
  kind: "ctaBlock"
  id: string
  /** The panel heading. */
  title: string
  /** Supporting copy, or null. */
  text: string | null
  /** The single call-to-action button. */
  action: LinkButtonBlock
}

/** The band treatment of a page section. */
export type PageSectionTheme = "light" | "dark"

/**
 * One CMS-authored section of a page: an optional heading over a body of prose
 * and embedded blocks.
 *
 * A `page_section` is a block, not a record: it exists once per page with
 * page-specific content, so it cannot be referenced from a link field. Sections
 * reach the page through an ordered Modular Content field, not a link.
 *
 * The body is ordinary rich text, so the section composes from the same embeds
 * any body accepts — `link_card`, `cta_block`, `link_button`, the media blocks
 * and `columns_block` — plus the section's own `title`, `theme` and optional
 * `background` override.
 */
export type PageSectionBlock = {
  kind: "pageSection"
  id: string
  /** The section heading, or null when the editor left it empty. */
  title: string | null
  /** The section body, or null when the editor left it empty. */
  content: RichText | null
  /** The band treatment; text colour follows it. */
  theme: PageSectionTheme
  /**
   * A hex colour overriding the theme's band background, or null. Text colour
   * still follows `theme`, so the value must keep that text at 4.5:1.
   */
  background: string | null
}

/** Any block embedded in a record's structured text. */
export type ContentBlock =
  | InlineImageBlock
  | ImageGalleryBlock
  | VideoBlock
  | LinkButtonBlock
  | ColumnsBlock
  | ExternalMediaBlock
  | LinkCardBlock
  | CtaBlock
  | PageSectionBlock
  | AnchorLinkBlock
  | MetaItemBlock

/** The discriminant every block carries. */
export type ContentBlockKind = ContentBlock["kind"]

/**
 * A reusable homepage hero record.
 *
 * The hero is a model, not a block: editors author a record once and a page
 * selects it with a single link. It is therefore *not* a member of
 * `ContentBlock` and never goes through `RenderBlocks` or the block registry.
 *
 * Its title keeps the `<em>` markers as written; the renderer parses only that
 * tag and shows every other character as text (`parseHeadline`).
 */
export type HomepageHero = {
  /** The record id. */
  id: string
  /** The headline, with `<em>` marking the stadium-gold words. */
  title: string
  /** The single supporting sentence under the headline. */
  subline: string
  /** The full-bleed media behind the overlay. Always above the fold. */
  media: ExternalMediaBlock
  /** The primary call to action. */
  primaryAction: LinkButtonBlock
  /** The secondary call to action, or null when the hero has only one. */
  secondaryAction: LinkButtonBlock | null
  /** Up to four short strings, rendered in a dot-separated row. */
  meta: MetaItemBlock[]
}

/**
 * A reference to a record embedded in structured text.
 *
 * A record exists independently of the content that mentions it, so this carries
 * a reference rather than the record's fields and the renderer resolves it. No
 * record renderers ship yet — no content field currently allows a record link —
 * but the seam exists so adding one stays additive.
 */
export type ContentRecordRef = {
  kind: "record"
  /** The source model's key, e.g. `page` or `article`. */
  model: string
  id: string
}

/** Anything that can appear in the flow of a record's body. */
export type ContentNode = ContentBlock | ContentRecordRef

/**
 * A rich-text document, kept opaque.
 *
 * `document` is the source CMS's own structured-text value, passed through
 * untouched: normalizing a full rich-text AST buys little, and it is the part
 * least likely to differ between sources. `blocks` is the canonical form of the
 * document's embeds, keyed by source id, so the renderer can resolve an embed
 * without mapping it a second time.
 */
export type RichText = {
  document: unknown
  blocks: Readonly<Record<string, ContentBlock>>
}
