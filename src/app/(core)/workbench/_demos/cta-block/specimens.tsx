import { RenderBlock } from "@/content/render-content"

import { ctaBlockVariants } from "./fixtures"
import s from "./style.module.css"

/**
 * The cta block, rendered from hand-written fixtures through the shared registry.
 */
const groups = [
  {
    title: "Heading, copy and one button",
    note: "The legacy newsletter panel: copy on the left, the button on the right at desktop and stacked below. The gold hairline rides the top edge.",
    block: ctaBlockVariants.withText,
  },
  {
    title: "Heading and button only",
    note: "The copy is optional; the panel still splits into copy and action.",
    block: ctaBlockVariants.withoutText,
  },
]

/** The demo's specimens, in the order the groups read. */
export default function CtaBlockSpecimens() {
  return (
    <>
      {groups.map((group) => (
        <div key={group.block.id} className={s.group}>
          <h3 className={s.groupTitle}>{group.title}</h3>
          <p className={s.note}>{group.note}</p>
          <div className={s.stage}>
            <RenderBlock block={group.block} />
          </div>
        </div>
      ))}
    </>
  )
}
