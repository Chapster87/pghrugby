import type {
  AnchorLinkBlock,
  ColumnsAlignment,
  ColumnsGap,
  ColumnsSplit,
  ContentBlock,
  ContentImage,
  ExternalMediaSource,
  HomepageHero,
  InlineImageAlignment,
  InlineImageBlock,
  InlineImageWidth,
  MetaItemBlock,
  PageSectionTheme,
  RichText,
} from "@/content/model"

import type {
  DatoAnchorLinkBlock,
  DatoAsset,
  DatoBlockRecord,
  DatoHomepageHeroRecord,
  DatoMetaItemBlock,
  DatoStructuredText,
} from "./types"

/**
 * The Cloudinary upload DatoCMS serializes into
 * `external_image_block.cloudinary`. Only the fields the site reads are named;
 * the rest of the upload is ignored.
 */
type CloudinaryUpload = {
  secure_url?: unknown
  public_id?: unknown
  resource_type?: unknown
  width?: unknown
  height?: unknown
}

/**
 * Narrow a JSON field to a Cloudinary upload.
 *
 * `cloudinary` is a `JsonField`, so its shape is unverified at the type level.
 * The caller still checks every field it reads: a cast here would turn a
 * malformed upload into a render-time crash rather than a missing image.
 *
 * @param value - The raw JSON field.
 * @returns The upload, or null when the field is not an object.
 */
function readCloudinaryUpload(value: unknown): CloudinaryUpload | null {
  if (typeof value !== "object" || value === null) return null
  return value as CloudinaryUpload
}

/**
 * Map a Cloudinary upload to a canonical image.
 *
 * Dimensions come from the upload's own fields, never from parsing the URL. A
 * draft read carries Content-Link stega, which rewrites string fields, so a
 * regex over `secure_url` would silently stop matching in preview while looking
 * correct in production.
 *
 * @param value - The raw `cloudinary` JSON field.
 * @returns The image, or null when the upload carries no usable URL.
 */
function cloudinaryImage(
  value: unknown,
  altOverride?: string | null
): ContentImage | null {
  const upload = readCloudinaryUpload(value)
  if (!upload) return null

  const src = typeof upload.secure_url === "string" ? upload.secure_url : null
  if (!src) return null

  return {
    src,
    // @TODO: `public_id` is a filename, not alt text. Replace with real alt text
    // once editors can supply it for external images.
    alt:
      altOverride ??
      (typeof upload.public_id === "string" ? upload.public_id : ""),
    width: typeof upload.width === "number" ? upload.width : null,
    height: typeof upload.height === "number" ? upload.height : null,
  }
}

/**
 * Map a DatoCMS upload to a canonical image.
 *
 * @param asset - The upload, or null/undefined when the field is empty.
 * @returns The image, or null when the upload carries no URL.
 */
function assetImage(
  asset: DatoAsset | null | undefined,
  altOverride?: string | null
): ContentImage | null {
  if (!asset?.url) return null

  return {
    src: asset.url,
    alt: altOverride ?? asset.alt ?? "",
    width: asset.width ?? null,
    height: asset.height ?? null,
  }
}

/**
 * Derive a video's first-frame poster URL from its Cloudinary upload.
 *
 * Cloudinary serves a still at
 * `…/video/upload/<transformation>/so_0/<version>/<public_id>.jpg`. The poster is
 * built by reusing everything between `/video/upload/` and the public id the
 * source supplied — the transformation path and version — and inserting the
 * `so_0` seek transformation after any signed-delivery prefix
 * (`s--<signature>--`), which must stay first or the signed upload returns 401.
 *
 * The URL is only parsed after stega is stripped: a draft read would otherwise
 * leave invisible characters inside the marker and silently stop matching. Any
 * URL the upload cannot describe — no public id, a different file name, a
 * non-video path — yields null rather than a broken poster link.
 *
 * @param upload - The Cloudinary video upload.
 * @returns The poster URL, or null when it cannot be derived.
 */
