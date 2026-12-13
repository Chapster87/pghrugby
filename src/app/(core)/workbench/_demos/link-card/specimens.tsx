import { RenderBlock } from "@/content/render-content"

import { linkCardVariants } from "./fixtures"
import s from "./style.module.css"

/**
 * The link card, rendered from hand-written fixtures through the shared registry.
 *
 * Static cards are not interactive, so this demo is a plain server component.
 */
const groups = [
  {
    title: "Linked heading with links",
    note: "The full card: the heading links to the team page, a one-line summary, and a row of gold-underlined links.",
    block: linkCardVariants.linked,
  },
  {
    title: "No destination",
    note: "With no href the heading is plain text; only the links row navigates.",
    block: linkCardVariants.plainTitle,
  },
  {
    title: "No summary",
    note: "A summary is optional — the card keeps its padding and reads from the heading straight to the links.",
    block: linkCardVariants.noSummary,
  },
  {
    title: "No links",
    note: "A links row is optional too; links beyond four are dropped by the adapter, not the card.",
    block: linkCardVariants.noLinks,
  },
]

/** The demo's specimens, in the order the groups read. */
export default function LinkCardSpecimens() {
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
