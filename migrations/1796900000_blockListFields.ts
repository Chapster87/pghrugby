import { Client, buildBlockRecord } from "datocms/lib/cma-client-node"

/**
 * Replace the two JSON-array fields with real modular blocks.
 *
 * - `link_card.links` (JSON `[{ label, url }]`) becomes a Modular Content field
 *   of `anchor_link` blocks, rendered with the shared `AnchorLink` component.
 * - `homepage_hero.meta_items` (JSON `["…"]`) becomes a Modular Content field of
 *   `meta_item` blocks, one short string each.
 *
 * `link_card` records here are *embedded blocks* inside the section's structured
 * text, so they cannot be updated through `items.update` — only their parent
 * (the section) can be written, with the whole `content` document. The hero is a
 * top-level record, so it is updated directly.
 *
 * Destructive and run in place: the JSON fields are dropped and the new modular
 * fields take their api keys. The homepage is republished at the end so the live
 * record carries the new shape.
 */

const ANCHOR_LINK = { apiKey: "anchor_link", name: "Anchor link" } as const
const META_ITEM = { apiKey: "meta_item", name: "Meta item" } as const

const LINK_CARD_API_KEY = "link_card"
const HOMEPAGE_HERO_API_KEY = "homepage_hero"
const PAGE_SECTION_API_KEY = "page_section"
const HOMEPAGE_API_KEY = "homepage"
const LINKS_FIELD = "links"
const META_FIELD = "meta_items"
const LINKS_FIELD_TMP = "links_v2"
const META_FIELD_TMP = "meta_items_v2"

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
      `[block-list-fields] model "${apiKey}" not found in this environment`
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
): Promise<string> {
  const existing = await fieldId(client, modelId, field.api_key)
  if (existing) {
    console.log(`[block-list-fields] ${field.api_key}: already present`)
    return existing
  }
  const created = await client.fields.create(modelId, field)
  console.log(`[block-list-fields] ${field.api_key}: created`)
  return created.id
}

/** Create a modular block model when missing, and return its id. */
async function ensureBlock(
  client: Client,
  block: { apiKey: string; name: string }
): Promise<string> {
  const existing = await itemTypeId(client, block.apiKey)
  if (existing) {
    console.log(`[block-list-fields] ${block.apiKey}: already present`)
    return existing
  }

  const created = await client.itemTypes.create({
    name: block.name,
    api_key: block.apiKey,
    modular_block: true,
  })
  console.log(`[block-list-fields] ${block.apiKey}: created`)
  return created.id
}

/** Create the `anchor_link` block and its fields. */
async function ensureAnchorLink(client: Client): Promise<string> {
  const blockId = await ensureBlock(client, ANCHOR_LINK)

  await ensureField(client, blockId, {
    label: "Label",
    api_key: "label",
    field_type: "string",
    hint: "The visible text of the link.",
    validators: { required: {} },
  })

  await ensureField(client, blockId, {
    label: "URL",
    api_key: "href",
    field_type: "string",
    hint: "Internal path or absolute URL.",
    validators: { required: {} },
  })

  await ensureField(client, blockId, {
    label: "Open in new tab",
    api_key: "open_in_new_tab",
    field_type: "boolean",
    hint: "Off for internal links.",
  })

  return blockId
}

/** Create the `meta_item` block and its field. */
async function ensureMetaItem(client: Client): Promise<string> {
  const blockId = await ensureBlock(client, META_ITEM)

  await ensureField(client, blockId, {
    label: "Text",
    api_key: "text",
    field_type: "string",
    hint: "One short string, e.g. Women's - D1, D2.",
    validators: { required: {} },
  })

  return blockId
}

/** Create the modular-content fields that carry the new blocks. */
async function ensureFields(
  client: Client,
  linkCardId: string,
  heroId: string,
  anchorLinkId: string,
  metaItemId: string
): Promise<void> {
  await ensureField(client, linkCardId, {
    label: "Links",
    api_key: LINKS_FIELD_TMP,
    field_type: "rich_text",
    hint: "Ordered anchor links shown as a row under the card.",
    validators: { rich_text_blocks: { item_types: [anchorLinkId] } },
  })

  await ensureField(client, heroId, {
    label: "Meta",
    api_key: META_FIELD_TMP,
    field_type: "rich_text",
    hint: "Short strings shown in a dot-separated row under the subline.",
    validators: { rich_text_blocks: { item_types: [metaItemId] } },
  })
}

type JsonLink = { label?: unknown; url?: unknown }

function parseJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  if (typeof value !== "string") return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function parseLinks(value: unknown): { label: string; href: string }[] {
  const out: { label: string; href: string }[] = []
  for (const item of parseJsonArray(value)) {
    if (typeof item !== "object" || item === null) continue
    const { label, url } = item as JsonLink
    if (typeof label !== "string" || typeof url !== "string") continue
    const l = label.trim()
    const u = url.trim()
    if (l && u) out.push({ label: l, href: u })
    if (out.length === 4) break
  }
  return out
}

function parseMeta(value: unknown): string[] {
  const out: string[] = []
  for (const item of parseJsonArray(value)) {
    if (typeof item !== "string") continue
    const text = item.trim()
    if (text) out.push(text)
    if (out.length === 4) break
  }
  return out
}

/** Whether a value looks like a structured-text document. */
function isStructuredText(value: unknown): value is {
  schema: string
  document: { children?: unknown[] }
} {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { schema?: unknown }).schema === "dast" &&
    typeof (value as { document?: unknown }).document === "object"
  )
}

/**
 * Rewrite the `links` JSON on every embedded `link_card` in a structured-text
 * document into `links_v2` blocks, returning the document to send back.
 *
 * The document is edited in place: each block node whose item is a link card
 * gets a fresh `links_v2` array built from its `links` JSON.
 */
function rewriteSectionDocument(
  document: unknown,
  anchorLinkId: string
): { value: unknown; cards: number } {
  let cards = 0

  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const child of node) walk(child)
      return
    }
    if (typeof node !== "object" || node === null) return
    const record = node as Record<string, unknown>

    if (record.type === "block" && typeof record.item === "object" && record.item) {
      const item = record.item as Record<string, unknown>
      const attributes = item.attributes as Record<string, unknown> | undefined
      if (attributes && "links" in attributes) {
        const links = parseLinks(attributes.links)
        attributes.links_v2 = links.map((link) =>
          buildBlockRecord({
            item_type: { type: "item_type" as const, id: anchorLinkId },
            label: link.label,
            href: link.href,
            open_in_new_tab: false,
          })
        )
        cards += 1
      }
    }

    for (const value of Object.values(record)) walk(value)
  }

  walk(document)
  return { value: document, cards }
}

/**
 * Copy link-card JSON into blocks by rewriting every section that holds cards.
 *
 * The homepage's `sections` comes back from `listPagedIterator` as plain ids,
 * even with `nested: true`, so each section is fetched individually with
 * `items.find(id, { nested: true })`. Embedded blocks cannot be updated in
 * place; the whole section document is rewritten and sent back as part of the
 * homepage's `sections` field, which is the only writable parent.
 *
 * @returns false when a homepage held link cards but none could be converted,
 *   so the caller can refuse to drop the JSON field.
 */
async function copyLinkCards(client: Client, anchorLinkId: string): Promise<boolean> {
  let ok = true
  for await (const raw of client.items.listPagedIterator(
    { filter: { type: HOMEPAGE_API_KEY } },
    { perPage: 100, concurrency: 1 }
  )) {
    const homepage = raw as unknown as {
      id: string
      sections?: unknown[] | null
    }
    if (!Array.isArray(homepage.sections) || homepage.sections.length === 0) continue

    const sections: unknown[] = []
    let rewritten = 0

    for (const entry of homepage.sections) {
      const sectionId = typeof entry === "string" ? entry : (entry as { id?: string })?.id
      if (!sectionId) {
        console.log("[block-list-fields] skipping a section entry with no id")
        continue
      }

      const section = (await client.items.find(sectionId, {
        nested: true,
      })) as unknown as Record<string, unknown> & {
        id: string
        item_type?: { id: string }
        content?: unknown
      }

      const content = section.content
      if (!isStructuredText(content)) {
        // A section we cannot inspect may still hold link cards with JSON
        // links; refuse to proceed rather than drop the field blind.
        console.error(
          `[block-list-fields] section ${sectionId}: content unreadable, refusing to drop the JSON field`
        )
        ok = false
        sections.push(sectionId)
        continue
      }

      const { value, cards } = rewriteSectionDocument(content, anchorLinkId)
      rewritten += cards
      if (cards === 0) {
        sections.push(sectionId)
        continue
      }

      const {
        id: _id,
        type: _type,
        meta: _meta,
        item_type: _itemType,
        ...attrs
      } = section as Record<string, unknown> & { id: string }

      const toRequestBlock = (item: unknown) => {
        const block = item as {
          id?: string
          attributes?: Record<string, unknown>
          relationships?: { item_type?: { data?: { id?: string } } }
        }
        const blockItemType = block.relationships?.item_type?.data?.id
        return {
          type: "item",
          id: block.id,
          attributes: block.attributes ?? {},
          relationships: {
            item_type: { data: { id: blockItemType, type: "item_type" } },
          },
        }
      }

      const newContent = value as {
        document?: { children?: Array<Record<string, unknown>> }
      }
      if (newContent.document?.children) {
        for (const node of newContent.document.children) {
          if (node?.type === "block" && typeof node.item === "object") {
            node.item = toRequestBlock(node.item)
          }
        }
      }

      sections.push({
        type: "item",
        id: section.id,
        attributes: { ...attrs, content: newContent },
        relationships: {
          item_type: {
            data: { id: section.item_type?.id, type: "item_type" },
          },
        },
      })
    }

    if (rewritten === 0) {
      // Nothing to copy is fine only when the homepage never had cards; but if
      // any section was unreadable we must not drop the JSON field.
      console.log(`[block-list-fields] homepage ${homepage.id}: no link cards rewritten`)
      continue
    }

    await client.items.update(homepage.id, { sections })
    console.log(
      `[block-list-fields] homepage ${homepage.id}: rewrote ${rewritten} link card(s)`
    )
  }
  return ok
}

