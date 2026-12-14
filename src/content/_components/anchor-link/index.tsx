import AnchorLink from "@/components/anchor-link"
import type { AnchorLinkBlock } from "@/content/model"

/**
 * A standalone anchor link.
 *
 * A thin wrapper over the shared `AnchorLink` marketing link, so an anchor
 * authored in the CMS renders exactly like one hand-placed in a component.
 *
 * @param props.block - The canonical anchor link block.
 * @returns The link.
 */
export default function AnchorLinkBlockView({
  block,
}: {
  block: AnchorLinkBlock
}) {
  return (
    <AnchorLink href={block.href} openInNewTab={block.openInNewTab}>
      {block.label}
    </AnchorLink>
  )
}