function cloudinaryVideoPoster(upload: CloudinaryUpload): string | null {
  const secureUrl =
    typeof upload.secure_url === "string" ? stripStega(upload.secure_url) : null
  const publicId =
    typeof upload.public_id === "string" ? stripStega(upload.public_id) : null
  if (!secureUrl || !publicId) return null

  const marker = "/video/upload/"
  const markerIndex = secureUrl.indexOf(marker)
  if (markerIndex < 0) return null

  const head = secureUrl.slice(0, markerIndex + marker.length)
  const rest = secureUrl.slice(markerIndex + marker.length).split("?")[0]
  const cleanId = publicId.replace(/^\/+/, "")

  // Everything before the public id is the transformation path, the version and
  // any signature. The URL must end with `<public_id>.<extension>`; when it does
  // not, the upload's own fields describe a different file and a poster built
  // from them would be a guess.
  const idIndex = rest.indexOf(cleanId)
  if (idIndex < 0) return null

  const prefix = rest.slice(0, idIndex)
  const filename = rest.slice(idIndex)
  const extension = filename.slice(filename.lastIndexOf("."))
  if (!filename.startsWith(`${cleanId}.`) || !extension) return null

  // Keep the signature first: it signs everything that follows.
  const signature = prefix.match(/^s--[^/]+--\//)
  const insertAt = signature ? signature[0].length : 0
  const withSeek = prefix.slice(0, insertAt) + "so_0/" + prefix.slice(insertAt)

  return `${head}${withSeek}${cleanId}.jpg`
}

/**
 * Map a Cloudinary upload to a canonical external media source.
 *
 * `resource_type` is what decides image vs video; an absent or unknown value is
 * treated as an image, because only a video needs the video element and its
 * poster. The poster is never authored: it is derived from the upload, the same
 * way the URL and dimensions are.
 *
 * @param value - The raw JSON field holding the upload.
 * @returns The source, or null when the field carries no usable URL.
 */
function cloudinaryMedia(value: unknown): ExternalMediaSource | null {
  const upload = readCloudinaryUpload(value)
  if (!upload) return null

  const src =
    typeof upload.secure_url === "string" ? stripStega(upload.secure_url) : null
  if (!src) return null

  const isVideo =
    typeof upload.resource_type === "string" &&
    stripStega(upload.resource_type) === "video"

  return {
    type: isVideo ? "video" : "image",
    src,
    poster: isVideo ? cloudinaryVideoPoster(upload) : null,
    width: typeof upload.width === "number" ? upload.width : null,
    height: typeof upload.height === "number" ? upload.height : null,
  }
}

/** The authoring fields both image block types share. */
type InlineImageFields = {
  id: string
  caption?: string | null
  alignment?: string | null
  width?: string | null
  linkUrl?: string | null
  openInNewTab?: boolean | null
}

/**
 * Content-Link stega characters.
 *
 * A draft read rewrites every string with invisible metadata. The enum and URL
 * fields are functional, not editorial: an alignment compared raw to `"left"`
 * silently falls back to the default, and a stega-laden href does not navigate.
 * Text content (`caption`, `alt`) is left untouched so click-to-edit still works.
 *
 * The set mirrors the encoding `@datocms/content-link` bundles from
 * `@vercel/stega`: U+200B–U+200D, U+2060–U+2063, U+FEFF and U+1D173–U+1D17A.
 */
const STEGA = /[\u200B-\u200D\u2060-\u2063\uFEFF\u{1D173}-\u{1D17A}]/gu

/**
 * Remove stega from a functional field before comparing or using it.
 *
 * @param value - The source-supplied value, possibly carrying stega.
 * @returns The clean value.
 */
function stripStega(value: string): string {
  return value.replace(STEGA, "")
}

/**
 * Narrow a source-supplied alignment to one the renderer understands.
 *
 * The canonical model keeps the vocabulary closed; an unknown value falls back
 * to `center` rather than reaching the component and producing no class.
 *
 * @param value - The source-supplied value, or null.
 * @returns A value the component accepts.
 */
function narrowAlignment(
  value: string | null | undefined
): InlineImageAlignment {
  const plain = value ? stripStega(value) : value
  return plain === "left" || plain === "right" ? plain : "center"
}

/**
 * Narrow a source-supplied width to one the renderer understands.
 *
 * @param value - The source-supplied value, or null.
 * @returns A value the component accepts.
 */
function narrowWidth(value: string | null | undefined): InlineImageWidth {
  const plain = value ? stripStega(value) : value
  return plain === "wide" || plain === "full" ? plain : "normal"
}

/**
 * Narrow a source-supplied split to one the renderer understands.
 *
 * The canonical model keeps the vocabulary closed, so an unknown value falls
 * back to `50/50` rather than reaching the component and producing no class.
 *
 * @param value - The source-supplied value, or null.
 * @returns A value the component accepts.
 */
function narrowSplit(value: string | null | undefined): ColumnsSplit {
  const plain = value ? stripStega(value) : value

  switch (plain) {
    case "60/40":
    case "40/60":
    case "65/35":
    case "35/65":
      return plain
    default:
      return "50/50"
  }
}

/**
 * Narrow a source-supplied gap to one the renderer understands.
 *
 * @param value - The source-supplied value, or null.
 * @returns A value the component accepts.
 */
function narrowGap(value: string | null | undefined): ColumnsGap {
  const plain = value ? stripStega(value) : value

  switch (plain) {
    case "none":
    case "small":
    case "large":
      return plain
    default:
      return "medium"
  }
}

/**
 * Narrow a source-supplied vertical alignment to one the renderer understands.
 *
 * @param value - The source-supplied value, or null.
 * @returns A value the component accepts.
 */
function narrowColumnsAlignment(
  value: string | null | undefined
): ColumnsAlignment {
  const plain = value ? stripStega(value) : value

  switch (plain) {
    case "middle":
    case "bottom":
      return plain
    default:
      return "top"
  }
}

/**
 * Read a section id, or null when the field is empty.
 *
 * The id is functional: it becomes the block's `id` attribute and the target of
 * an anchor link, so stega is stripped — a draft read would otherwise produce
 * an id no `#fragment` could match. Whitespace alone counts as empty.
 *
 * @param value - The source-supplied value, or null.
 * @returns The id, or null.
 */
function readSectionId(value: string | null | undefined): string | null {
  if (!value) return null

  const plain = stripStega(value).trim()
  return plain.length > 0 ? plain : null
}

/**
 * Read an optional editorial string, or null when it is blank.
 *
 * Editorial text is left un-stripped so Content Link click-to-edit still works;
 * only the emptiness check strips stega, so a draft value that is whitespace
 * (plus metadata) counts as empty rather than rendering an empty element.
 *
 * @param value - The source-supplied value, or null.
 * @returns The value as authored, or null when it carries no visible text.
 */
function readOptionalText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null
  return stripStega(value).trim().length > 0 ? value : null
}

