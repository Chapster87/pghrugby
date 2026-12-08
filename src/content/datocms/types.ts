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
 * `label` and `href` are not in the DatoCMS model yet — the block carries
 * presentation props only. They are declared optional so the adapter compiles
 * and returns null today, then starts rendering without a code change once the
 * fields exist and the fragment selects them.
 *
 * `testField` is deliberately absent: it is an unused experiment, not content.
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
 * The `hero` block record: the homepage's page-scoped hero.
 *
 * `media` and both actions arrive as whole block records, not id arrays, because
 * they are `single_block` fields. `metaItems` is the JSON list renamed from the
 * reserved `meta` api_key.
 */
export type DatoHeroRecord = {
  __typename: "HeroRecord"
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
  /** Up to four short strings, authored as a JSON array. */
  metaItems?: unknown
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
  | DatoHeroRecord

/** A DatoCMS Structured Text field, as the queries select it. */
export type DatoStructuredText = {
  value: unknown
  blocks: readonly DatoBlockRecord[]
}
