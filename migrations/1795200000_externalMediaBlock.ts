import { Client } from "datocms/lib/cma-client-node"

/**
 * Add the `external_media_block` block: one Cloudinary image or video, with an
 * optional separate source for narrow viewports.
 *
 * This is the media primitive the homepage hero and every later section use. It
 * holds either an image or a video — Cloudinary's own `resource_type` decides
 * which — so the editor authors one block whichever media the section shows.
 *
 * The shape:
 *
 * - `desktop` is required. It is the Cloudinary upload serialized into a JSON
 *   field, read exactly the way `external_image_block.cloudinary` already is.
 * - `mobile` is optional and the same shape. When it is empty the block renders
 *   `desktop` at every width, so the field is an optimisation, not a second
 *   authoring path.
 * - `alt` is optional and applies to images only; a video is decorative.
 * - `autoplay` and `loop` default to true, matching how a hero video is expected
 *   to behave. `prefers-reduced-motion` is the renderer's concern, not a field.
 *
 * Both JSON fields reuse the Cloudinary picker the project already installed on
 * `external_image_block.cloudinary`, so the editor gets the same upload widget
 * here. The appearance is copied from that field at run time rather than
 * hard-coded, so a plugin change stays in one place.
 *
 * Purely additive and idempotent: the model is created only when missing, each
 * field only when missing, and nothing is renamed or destroyed. The block is not
 * added to any body or Modular Content field here — wiring it into the homepage
 * is the hero ticket's job.
 */

/** The block's model api_key and label in the CMS. */
const BLOCK = {
  apiKey: "external_media_block",
  name: "External media",
} as const

/** The field whose Cloudinary picker appearance this block reuses. */
const PICKER_SOURCE = {
  modelApiKey: "external_image_block",
  fieldApiKey: "cloudinary",
} as const

/** A field's appearance, as `fields.create` accepts it. */
type FieldAppearance = Parameters<Client["fields"]["create"]>[1]["appearance"]

/** A model id by api_key, or null when the project has no such model. */
async function itemTypeId(
  client: Client,
  apiKey: string
): Promise<string | null> {
  const itemTypes = await client.itemTypes.list()
  return itemTypes.find((itemType) => itemType.api_key === apiKey)?.id ?? null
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
    console.log(`[external-media] ${field.api_key}: already present`)
    return
  }

  await client.fields.create(modelId, field)
  console.log(`[external-media] ${field.api_key}: created`)
}

/**
 * The Cloudinary picker appearance, or the plain JSON editor when the source
 * field is absent.
 *
 * Copying the installed plugin's editor id is what gives these fields the same
 * upload widget as `external_image_block`. A project without that field still
 * gets a usable JSON editor rather than a migration failure.
 *
 * @returns The appearance for the block's two JSON source fields.
 */
async function mediaAppearance(
  client: Client
): Promise<FieldAppearance | undefined> {
  const modelId = await itemTypeId(client, PICKER_SOURCE.modelApiKey)
  if (!modelId) return { addons: [], editor: "json", parameters: {} }

  const fields = await client.fields.list(modelId)
  const picker = fields.find(
    (field) => field.api_key === PICKER_SOURCE.fieldApiKey
  )

  return picker?.appearance ?? { addons: [], editor: "json", parameters: {} }
}

/** Create the block model when missing, then complete its fields. */
async function ensureBlock(client: Client): Promise<void> {
  let blockId = await itemTypeId(client, BLOCK.apiKey)

  if (!blockId) {
    const created = await client.itemTypes.create({
      name: BLOCK.name,
      api_key: BLOCK.apiKey,
      modular_block: true,
    })
    blockId = created.id
    console.log(`[external-media] ${BLOCK.apiKey}: created`)
  } else {
    console.log(`[external-media] ${BLOCK.apiKey}: already present`)
  }

  const appearance = await mediaAppearance(client)

  await ensureField(client, blockId, {
    label: "Desktop source",
    api_key: "desktop",
    field_type: "json",
    hint: "The Cloudinary upload shown at wide viewports. An image or a video — the upload's resource type decides which.",
    validators: { required: {} },
    appearance,
  })

  await ensureField(client, blockId, {
    label: "Mobile source",
    api_key: "mobile",
    field_type: "json",
    hint: "Optional Cloudinary upload shown below the mobile breakpoint. Leave empty to use the desktop source at every width.",
    appearance,
  })

  await ensureField(client, blockId, {
    label: "Alt text",
    api_key: "alt",
    field_type: "string",
    hint: "Describes the media for screen readers. Applies to images only; videos are decorative.",
  })

  await ensureField(client, blockId, {
    label: "Autoplay",
    api_key: "autoplay",
    field_type: "boolean",
    hint: "Play a video automatically. Ignored for images and when the visitor asks for reduced motion.",
    default_value: true,
  })

  await ensureField(client, blockId, {
    label: "Loop",
    api_key: "loop",
    field_type: "boolean",
    hint: "Restart a video when it ends. Ignored for images.",
    default_value: true,
  })
}

export default async function externalMediaBlock(
  client: Client
): Promise<void> {
  await ensureBlock(client)
}