/**
 * Narrow a source-supplied theme to one the renderer understands.
 *
 * The canonical model keeps the vocabulary closed, so anything that is not
 * explicitly `dark` falls back to `light` rather than reaching the component and
 * producing no band class.
 *
 * @param value - The source-supplied value, or null.
 * @returns A value the component accepts.
 */
function narrowPageSectionTheme(
  value: string | null | undefined
): PageSectionTheme {
  const plain = value ? stripStega(value) : value
  return plain === "dark" ? "dark" : "light"
}

/**
 * Map an `anchor_link` record to the canonical block.
 *
 * Returns null when either the label or the href is missing: a link with no
 * destination is not a link, and rendering one would put a dead control on the
 * page. Stega is stripped from both fields, because the href is emitted as-is.
 */
function toAnchorLink(record: DatoAnchorLinkBlock): AnchorLinkBlock | null {
  const label = record.label ? stripStega(record.label).trim() : ""
  const href = record.href ? stripStega(record.href).trim() : ""
  if (!label || !href) return null

  return {
    kind: "anchorLink",
    id: record.id,
    label,
    href,
    openInNewTab: record.openInNewTab === true,
  }
}

/**
 * Map an `anchor_link` list field to canonical blocks.
 *
 * The canonical model promises at most four display-ready links: the adapter
 * caps the list rather than trusting the field's configuration, and drops any
 * entry that does not map.
 */
