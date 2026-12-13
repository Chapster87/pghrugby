import { RenderBlock } from "@/content/render-content"

import { pageSectionVariants } from "./fixtures"
import s from "./style.module.css"

/**
 * The page section, rendered from fixtures through the shared registry.
 *
 * The main specimen is the legacy "Forward With Honor" band rebuilt as one
 * section body: the two link cards sit side by side because the section body is
 * a grid, while the prose and the newsletter cta span the full width. The dark
 * specimen shows the same body on the grey band.
 */
const groups = [
  {
    title: "Forward With Honor (light)",
    note: "The full band: heading, intro prose, two link cards side by side, fine print and the newsletter cta — one authored section.",
    block: pageSectionVariants.forwardWithHonor,
  },
  {
    title: "Dark theme",
    note: "The same body on the grey band with light text. Section links turn stadium gold so they stay legible.",
    block: pageSectionVariants.dark,
  },
  {
    title: "Custom background",
    note: "The background field overrides only the band colour; the text keeps the theme's contrast pairing.",
    block: pageSectionVariants.backgroundOverride,
  },
]

/** The demo's specimens, in the order the groups read. */
export default function PageSectionSpecimens() {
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
