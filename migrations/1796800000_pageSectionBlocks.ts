import { Client } from "datocms/lib/cma-client-node"

/**
 * Add the three blocks that replace the homepage's legacy "Forward With Honor"
 * band, and the homepage field that carries them.
 *
 * The band is the first CMS-driven **section**. It is modelled as a generic,
 * reusable `page_section` block rather than a one-off model or a page-scoped
 * hack (decided on #218):
 *
 * - `page_section` is a block, not a record: it exists once per page with
 *   page-specific content, so a hero-style reusable model would buy nothing. A
 *   block cannot be referenced from a link field, so the section reaches the
 *   homepage through a Modular Content field (`sections`), not a link.
 * - `link_card` is the two side panels (Men's / Women's), reusable anywhere.
 * - `cta_block` genericises the newsletter band into any single call to action;
 *   its button is a shared `link_button`, so there is one way to build a button.
 *
 * `page_section.content` is Structured Text and accepts the embeds a body
 * already accepts (including `columns_block`) plus `link_card` and `cta_block`.
 * It never accepts `page_section` itself, so sections do not nest.
 *
 * `page_section.reference` is **deferred**: DatoCMS needs a non-empty link
 * allow-list and the only reusable model today (`homepage_hero`) renders wrong
 * inside a section. It is created with the first model that fits, not here.
 *
 * `sections` is a **new** field with its own meaning, not the legacy homepage
 * `content` field (kept exactly as it is) and not the `sections` field removed by
 * #203's cleanup (that one was hero-scoped). It allows `page_section` only.
 *
 * Purely additive and idempotent: every model and field is created only when
 * missing, so a re-run against an already-migrated environment is a no-op. No
 * content is seeded: the homepage renders `sections` only when it is non-empty,
 * so authoring the first section is the owner's call, not this migration's.
 */

/** The new block models and their labels in the CMS. */
const LINK_CARD = { apiKey: "link_card", name: "Link card" } as const
const CTA_BLOCK = { apiKey: "cta_block", name: "CTA block" } as const
const PAGE_SECTION = { apiKey: "page_section", name: "Page section" } as const

/** The existing button block the cta block defers to. */
const LINK_BUTTON_API_KEY = "link_button"

/** The page that gains the ordered `sections` field. */
const HOMEPAGE_API_KEY = "homepage"

/** The field that carries the ordered sections. */
const SECTIONS_FIELD_API_KEY = "sections"

/**
 * The embeds a section body accepts: every block a body already allows, plus the
 * two section-only blocks. `page_section` is deliberately absent (no nesting).
 */
const SECTION_BLOCK_API_KEYS = [
  "external_image_block",
  "image_block",
  "image_gallery_block",
  "video_block",
  "link_button",
  "external_media_block",
  "columns_block",
  "link_card",
  "cta_block",
] as const

/** A model id by api_key, or null when the project has no such model. */
async function itemTypeId(
  client: Client,
  apiKey: string
): Promise<string | null> {
  const itemTypes = await client.itemTypes.list()
  return itemTypes.find((itemType) => itemType.api_key === apiKey)?.id ?? null
}

/** A model id by api_key, or a migration-stopping error. */
async function requireItemType(
  client: Client,
  apiKey: string
): Promise<string> {
  const id = await itemTypeId(client, apiKey)
  if (!id) {
    throw new Error(
      `[page-section] model "${apiKey}" not found in this environment`
    )
  }
  return id
}

/** A model's field id by api_key, or null when it has no such field. */
async function fieldId(
  client: Client,
  modelId: string,
  apiKey: string
): Promise<string | null> {
  const fields = await client.fields.list(modelId)
  return fields.find((field) => field.api_key === apiKey)?.id ?? null
}

/** Create a field only when the model does not already have it. */
async function ensureField(
  client: Client,
  modelId: string,
  field: Parameters<Client["fields"]["create"]>[1]
): Promise<void> {
  if (await fieldId(client, modelId, field.api_key)) {
    console.log(`[page-section] ${field.api_key}: already present`)
    return
  }

  await client.fields.create(modelId, field)
  console.log(`[page-section] ${field.api_key}: created`)
}

/** Create a modular block model when missing, and return its id. */
async function ensureBlock(
  client: Client,
  block: { apiKey: string; name: string }
): Promise<string> {
  const existing = await itemTypeId(client, block.apiKey)
  if (existing) {
    console.log(`[page-section] ${block.apiKey}: already present`)
    return existing
  }

  const created = await client.itemTypes.create({
    name: block.name,
    api_key: block.apiKey,
    modular_block: true,
  })
  console.log(`[page-section] ${block.apiKey}: created`)
  return created.id
}

/** A select's appearance, with each option's label and value in step. */
function selectAppearance(
  options: readonly { label: string; value: string }[]
): Parameters<Client["fields"]["create"]>[1]["appearance"] {
  return {
    addons: [],
    editor: "string_select",
    parameters: { options: options.map((option) => ({ ...option })) },
  }
}

