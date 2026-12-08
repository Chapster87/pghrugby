import { Client } from "datocms/lib/cma-client-node"

/**
 * Drop the unused `test_field` from `link_button`.
 *
 * `test_field` is an old experiment: no query selects it, no adapter reads it,
 * and `DatoLinkButtonBlock` deliberately omits it. The guarded cleanup
 * (`1796702000_removeHeroBlockAndSections`) already ran on `main`, so this is a
 * separate recorded step rather than an edit to history.
 *
 * Guarded like the block cleanup: it refuses, naming the blocks, if any
 * *published* record still carries a value in the field. Blocks have no
 * collection of their own, so the check walks every published record whose model
 * can embed a `link_button` block, requesting nested blocks and inspecting their
 * attributes. Nothing is deleted on assumption.
 *
 * Idempotent: a missing field is a no-op. Applied in place on `main`, no fork.
 */

const ACTION_BLOCK_API_KEY = "link_button"
const TEST_FIELD_API_KEY = "test_field"

/** A partial view of a nested block object in a CMA response. */
type NestedBlock = {
  id?: unknown
  attributes?: Record<string, unknown>
  relationships?: {
    item_type?: { data?: { id?: unknown } }
  }
}

/** A field's validator shapes for block-bearing fields. */
type BlockValidators = {
  rich_text_blocks?: { item_types?: string[] }
  single_block_blocks?: { item_types?: string[] }
}

/** A model id by api_key, or null when the project has no such model. */
async function itemTypeId(
  client: Client,
  apiKey: string
): Promise<string | null> {
  const itemTypes = await client.itemTypes.list()
  return itemTypes.find((itemType) => itemType.api_key === apiKey)?.id ?? null
}

/**
 * Recursively collect nested `link_button` blocks that carry a `test_field`
 * value.
 *
 * @param value - Any part of a nested CMA item.
 * @param actionTypeId - The link_button model id.
 * @param found - Accumulator of block ids.
 * @returns The accumulator.
 */
function collectUses(
  value: unknown,
  actionTypeId: string,
  found: string[]
): string[] {
  if (Array.isArray(value)) {
    for (const item of value) collectUses(item, actionTypeId, found)
    return found
  }
  if (typeof value !== "object" || value === null) return found

  const block = value as NestedBlock
  const isAction =
    block.relationships?.item_type?.data?.id === actionTypeId

  if (isAction && block.attributes) {
    const raw = block.attributes[TEST_FIELD_API_KEY]
    const used =
      raw !== null &&
      raw !== undefined &&
      (typeof raw !== "string" || raw.trim().length > 0)
    if (used) found.push(String(block.id ?? "unknown"))
  }

  for (const child of Object.values(value as Record<string, unknown>)) {
    collectUses(child, actionTypeId, found)
  }
  return found
}

/**
 * Every published record with a non-empty `test_field` on a link_button block.
 *
 * @param client - The CMA client.
 * @param actionTypeId - The link_button model id.
 * @returns The block ids found, if any.
 */
async function publishedTestFieldUses(
  client: Client,
  actionTypeId: string
): Promise<string[]> {
  const uses: string[] = []
  const itemTypes = await client.itemTypes.list()

  for (const itemType of itemTypes) {
    const fields = await client.fields.list(itemType.id)
    const allowsActions = fields.some((field) => {
      const validators = field.validators as BlockValidators | null
      return (
        validators?.rich_text_blocks?.item_types?.includes(actionTypeId) ||
        validators?.single_block_blocks?.item_types?.includes(actionTypeId) ||
        false
      )
    })
    if (!allowsActions) continue

    const items = await client.items.list({
      filter: { type: itemType.api_key },
      version: "published",
      nested: true,
    })

    for (const item of items) {
      collectUses(item, actionTypeId, uses)
    }
  }

  return uses
}

export default async function dropLinkButtonTestField(
  client: Client
): Promise<void> {
  const actionTypeId = await itemTypeId(client, ACTION_BLOCK_API_KEY)
  if (!actionTypeId) {
    console.log(`[drop-test-field] ${ACTION_BLOCK_API_KEY}: not present`)
    return
  }

  const fields = await client.fields.list(actionTypeId)
  const testField = fields.find(
    (field) => field.api_key === TEST_FIELD_API_KEY
  )
  if (!testField) {
    console.log(`[drop-test-field] ${TEST_FIELD_API_KEY}: already absent`)
    return
  }

  const uses = await publishedTestFieldUses(client, actionTypeId)
  if (uses.length > 0) {
    throw new Error(
      `[drop-test-field] refusing to delete "${TEST_FIELD_API_KEY}": published blocks still use it: ${uses.join(", ")}`
    )
  }

  await client.fields.destroy(testField.id)
  console.log(`[drop-test-field] ${TEST_FIELD_API_KEY}: deleted`)
}
