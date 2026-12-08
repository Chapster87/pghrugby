import { Client } from "datocms/lib/cma-client-node"

/**
 * Add the editor-facing `name` to `homepage_hero`, as its first field.
 *
 * `name` is the internal label a list of heroes is picked by; it is never
 * rendered on the site. `title` remains the visitor-facing headline. The model's
 * presentation title field points at `name`, so record pickers and previews show
 * the editor's name rather than the headline markup.
 *
 * Idempotent: the field is created only when missing, and the title-field
 * relationship is set every run. Applied in place on `main`, no fork.
 */

const HERO_API_KEY = "homepage_hero"
const NAME_API_KEY = "name"

/** A model id by api_key, or a migration-stopping error. */
async function requireItemTypeId(
  client: Client,
  apiKey: string
): Promise<string> {
  const itemTypes = await client.itemTypes.list()
  const found = itemTypes.find((itemType) => itemType.api_key === apiKey)
  if (!found) {
    throw new Error(`[homepage-hero-name] model "${apiKey}" not found`)
  }
  return found.id
}

export default async function homepageHeroName(
  client: Client
): Promise<void> {
  const heroId = await requireItemTypeId(client, HERO_API_KEY)
  const fields = await client.fields.list(heroId)
  let nameField = fields.find((field) => field.api_key === NAME_API_KEY)

  if (!nameField) {
    nameField = await client.fields.create(heroId, {
      label: "Name",
      api_key: NAME_API_KEY,
      field_type: "string",
      hint: "Internal name for this hero record, used in the CMS picker. Never shown on the site.",
      validators: { required: {} },
      position: 1,
    })
    console.log(`[homepage-hero-name] ${NAME_API_KEY}: created`)
  } else {
    console.log(`[homepage-hero-name] ${NAME_API_KEY}: already present`)
  }

  await client.itemTypes.update(heroId, {
    title_field: { type: "field", id: nameField.id },
  })
  console.log(`[homepage-hero-name] title_field: ${NAME_API_KEY}`)
}