function readAnchorLinks(
  records: readonly DatoAnchorLinkBlock[] | null | undefined
): AnchorLinkBlock[] {
  if (!records?.length) return []

  const links: AnchorLinkBlock[] = []
  for (const record of records) {
    const link = toAnchorLink(record)
    if (!link) continue
    links.push(link)
    if (links.length === 4) break
  }
  return links
}

/**
 * Map a `meta_item` list field to canonical blocks.
 *
 * Capped at four like the links above; blanks are dropped.
 */
function readMetaItems(
  records: readonly DatoMetaItemBlock[] | null | undefined
): MetaItemBlock[] {
  if (!records?.length) return []

  const items: MetaItemBlock[] = []
  for (const record of records) {
    const text = record.text ? stripStega(record.text).trim() : ""
    if (!text) continue
    items.push({ kind: "metaItem", id: record.id, text })
    if (items.length === 4) break
  }
  return items
}

/**
 * Read an optional functional string (a colour or URL), or null when blank.
 *
 * Unlike editorial text, these values are compared or emitted as-is, so stega is
 * stripped: a draft colour would otherwise be an invalid CSS value. The value is
 * taken as `unknown` because a JSON-backed field's shape is unverified — a
 * non-string is dropped rather than reaching `.trim()`.
 *
 * @param value - The source-supplied value.
 * @returns The clean string, or null.
 */
function readFunctionalString(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null

  const plain = stripStega(value).trim()
  return plain.length > 0 ? plain : null
}

/**
 * Map an image record's authoring fields onto the canonical inline image.
 *
 * @param record - The block record's shared fields.
 * @param image - The resolved image.
 * @returns The canonical inline image block.
 */
function toInlineImage(
  record: InlineImageFields,
  image: ContentImage
): InlineImageBlock {
  return {
    kind: "inlineImage",
    id: record.id,
    image,
    caption: record.caption ?? null,
    alignment: narrowAlignment(record.alignment),
    width: narrowWidth(record.width),
    link: record.linkUrl
      ? {
          href: stripStega(record.linkUrl),
          openInNewTab: record.openInNewTab ?? false,
        }
      : null,
  }
}

/**
 * Map one DatoCMS block record to a canonical block.
 *
 * Returns null for anything that cannot render: an empty image field, a gallery
 * with no usable images, a video with no asset, a link button missing its label
 * or href. Returning null rather than an empty block keeps the renderer from
 * emitting stray wrappers around nothing.
 *
 * @param record - The block record, discriminated by `__typename`.
 * @returns The canonical block, or null when there is nothing to render.
 */
