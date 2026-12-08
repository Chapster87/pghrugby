import { Client } from "datocms/lib/cma-client-node"

/**
 * Add `homepage_hero` as a model, and point the homepage at one record.
 *
 * The hero is reusable content, not a page-scoped block: editors author hero
 * records once and any page selects one with a single link. That is why the
 * model is `modular_block: false` and why the homepage gets a `link` field
 * rather than a Modular Content entry.
 *
 * The media and the two actions reuse existing blocks through `single_block`
 * fields — `external_media_block` for the Cloudinary source and `link_button`
 * for label + destination + variant. A Link field cannot stand in for the CTAs
 * because blocks cannot be linked, and a link carries no label of its own.
 *
 * `meta_items` is the short-string JSON list. The API rejects `meta` as a field
 * api_key (`VALIDATION_RESERVED`), so the canonical name stays `meta` and the
 * stored key is `meta_items`.
 *
 * Purely additive and idempotent: the model and every field are created only
 * when missing. Applied in place on `main`, no fork.
 */

/** The hero model, and the blocks it references. */
const HERO = {
  apiKey: "homepage_hero",
  name: "Homepage hero",
} as const

const MEDIA_BLOCK_API_KEY = "external_media_block"
const ACTION_BLOCK_API_KEY = "link_button"

/** The model that links to a hero. */
const HOMEPAGE_API_KEY = "homepage"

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
    throw new Error(
      `[homepage-hero-model] model "${apiKey}" not found in this environment`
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
    console.log(`[homepage-hero-model] ${field.api_key}: already present`)
    return
  }

  await client.fields.create(modelId, field)
  console.log(`[homepage-hero-model] ${field.api_key}: created`)
}

/** Create the hero model when missing, then complete its fields. */
async function ensureHeroModel(client: Client): Promise<string> {
  let heroId = await itemTypeId(client, HERO.apiKey)

  if (!heroId) {
    const created = await client.itemTypes.create({
      name: HERO.name,
      api_key: HERO.apiKey,
      modular_block: false,
    })
    heroId = created.id
    console.log(`[homepage-hero-model] ${HERO.apiKey}: created`)
  } else {
    console.log(`[homepage-hero-model] ${HERO.apiKey}: already present`)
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
    hint: 'The gold button. Use a link button with variant "primary".',
    validators: {
      required: {},
      single_block_blocks: { item_types: [actionBlockId] },
    },
  })

  await ensureField(client, heroId, {
    label: "Secondary action",
    api_key: "secondary_action",
    field_type: "single_block",
    hint: 'Optional outlined button. Use a link button with variant "secondary".',
    validators: {
      single_block_blocks: { item_types: [actionBlockId] },
    },
  })

  await ensureField(client, heroId, {
    label: "Meta",
    api_key: "meta_items",
    field_type: "json",
    hint: "Up to four short strings — divisions, location — shown in a dot-separated row.",
    appearance: { editor: "json", parameters: {}, addons: [] },
  })

  return heroId
}

/** Add the homepage's optional single link to a hero record. */
async function ensureHomepageHeroLink(
  client: Client,
  heroId: string
): Promise<void> {
  const homepageId = await requireItemTypeId(client, HOMEPAGE_API_KEY)

  await ensureField(client, homepageId, {
    label: "Hero",
    api_key: "hero",
    field_type: "link",
    hint: "The reusable hero record shown at the top of the page. Optional.",
    validators: { item_item_type: { item_types: [heroId] } },
  })
}

export default async function homepageHeroModel(
  client: Client
): Promise<void> {
  const heroId = await ensureHeroModel(client)
  await ensureHomepageHeroLink(client, heroId)
}
