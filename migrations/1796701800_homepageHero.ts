import { Client } from "datocms/lib/cma-client-node"

/**
 * Add the `hero` block and the homepage's ordered `sections` field.
 *
 * The hero is page-scoped: it is authored inline in the homepage's `sections`
 * Modular Content field, and no other model is given the block. Its media and
 * CTAs reference existing blocks through `single_block` fields rather than
 * duplicating them:
 *
 * - `media` accepts one `external_media_block`, the canonical Cloudinary media
 *   primitive.
 * - `primary_action` and `secondary_action` accept one `link_button`, which
 *   already carries `label`, `href`, `variant`, `size` and `open_in_new_tab`.
 *   A Link/Links field cannot be used here: those reference whole records, and
 *   DatoCMS blocks cannot be linked.
 *
 * `meta` is a JSON field holding up to four short strings. DatoCMS's JSON
 * validator has no length rule, so the adapter trims the list and the hint tells
 * the editor the limit.
 *
 * Purely additive and idempotent: the block and each field are created only
 * when missing, and nothing is renamed or destroyed. Applied in place on `main`,
 * no fork.
 */

/** The hero block, and the model that owns it. */
const HERO = {
  apiKey: "hero",
  name: "Hero",
} as const

/** Blocks the hero references. */
const MEDIA_BLOCK_API_KEY = "external_media_block"
const ACTION_BLOCK_API_KEY = "link_button"

/** The model that gains the ordered sections field. */
const HOMEPAGE_API_KEY = "homepage"

/** The sections field on the homepage. */
const SECTIONS_API_KEY = "sections"

/** A model id by api_key, or null when the project has no such model. */
async function itemTypeId(
  client: Client,
  apiKey: string
): Promise<string | null> {
  const itemTypes = await client.itemTypes.list()
  return itemTypes.find((itemType) => itemType.api_key === apiKey)?.id ?? null
}

/** A model id by api_key, or a migration-stopping error. */
async function requireItemTypeId(
  client: Client,
  apiKey: string
): Promise<string> {
  const id = await itemTypeId(client, apiKey)
  if (!id) {
    throw new Error(`[homepage-hero] model "${apiKey}" not found in this environment`)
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
    console.log(`[homepage-hero] ${field.api_key}: already present`)
    return
  }

  await client.fields.create(modelId, field)
  console.log(`[homepage-hero] ${field.api_key}: created`)
}

/** Create the hero block when missing, then complete its fields. */
async function ensureHeroBlock(client: Client): Promise<string> {
  let heroId = await itemTypeId(client, HERO.apiKey)

  if (!heroId) {
    const created = await client.itemTypes.create({
      name: HERO.name,
      api_key: HERO.apiKey,
      modular_block: true,
    })
    heroId = created.id
    console.log(`[homepage-hero] ${HERO.apiKey}: created`)
  } else {
    console.log(`[homepage-hero] ${HERO.apiKey}: already present`)
  }

  const mediaBlockId = await requireItemTypeId(client, MEDIA_BLOCK_API_KEY)
  const actionBlockId = await requireItemTypeId(client, ACTION_BLOCK_API_KEY)

  await ensureField(client, heroId, {
    label: "Headline",
    api_key: "title",
    field_type: "string",
    hint: "One line. Wrap the words shown in stadium gold in <em></em>. Any other markup is shown as text.",
    validators: { required: {} },
  })

  await ensureField(client, heroId, {
    label: "Subline",
    api_key: "subline",
    field_type: "text",
    hint: "One supporting sentence under the headline.",
    validators: { required: {}, length: { max: 280 } },
  })

  await ensureField(client, heroId, {
    label: "Media",
    api_key: "media",
    field_type: "single_block",
    hint: "The full-bleed image or video behind the hero. Always loaded eagerly.",
    validators: {
      required: {},
      single_block_blocks: { item_types: [mediaBlockId] },
    },
  })

  await ensureField(client, heroId, {
    label: "Primary action",
    api_key: "primary_action",
    field_type: "single_block",
    hint: "The gold button. Use a link button with variant \"primary\".",
    validators: {
      required: {},
      single_block_blocks: { item_types: [actionBlockId] },
    },
  })

  await ensureField(client, heroId, {
    label: "Secondary action",
    api_key: "secondary_action",
    field_type: "single_block",
    hint: "Optional outlined button. Use a link button with variant \"secondary\".",
    validators: {
      single_block_blocks: { item_types: [actionBlockId] },
    },
  })

  // `meta` is a reserved api_key on every DatoCMS model (the record metadata
  // namespace), so the field is stored as `meta_items` and maps to `meta` in the
  // canonical model.
  await ensureField(client, heroId, {
    label: "Meta",
    api_key: "meta_items",
    field_type: "json",
    hint: "Up to four short strings — divisions, location — shown in a dot-separated row.",
    appearance: { editor: "json", parameters: {}, addons: [] },
  })

  return heroId
}

/** Add the homepage's ordered `sections` field when missing. */
async function ensureHomepageSections(
  client: Client,
  heroId: string
): Promise<void> {
  const homepageId = await requireItemTypeId(client, HOMEPAGE_API_KEY)

  await ensureField(client, homepageId, {
    label: "Sections",
    api_key: SECTIONS_API_KEY,
    field_type: "rich_text",
    hint: "Homepage sections, in order. The hero is the first block.",
    validators: {
      rich_text_blocks: { item_types: [heroId] },
    },
  })
}

export default async function homepageHero(client: Client): Promise<void> {
  const heroId = await ensureHeroBlock(client)
  await ensureHomepageSections(client, heroId)
}
