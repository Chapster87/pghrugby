import { RenderBlock } from "@/content/render-content"

import { externalMediaFixtures } from "./fixtures"
import s from "./style.module.css"

/**
 * The external media block, rendered from hand-written fixtures.
 *
 * Rendering goes through the shared registry, so this page proves the same path
 * a page body takes. The image fixture ships a mobile source; the video one does
 * not, which is also the fallback case — resize the window to see each.
 */
const groups = [
  {
    title: "Image with a mobile source",
    note: "The desktop upload is a 1200 × 800 sample. Below the mobile breakpoint the narrower 800-wide upload replaces it; shrink the window to see the swap.",
    block: externalMediaFixtures.image,
  },
  {
    title: "Video",
    note: "A Cloudinary video with no mobile source, so the desktop file renders at every width. It is muted, autoplays, loops and uses its derived first frame as the poster. Turn on the system's reduced-motion setting to see the poster instead of playback.",
    block: externalMediaFixtures.video,
  },
]

/** The demo's specimens, in the order the groups read. */
export default function ExternalMediaSpecimens() {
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