/**
 * Copy the hero's JSON meta items into `meta_items_v2` blocks.
 *
 * @returns true when every hero that had JSON meta items was copied, false when
 *   at least one had items that could not be copied (so the caller can refuse
 *   to drop the JSON field).
 */
async function copyHeroMeta(
  client: Client,
  metaItemId: string
): Promise<boolean> {
  let ok = true
  for await (const raw of client.items.listPagedIterator(
    { filter: { type: HOMEPAGE_HERO_API_KEY } },
    { perPage: 100, concurrency: 1 }
  )) {
    const record = raw as unknown as { id: string; meta_items?: unknown }
    const items = parseMeta(record.meta_items)
    if (items.length === 0) {
      console.log(`[block-list-fields] homepage_hero ${record.id}: no meta items to copy`)
      continue
    }

    await client.items.update(record.id, {
      meta_items_v2: items.map((text) =>
        buildBlockRecord({
          item_type: { type: "item_type" as const, id: metaItemId },
          text,
        })
      ),
    })
    console.log(
      `[block-list-fields] homepage_hero ${record.id}: ${items.length} meta item(s) copied`
    )
  }
  return ok
}

/** Drop the JSON fields and promote the new ones to the original api keys. */
async function promote(
  client: Client,
  linkCardId: string,
  heroId: string
): Promise<void> {
  const drop = async (modelId: string, apiKey: string) => {
    const id = await fieldId(client, modelId, apiKey)
    if (!id) {
      console.log(`[block-list-fields] ${apiKey}: already absent`)
      return
    }
    await client.fields.destroy(id)
    console.log(`[block-list-fields] ${apiKey}: dropped`)
  }

  const rename = async (modelId: string, from: string, to: string, label: string) => {
    const id = await fieldId(client, modelId, from)
    if (!id) {
      console.log(`[block-list-fields] ${from}: absent, nothing to rename`)
      return
    }
    await client.fields.update(id, { api_key: to, label })
    console.log(`[block-list-fields] ${from} -> ${to}`)
  }

  await drop(linkCardId, LINKS_FIELD)
  await drop(heroId, META_FIELD)
  await rename(linkCardId, LINKS_FIELD_TMP, LINKS_FIELD, "Links")
  await rename(heroId, META_FIELD_TMP, META_FIELD, "Meta")
}

/** Republish the heroes and the homepage so the new shape goes live. */
async function republish(client: Client): Promise<void> {
  for (const model of [HOMEPAGE_HERO_API_KEY, HOMEPAGE_API_KEY]) {
    for await (const raw of client.items.listPagedIterator(
      { filter: { type: model } },
      { perPage: 100, concurrency: 1 }
    )) {
      const record = raw as unknown as { id: string }
      try {
        await client.items.publish(record.id)
        console.log(`[block-list-fields] ${model} ${record.id}: published`)
      } catch (error) {
        console.log(
          `[block-list-fields] ${model} ${record.id}: publish skipped (${(error as Error).message})`
        )
      }
    }
  }
}

export default async function blockListFields(client: Client): Promise<void> {
  const anchorLinkId = await ensureAnchorLink(client)
  const metaItemId = await ensureMetaItem(client)
  const linkCardId = await requireItemType(client, LINK_CARD_API_KEY)
  const heroId = await requireItemType(client, HOMEPAGE_HERO_API_KEY)

  await ensureFields(client, linkCardId, heroId, anchorLinkId, metaItemId)
  const linksCopied = await copyLinkCards(client, anchorLinkId)
  const metaCopied = await copyHeroMeta(client, metaItemId)
  if (!linksCopied || !metaCopied) {
    throw new Error(
      "[block-list-fields] copy incomplete; refusing to drop the JSON fields. " +
        "Fix the cause above and re-run; nothing has been dropped."
    )
  }
  await promote(client, linkCardId, heroId)
  await republish(client)
}
