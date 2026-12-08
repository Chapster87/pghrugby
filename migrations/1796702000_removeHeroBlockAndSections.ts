import { Client } from "datocms/lib/cma-client-node"

/**
 * Remove the hero block and the homepage `sections` field left on `main` by the
 * abandoned page-scoped hero (#209).
 *
 * The guarded hero is now the `homepage_hero` model, linked from the homepage.
 * The old shape was a `hero` modular block embedded in `homepage.sections`.
 *
 * The only content authored through it was a draft hero created while #209 was
 * open, and that draft is to be discarded. This migration therefore refuses to
 * run if any *published* record uses the block or the field, and prints exactly
 * what it found. It never deletes on the assumption that the field is empty.
 *
 * Additive schema removals are irreversible on `main` with no rollback, so the
 * check runs before any delete and a refusal leaves the schema untouched.
 */

/** The abandoned block, and the field that embedded it. */
const HERO_BLOCK_API_KEY = "hero"
const HOMEPAGE_API_KEY = "homepage"
const SECTIONS_API_KEY = "sections"

/** The validator shape a Modular Content field stores its allowed blocks in. */
type RichTextValidators = {
  rich_text_blocks?: { item_types?: string[] }
}

/** A published record found using either the field or the block. */
type PublishedUse = {
  model: string
  recordId: string
  field: string
  count: number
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
 * Collect every published record whose field carries at least one block.
 *
 * Walks the fields of every model looking for a Modular Content field that
 * allows the abandoned block. The default (non-nested) representation of such a
 * field is an array of block ids, so a non-empty array is a real use.
 *
 * @param client - The CMA client.
 * @param heroBlockId - The abandoned block model id.
 * @returns The published uses found, if any.
 */
async function publishedUses(
  client: Client,
  heroBlockId: string
): Promise<PublishedUse[]> {
  const uses: PublishedUse[] = []
  const itemTypes = await client.itemTypes.list()

  for (const itemType of itemTypes) {
    const fields = await client.fields.list(itemType.id)

    for (const field of fields) {
      const validators = field.validators as RichTextValidators | null
      const allowsHero =
        validators?.rich_text_blocks?.item_types?.includes(heroBlockId) ?? false
      if (!allowsHero) continue

      const items = await client.items.list({
        filter: { type: itemType.api_key },
        version: "published",
      })

      for (const item of items) {
        const value = (item as unknown as Record<string, unknown>)[
          field.api_key
        ]
        const count = Array.isArray(value) ? value.length : value ? 1 : 0
        if (count > 0) {
          uses.push({
            model: itemType.api_key,
            recordId: item.id,
            field: field.api_key,
            count,
          })
        }
      }
    }
  }

  return uses
}

export default async function removeHeroBlockAndSections(
  client: Client
): Promise<void> {
  const heroBlockId = await itemTypeId(client, HERO_BLOCK_API_KEY)
  const homepageId = await itemTypeId(client, HOMEPAGE_API_KEY)

  if (!heroBlockId && !homepageId) {
    console.log("[remove-hero-block] nothing to do: no hero block or homepage")
    return
  }

  const homepageFields = homepageId
    ? await client.fields.list(homepageId)
    : []
  const sectionsField = homepageFields.find(
    (field) => field.api_key === SECTIONS_API_KEY
  )

  if (!heroBlockId && !sectionsField) {
    console.log(
      "[remove-hero-block] nothing to do: neither hero block nor sections field exists"
    )
    return
  }

  if (heroBlockId) {
    const uses = await publishedUses(client, heroBlockId)
    if (uses.length > 0) {
      const detail = uses
        .map(
          (use) =>
            `  ${use.model} ${use.recordId} field "${use.field}" (${use.count} block(s))`
        )
        .join("\n")
      throw new Error(
        `[remove-hero-block] refusing to delete "${HERO_BLOCK_API_KEY}": published content still uses it:\n${detail}`
      )
    }

    if (sectionsField) {
      // Published records are proven empty above. The draft homepage value is
      // the #209 draft to discard; deleting the field removes it.
      await client.fields.destroy(sectionsField.id)
      console.log(`[remove-hero-block] homepage.${SECTIONS_API_KEY}: deleted`)
    } else {
      console.log(
        `[remove-hero-block] homepage.${SECTIONS_API_KEY}: not present`
      )
    }

    await client.itemTypes.destroy(heroBlockId)
    console.log(`[remove-hero-block] ${HERO_BLOCK_API_KEY}: deleted`)
  } else if (sectionsField) {
    // No block model, but the field remains: prove no published record uses it
    // by checking it directly, then remove it.
    const items = await client.items.list({
      filter: { type: HOMEPAGE_API_KEY },
      version: "published",
    })
    const used = items.filter((item) => {
      const value = (item as unknown as Record<string, unknown>)[
        SECTIONS_API_KEY
      ]
      return Array.isArray(value) && value.length > 0
    })
    if (used.length > 0) {
      throw new Error(
        `[remove-hero-block] refusing to delete homepage.${SECTIONS_API_KEY}: ${used
          .map((item) => item.id)
          .join(", ")} still use it in published content`
      )
    }

    await client.fields.destroy(sectionsField.id)
    console.log(`[remove-hero-block] homepage.${SECTIONS_API_KEY}: deleted`)
  }
}
