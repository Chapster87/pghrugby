import clsx from "clsx"
import Image from "next/image"

import { toImageProps } from "@/content/formatters/image"
import type { ExternalMediaBlock, ExternalMediaSource } from "@/content/model"

import MotionVideo from "./_components/motion-video"
import s from "./styles.module.css"

/**
 * One external media source: an image, or a decorative video.
 *
 * The element follows the source's own type, so a block whose desktop and
 * mobile uploads differ in kind still renders each correctly. Images carry the
 * block's alt text; a video is decorative and never does.
 *
 * @param props.source - The canonical source for this slot.
 * @param props.alt - The block's alt text, applied to images only.
 * @param props.autoplay - Whether a video plays on its own.
 * @param props.loop - Whether a video restarts when it ends.
 * @returns The media element.
 */
function MediaSlot({
  source,
  alt,
  autoplay,
  loop,
}: {
  source: ExternalMediaSource
  alt: string | null
  autoplay: boolean
  loop: boolean
}) {
  // A source with no dimensions has nothing to reserve space with; the fallback
  // aspect ratio keeps it from collapsing to the element's default box.
  const measured = source.width !== null && source.height !== null
  const mediaClass = clsx(s.media, !measured && s.unmeasured)

  if (source.type === "video") {
    return (
      <MotionVideo
        source={source}
        autoplay={autoplay}
        loop={loop}
        className={mediaClass}
      />
    )
  }

  const image = toImageProps({
    src: source.src,
    alt: alt ?? "",
    width: source.width,
    height: source.height,
  })

  return image.kind === "sized" ? (
    <Image
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      className={mediaClass}
    />
  ) : (
    // Intentionally a raw <img>: `next/image` needs both dimensions, and a bare
    // Cloudinary URL may carry none.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image.src} alt={image.alt} className={mediaClass} />
  )
}

/**
 * A Cloudinary-backed image or video, with an optional mobile source.
 *
 * The block is the media primitive every homepage section builds on, so it
 * renders nothing but the media: no heading, no caption, no margins. The caller
 * decides the frame. The mobile source is a second element that replaces the
 * desktop one below the mobile breakpoint; when it is absent, the desktop source
 * renders at every width.
 *
 * @param props.block - The canonical external media block.
 * @returns The media, sized to its container.
 */
export default function ExternalMediaBlockView({
  block,
}: {
  block: ExternalMediaBlock
}) {
  return (
    <div className={s.root}>
      <div className={clsx(s.slot, block.mobile && s.desktopOnly)}>
        <MediaSlot
          source={block.desktop}
          alt={block.alt}
          autoplay={block.autoplay}
          loop={block.loop}
        />
      </div>
      {block.mobile && (
        <div className={clsx(s.slot, s.mobileOnly)}>
          <MediaSlot
            source={block.mobile}
            alt={block.alt}
            autoplay={block.autoplay}
            loop={block.loop}
          />
        </div>
      )}
    </div>
  )
}