export function toContentBlock(record: DatoBlockRecord): ContentBlock | null {
  switch (record.__typename) {
    case "ExternalImageBlockRecord": {
      // Prefer the structured upload; fall back to the bare URL with unknown
      // dimensions, which the image component renders responsively. The URL is
      // never parsed — see `cloudinaryImage`.
      const image =
        cloudinaryImage(record.cloudinary, record.alt) ??
        (record.url
          ? {
              src: record.url,
              alt: record.alt ?? "",
              width: null,
              height: null,
            }
          : null)

      return image ? toInlineImage(record, image) : null
    }

    case "ImageBlockRecord": {
      const image = assetImage(record.asset, record.alt)
      return image ? toInlineImage(record, image) : null
    }

    case "ImageGalleryBlockRecord": {
      const images = record.assets
        .map((asset) => assetImage(asset))
        .filter((image): image is ContentImage => image !== null)

      return images.length > 0
        ? { kind: "imageGallery", id: record.id, images }
        : null
    }

    case "VideoBlockRecord": {
      const src = record.asset?.url
      return src ? { kind: "video", id: record.id, src } : null
    }

    case "LinkButtonRecord": {
      // `label` and `href` are required for a usable link: without either the
      // block has nothing to render, so it is dropped rather than emitting an
      // empty button.
      if (!record.label || !record.href) return null

      return {
        kind: "linkButton",
        id: record.id,
        label: record.label,
        href: record.href,
        // `variant` and `size` are functional, not editorial: a draft read
        // rewrites them with Content-Link stega, and an unstripped value would
        // never equal "secondary". That is how a secondary CTA silently renders
        // as the primary button.
        variant: record.variant ? stripStega(record.variant) : null,
        size: record.size ? stripStega(record.size) : null,
        openInNewTab: record.openInNewTab ?? false,
      }
    }

    case "ColumnsBlockRecord": {
      // Both columns are mapped, empty or not: an empty column must reach the
      // renderer as null so it can hold its cell. A block whose columns are all
      // empty is the renderer's call to drop, not the mapper's to guess.
      return {
        kind: "columns",
        id: record.id,
        sectionId: readSectionId(record.sectionId),
        split: narrowSplit(record.split),
        gap: narrowGap(record.gap),
        alignment: narrowColumnsAlignment(record.alignment),
        columns: [toRichText(record.columnOne), toRichText(record.columnTwo)],
      }
    }

    case "ExternalMediaBlockRecord": {
      // The desktop source is required: a block with no wide-viewport media has
      // nothing to render. A missing mobile source is the normal case and means
      // "use the desktop one at every width", not a second authoring path.
      const desktop = cloudinaryMedia(record.desktop)
      if (!desktop) return null

      return {
        kind: "externalMedia",
        id: record.id,
        desktop,
        mobile: cloudinaryMedia(record.mobile),
        alt: record.alt ?? null,
        autoplay: record.autoplay ?? true,
        loop: record.loop ?? true,
        priority: record.priority ?? false,
      }
    }

    case "LinkCardRecord": {
      // The heading is required: without it the card has nothing to render.
      const title = readOptionalText(record.title)
      if (!title) return null

      return {
        kind: "linkCard",
        id: record.id,
        title,
        // `href` becomes an attribute, so it is functional: stega is stripped.
        href: readFunctionalString(record.href),
        summary: readOptionalText(record.summary),
        links: readAnchorLinks(record.links),
      }
    }

    case "AnchorLinkRecord":
      return toAnchorLink(record)

    case "MetaItemRecord": {
      const text = record.text ? stripStega(record.text).trim() : ""
      if (!text) return null
      return { kind: "metaItem", id: record.id, text }
    }

    case "CtaBlockRecord": {
      const title = readOptionalText(record.title)
      if (!title) return null

      // The action is a shared link button; without a usable one there is no
      // call to action, so the whole block is dropped rather than rendering a
      // panel with only a heading.
      const action = record.action ? toContentBlock(record.action) : null
      if (action?.kind !== "linkButton") return null

      return {
        kind: "ctaBlock",
        id: record.id,
        title,
        text: readOptionalText(record.text),
        action,
      }
    }

    case "PageSectionRecord": {
      // A section renders a heading and/or a body; both empty is the renderer's
      // call to drop, not the mapper's to guess, so the block is always returned.
      return {
        kind: "pageSection",
        id: record.id,
        title: readOptionalText(record.title),
        content: toRichText(record.content),
        theme: narrowPageSectionTheme(record.theme),
        // The colour comes back as a `{ hex }` object; stega can ride on any
        // string inside it, so strip the hex before it reaches an inline style.
        background: record.background?.hex
          ? stripStega(record.background.hex)
          : null,
      }
    }

    default:
      return null
  }
}

