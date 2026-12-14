/**
 * The DatoCMS shapes the adapter accepts.
 *
 * Hand-written rather than derived from `gql.tada`'s generated types, for two
 * reasons: the adapter can then be tested with plain object fixtures and no
 * schema, and this file becomes the single written record of which DatoCMS field
 * names the site depends on. Every one of them should appear here and nowhere
 * else outside a query.
 */

/** A DatoCMS upload, as `FileFieldFragment` selects it. */
export type DatoAsset = {
  id: string
  url: string
  alt?: string | null
  width?: number | null
  height?: number | null
  title?: string | null
}

/** The authoring fields both image block types share. */
type DatoInlineImageFields = {
  caption?: string | null
  alignment?: string | null
  width?: string | null
  linkUrl?: string | null
  openInNewTab?: boolean | null
  alt?: string | null
}

/** The `external_image_block` record. */
export type DatoExternalImageBlock = DatoInlineImageFields & {
  __typename: "ExternalImageBlockRecord"
  id: string
  /** A Cloudinary upload serialized into a JSON field. */
  cloudinary?: unknown
  /** A bare Cloudinary URL, used when `cloudinary` is absent. */
  url?: string | null
}

/** The `image_block` record. */
export type DatoImageBlock = DatoInlineImageFields & {
  __typename: "ImageBlockRecord"
  id: string
  asset?: DatoAsset | null
}

/** The `image_gallery_block` record. */
export type DatoImageGalleryBlock = {
  __typename: "ImageGalleryBlockRecord"
  id: string
  assets: readonly DatoAsset[]
}

/** The `video_block` record. */
export type DatoVideoBlock = {
  __typename: "VideoBlockRecord"
  id: string
  asset?: DatoAsset | null
}

/**
 * The `link_button` record.
 *
 * `label` and `href` are required for the block to render; the adapter returns
 * null when either is missing. `variant` and `size` are optional presentation
 * props, and `openInNewTab` defaults to false. The fragment selects all five.
 */
export type DatoLinkButtonBlock = {
  __typename: "LinkButtonRecord"
  id: string
  label?: string | null
  href?: string | null
  variant?: string | null
  size?: string | null
  openInNewTab?: boolean | null
}

/** The `columns_block` record. */
export type DatoColumnsBlock = {
  __typename: "ColumnsBlockRecord"
  id: string
  /** A split preset key, or null when the field is empty. */
  split?: string | null
  /** A gap preset key, or null when the field is empty. */
  gap?: string | null
  /** A vertical-alignment key, or null when the field is empty. */
  alignment?: string | null
  /** The anchor id for the section, or null when the field is empty. */
  sectionId?: string | null
  /** The first column's document, or null when it was left empty. */
  columnOne?: DatoStructuredText | null
  /** The second column's document, or null when it was left empty. */
  columnTwo?: DatoStructuredText | null
}

/** The `anchor_link` block: a labelled link, embeddable in other blocks. */
export type DatoAnchorLinkBlock = {
  __typename: "AnchorLinkRecord"
  id: string
  /** The visible label; required for the block to render. */
  label?: string | null
  /** Absolute or site-relative URL; required for the block to render. */
  href?: string | null
  /** Whether the link opens in a new tab. */
  openInNewTab?: boolean | null
}

/** The `meta_item` block: one short string in the hero's dot-separated row. */
export type DatoMetaItemBlock = {
  __typename: "MetaItemRecord"
  id: string
  /** The short string, e.g. "Women's - D1, D2". */
  text?: string | null
}

/**
 * The `link_card` record: a headed side panel with an optional link and a short
 * row of links.
 *
 * `links` is a Modular Content field of `anchor_link` blocks.
 */
export type DatoLinkCardBlock = {
  __typename: "LinkCardRecord"
  id: string
  /** The card heading; required for the block to render. */
  title?: string | null
  /** Where the heading links, or null for plain text. */
  href?: string | null
  /** One short supporting line, or null. */
  summary?: string | null
  /** The ordered `anchor_link` blocks, or null when the card has none. */
  links?: readonly DatoAnchorLinkBlock[] | null
}

/**
 * The `cta_block` record: a heading, optional copy and one shared `link_button`.
 *
 * `action` arrives as a whole block record because it is a `single_block` field.
 */
export type DatoCtaBlock = {
  __typename: "CtaBlockRecord"
  id: string
  /** The panel heading; required for the block to render. */
  title?: string | null
  /** Supporting copy, or null. */
  text?: string | null
  /** The call-to-action button, or null when the editor left it empty. */
  action?: DatoLinkButtonBlock | null
}

/**
 * The `page_section` record: one authored section of a page.
 *
 * `content` is Structured Text, so its embedded blocks arrive as a union; the
 * adapter maps them one level deep. `reference` is deferred and absent from the
 * schema, so the type omits it.
 */
export type DatoPageSectionBlock = {
  __typename: "PageSectionRecord"
  id: string
  /** The section heading, or null. */
  title?: string | null
  /** A `light` / `dark` select value, or null when unset. */
  theme?: string | null
  /** The band colour override, or null. DatoCMS returns a colour object. */
  background?: { hex?: string | null } | null
  /** The section body, or null when the editor left it empty. */
  content?: DatoStructuredText | null
}

/**
 * The `external_media_block` record: one Cloudinary image or video, with an
 * optional separate source for narrow viewports.
 */
export type DatoExternalMediaBlock = {
  __typename: "ExternalMediaBlockRecord"
  id: string
  /** A Cloudinary upload serialized into a JSON field; its resource type decides image vs video. */
  desktop?: unknown
  /** A narrow-viewport upload of the same shape, or null when there is none. */
  mobile?: unknown
  /** Alt text for image sources, or null when none was authored. */
  alt?: string | null
  /** Whether a video plays on its own; null when the field is empty. */
  autoplay?: boolean | null
  /** Whether a video loops; null when the field is empty. */
  loop?: boolean | null
  /** Whether the media is above the fold; null when the field is empty. */
  priority?: boolean | null
}

/**
 * The `homepage_hero` model record: reusable hero content linked from a page.
 *
 * It is a model record, not a block, so it is deliberately absent from
 * `DatoBlockRecord`. `media` and both actions arrive as whole block records
 * because they are `single_block` fields.
 */
export type DatoHomepageHeroRecord = {
  __typename: "HomepageHeroRecord"
  id: string
  /** The headline, with `<em>` marking the gold words. */
  title?: string | null
  /** The single supporting sentence. */
  subline?: string | null
  /** The media block, or null when the editor left it empty. */
  media?: DatoExternalMediaBlock | null
  /** The primary action block, or null when the editor left it empty. */
  primaryAction?: DatoLinkButtonBlock | null
  /** The optional secondary action block. */
  secondaryAction?: DatoLinkButtonBlock | null
  /** The ordered `meta_item` blocks, or null when the hero has none. */
  metaItems?: readonly DatoMetaItemBlock[] | null
}

/** Any block record a content union can carry. */
export type DatoBlockRecord =
  | DatoExternalImageBlock
  | DatoImageBlock
  | DatoImageGalleryBlock
  | DatoVideoBlock
  | DatoLinkButtonBlock
  | DatoColumnsBlock
  | DatoExternalMediaBlock
  | DatoLinkCardBlock
  | DatoCtaBlock
  | DatoPageSectionBlock
  | DatoAnchorLinkBlock
  | DatoMetaItemBlock

/** A DatoCMS Structured Text field, as the queries select it. */
export type DatoStructuredText = {
  value: unknown
  blocks: readonly DatoBlockRecord[]
}
