import HomepageHeroView from "@/content/_components/hero"

import { heroVariants } from "./fixtures"
import s from "./style.module.css"

/**
 * The homepage hero, rendered from canonical fixtures.
 *
 * The hero is full-bleed by design; the stage clips it to the content column
 * so the demo stays readable next to the other workbench sections.
 */
const groups = [
  {
    title: "Video, two actions",
    note: "The live homepage shape: video behind the overlay, the gold words in the headline, primary and secondary actions, and the dot-separated meta row.",
    hero: heroVariants.video,
  },
  {
    title: "Image, one action",
    note: "A still image instead of video, with the secondary action omitted.",
    hero: heroVariants.imageSingleAction,
  },
  {
    title: "No meta row",
    note: "An empty meta list renders nothing - the row and its dots disappear entirely.",
    hero: heroVariants.minimal,
  },
]

/** The demo's specimens, in the order the groups read. */
export default function HeroSpecimens() {
  return (
    <>
      {groups.map((group) => (
        <div key={group.hero.id} className={s.group}>
          <h3 className={s.groupTitle}>{group.title}</h3>
          <p className={s.note}>{group.note}</p>
          <div className={s.stage}>
            <HomepageHeroView hero={group.hero} />
          </div>
        </div>
      ))}
    </>
  )
}