/**
 * Map the homepage's linked hero record to the canonical hero.
 *
 * The hero is a model record, not a block: it never reaches `toContentBlock`,
 * `RenderBlocks` or the registry. Its own fields still reuse the canonical media
 * and link-button blocks, so this is the only place that knows the record is a
 * page-level singleton.
 *
 * The headline is stripped of stega before it reaches the renderer: Content
 * Link rewrites string values in a draft, and its invisible characters would
 * split the `<em>` markers the headline parser looks for. The subline is
 * editorial copy and is left untouched, so click-to-edit keeps working there.
 * The media is forced eager — the hero is always above the fold.
 *
 * @param record - The linked hero record, or null when the page has none.
 * @returns The canonical hero, or null when nothing can render.
 */
export function toHomepageHero(
  record: DatoHomepageHeroRecord | null | undefined
): HomepageHero | null {
  if (!record) return null

  const title = record.title ? stripStega(record.title) : null
  if (!title?.trim()) return null

  const subline = record.subline
  if (!subline || !stripStega(subline).trim()) return null

  const media = record.media ? toContentBlock(record.media) : null
  if (media?.kind !== "externalMedia") return null

  const primaryAction = record.primaryAction
    ? toContentBlock(record.primaryAction)
    : null
  if (primaryAction?.kind !== "linkButton") return null

  const secondaryAction = record.secondaryAction
    ? toContentBlock(record.secondaryAction)
    : null

  return {
    id: record.id,
    title,
    subline,
    media: { ...media, priority: true },
    primaryAction,
    secondaryAction:
      secondaryAction?.kind === "linkButton" ? secondaryAction : null,
    meta: readMetaItems(record.metaItems),
  }
}

/**
 * Map a Modular Content field to canonical blocks.
 *
 * Modular Content is the other container a block can live in: an ordered list
 * with no surrounding document, which is what makes a page-builder layout
 * possible. The blocks are the same canonical blocks a Structured Text document
 * embeds, so the components and the registry are shared — only the entry point
 * differs.
 *
 * Unrenderable blocks are dropped rather than stored as nulls, matching
 * `toRichText`, so a caller never has to filter the result.
 *
 * @param records - The field's block records, in author order, or null when the
 *   field is empty.
 * @returns The canonical blocks, in the same order.
 */
export function toContentBlocks(
  records: readonly DatoBlockRecord[] | null | undefined
): ContentBlock[] {
  if (!records?.length) return []

  return records
    .map(toContentBlock)
    .filter((block): block is ContentBlock => block !== null)
}

/**
 * Map a DatoCMS Structured Text field to canonical rich text.
 *
 * The document is passed through untouched — the renderer hands it to
 * `react-datocms`, which resolves embeds by id — while `blocks` holds the
 * canonical form of those same embeds, keyed by the same id. Unrenderable
 * embeds are dropped from `blocks` rather than stored as nulls, so a lookup
 * either finds a block or finds nothing.
 *
 * @param field - The Structured Text field, or null when the record has none.
 * @returns The canonical rich text, or null when the field carries no value.
 */
export function toRichText(
  field: DatoStructuredText | null | undefined
): RichText | null {
  if (!field?.value) return null

  const blocks: Record<string, ContentBlock> = {}

  for (const record of field.blocks) {
    const block = toContentBlock(record)
    if (block) blocks[record.id] = block
  }

  return { document: field, blocks }
}

/**
 * Read the first meta image's URL from the `metaImage` JSON field.
 *
 * The field is a `JsonField`, so its shape is unverified at the type level; the
 * site's convention is an array of uploads. Only the URL is read — metadata and
 * JSON-LD need nothing else from it.
 *
 * @param value - The raw `metaImage` JSON field.
 * @returns The URL, or null when the field is empty or malformed.
 */
export function toMetaImageUrl(value: unknown): string | null {
  if (!Array.isArray(value)) return null

  const first = value[0]
  if (typeof first !== "object" || first === null) return null

  const url = (first as { url?: unknown }).url
  return typeof url === "string" ? url : null
}
