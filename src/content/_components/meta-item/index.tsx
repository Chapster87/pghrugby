import type { MetaItemBlock } from "@/content/model"

/**
 * One entry in the hero's dot-separated meta row.
 *
 * Rendered bare: the hero composes the row (separator dots, flex layout) and
 * only needs the text. Used standalone it renders as plain text, which is the
 * honest fallback for a stray embed in a body.
 *
 * @param props.block - The canonical meta item block.
 * @returns The item's text.
 */
export default function MetaItemBlockView({
  block,
}: {
  block: MetaItemBlock
}) {
  return <>{block.text}</>
}
