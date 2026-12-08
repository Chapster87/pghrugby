import { Client } from "datocms/lib/cma-client-node"

/**
 * Add the `priority` hint to `external_media_block`.
 *
 * A hero's media is above the fold, so its image must not wait for `next/image`'s
 * lazy loading. The hint belongs to the block because only the editor knows where
 * the section sits on the page; the renderer passes it straight to the image.
 *
 * Default false: every existing block keeps today's behaviour, and a section
 * below the fold opts in only when it needs to. Ignored for a video.
 *
 * Purely additive and idempotent: the field is created only when missing and
 * nothing is renamed or destroyed. Applied in place on `main`, no fork.
 */

/** The block model that gains the field. */
const BLOCK_API_KEY = "external_media_block"

/** A model id by api_key, or null when the project has no such model. */
async function itemTypeId(
  client: Client,
  apiKey: string
): Promise<string | null> {
  const itemTypes = await client.itemTypes.list()
  return itemTypes.find((itemType) => itemType.api_key === apiKey)?.id ?? null
}

export default async function externalMediaBlockPriority(
  client: Client
): Promise<void> {
  const modelId = await itemTypeId(client, BLOCK_API_KEY)
  if (!modelId) {
    throw new Error(
      `[external-media-priority] model "${BLOCK_API_KEY}" not found in this environment`
    )
  }

  const fields = await client.fields.list(modelId)
  if (fields.some((field) => field.api_key === "priority")) {
    console.log(`[external-media-priority] priority: already present`)
    return
  }

  await client.fields.create(modelId, {
    label: "Priority",
    api_key: "priority",
    field_type: "boolean",
    hint: "Load an image eagerly because it is above the fold. Ignored for videos.",
    default_value: false,
  })

  console.log(`[external-media-priority] priority: created`)
}
