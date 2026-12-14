import LinkButtonBlockView from "@/content/_components/link-button"
import type { CtaBlock } from "@/content/model"

import s from "./styles.module.css"

/**
 * A single call to action in a panel: a heading and optional copy on the left,
 * one shared link button on the right (stacked above the desktop breakpoint).
 *
 * The wireframe is the legacy `.newsletter` band — a grey card with a gold top
 * hairline — but the block is generic, so nothing here names a newsletter.
 *
 * @param props.block - The canonical cta block.
 * @returns The call-to-action panel.
 */
export default function CtaBlockView({ block }: { block: CtaBlock }) {
  return (
    <div className={s.band} data-content-block="cta_block">
      <div className={s.copy}>
        <h3 className={s.title}>{block.title}</h3>
        {block.text ? <p className={s.text}>{block.text}</p> : null}
      </div>
      <div className={s.action}>
        <LinkButtonBlockView block={block.action} />
      </div>
    </div>
  )
}