/**
 * Create the `link_card` block and its four fields.
 *
 * `links` is a JSON array rather than a `links` field because a link field
 * carries a record's title, not the short label the design shows — the same
 * trade-off the hero's `meta_items` makes.
 *
 * @returns the block's item type id.
 */
async function ensureLinkCard(client: Client): Promise<string> {
  const blockId = await ensureBlock(client, LINK_CARD)

  await ensureField(client, blockId, {
    label: "Title",
    api_key: "title",
    field_type: "string",
    hint: "The card heading, e.g. Men's Team. Becomes a link when a URL is set.",
    validators: { required: {} },
  })

  await ensureField(client, blockId, {
    label: "Link",
    api_key: "href",
    field_type: "string",
    hint: "Internal path or absolute URL the heading links to. Leave empty to keep the heading as plain text.",
  })

  await ensureField(client, blockId, {
    label: "Summary",
    api_key: "summary",
    field_type: "text",
    hint: "One short supporting line.",
  })

  await ensureField(client, blockId, {
    label: "Links",
    api_key: "links",
    field_type: "json",
    hint: 'Up to four links, e.g. [{"label":"Schedule","url":"/mens-schedule"}]. Shown as a row under the card.',
    appearance: { editor: "json", parameters: {}, addons: [] },
  })

  return blockId
}

/**
 * Create the `cta_block` block and its three fields.
 *
 * @returns the block's item type id.
 */
async function ensureCtaBlock(client: Client): Promise<string> {
  const blockId = await ensureBlock(client, CTA_BLOCK)
  const buttonId = await requireItemType(client, LINK_BUTTON_API_KEY)

  await ensureField(client, blockId, {
    label: "Title",
    api_key: "title",
    field_type: "string",
    hint: "The panel heading, e.g. Stay close to the Forge.",
    validators: { required: {} },
  })

  await ensureField(client, blockId, {
    label: "Text",
    api_key: "text",
    field_type: "text",
    hint: "Supporting copy under the heading.",
  })

  await ensureField(client, blockId, {
    label: "Action",
    api_key: "action",
    field_type: "single_block",
    hint: 'The single button. Use a link button with variant "primary".',
    validators: {
      required: {},
      single_block_blocks: { item_types: [buttonId] },
    },
  })

  return blockId
}

/**
 * Create the `page_section` block and its four fields.
 *
 * @returns the block's item type id.
 */
async function ensurePageSection(client: Client): Promise<string> {
  const blockId = await ensureBlock(client, PAGE_SECTION)

  await ensureField(client, blockId, {
    label: "Title",
    api_key: "title",
    field_type: "string",
    hint: "The section heading, shown in the marketing heading style. Leave empty for no heading.",
  })

  const blockTypes: string[] = []
  for (const apiKey of SECTION_BLOCK_API_KEYS) {
    blockTypes.push(await requireItemType(client, apiKey))
  }

  await ensureField(client, blockId, {
    label: "Content",
    api_key: "content",
    field_type: "structured_text",
    hint: "The section body: prose plus link cards, a call to action, media, or columns. May be left empty.",
    validators: {
      structured_text_blocks: { item_types: blockTypes },
      structured_text_links: {
        item_types: [await requireItemType(client, "page")],
      },
    },
  })

  await ensureField(client, blockId, {
    label: "Theme",
    api_key: "theme",
    field_type: "string",
    hint: "The band treatment. Light is a white band with dark text; dark is a grey band with light text.",
    validators: { enum: { values: ["light", "dark"] } },
    appearance: selectAppearance([
      { label: "Light", value: "light" },
      { label: "Dark", value: "dark" },
    ]),
    default_value: "light",
  })

  await ensureField(client, blockId, {
    label: "Background",
    api_key: "background",
    field_type: "color",
    hint: "Optional colour that replaces the theme's band background. Text colour still follows the theme, so pick a background that keeps it at 4.5:1 contrast.",
  })

  return blockId
}

/**
 * Add the ordered `sections` field to the homepage.
 *
 * The field is Modular Content (`rich_text` in the API) and allows only
 * `page_section`. It is appended as a new field: the legacy `content` field is
 * left exactly as it is.
 *
 * @param pageSectionId - The page section block model id.
 */
async function ensureHomepageSections(
  client: Client,
  pageSectionId: string
): Promise<void> {
  const homepageId = await requireItemType(client, HOMEPAGE_API_KEY)

  await ensureField(client, homepageId, {
    label: "Sections",
    api_key: SECTIONS_FIELD_API_KEY,
    field_type: "rich_text",
    hint: "Ordered page sections, rendered after the hero. Only page sections are allowed here; the page renders nothing until the first is authored.",
    validators: {
      rich_text_blocks: { item_types: [pageSectionId] },
    },
  })
}

export default async function pageSectionBlocks(client: Client): Promise<void> {
  await ensureLinkCard(client)
  await ensureCtaBlock(client)
  const pageSectionId = await ensurePageSection(client)
  await ensureHomepageSections(client, pageSectionId)
}
