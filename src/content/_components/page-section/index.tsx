import clsx from "clsx"

import type { PageSectionBlock } from "@/content/model"
import RenderContent from "@/content/render-content"

import s from "./styles.module.css"

/**
 * One authored page section: an optional heading over a body of rich text.
 *
 * The section renders as a full-width band whose surface and text colour follow
 * `theme`; an optional `background` overrides only the band colour, so the text
 * keeps the theme's contrast pairing. It renders nothing when the editor gave
 * neither a heading nor a body, so an empty section leaves no gap.
 *
 * The body is ordinary rich text rendered through the shared document renderer,
 * which means it composes from the same embeds any body does. The band's
 * stylesheet turns that body into a grid so two adjacent `link_card`s sit side
 * by side while prose and a `cta_block` span the full width.
 *
 * @param props.block - The canonical page section block.
 * @returns The section, or null when it has no heading and no body.
 */
export default function PageSectionBlockView({
  block,
}: {
  block: PageSectionBlock
}) {
  if (!block.title && !block.content) return null

  return (
    <section
      className={clsx(s.section, block.theme === "dark" ? s.dark : s.light)}
      style={block.background ? { background: block.background } : undefined}
      data-content-block="page_section"
    >
      <div className={s.inner}>
        {block.title ? (
          <div className={s.head}>
            <h2 className={s.title}>{block.title}</h2>
          </div>
        ) : null}

        {block.content ? (
          <div className={s.body}>
            <RenderContent content={block.content} />
          </div>
        ) : null}
      </div>
    </section>
  )
}
