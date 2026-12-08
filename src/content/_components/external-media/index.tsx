"use client"

import clsx from "clsx"
import Image, { getImageProps } from "next/image"
import { useSyncExternalStore } from "react"

import { toImageProps } from "@/content/formatters/image"
import type { ExternalMediaBlock, ExternalMediaSource } from "@/content/model"

import MotionVideo from "./_components/motion-video"
import s from "./styles.module.css"

/**
 * The viewport below which the mobile source replaces the desktop one.
 *
 * Mirrors `--viewport-md` in `src/styles/custom-media.css`, so the swap happens
 * at the same width as the rest of the layout's mobile breakpoint.
 */
const MOBILE_MEDIA = "(max-width: 768px)"

/**
 * Subscribe to viewport changes across the mobile breakpoint.
 *
 * @param onStoreChange - React's re-render callback.
 * @returns The unsubscribe function.
 */
function subscribe(onStoreChange: () => void): () => void {
  const query = window.matchMedia(MOBILE_MEDIA)
  query.addEventListener("change", onStoreChange)
  return () => query.removeEventListener("change", onStoreChange)
}

/**
 * Read whether the viewport is at or below the mobile breakpoint.
 *
 * @returns True when the mobile source should render.
 */
function getSnapshot(): boolean {
  return window.matchMedia(MOBILE_MEDIA).matches
}

/**
 * The breakpoint the server assumes.
 *
 * The server cannot know the viewport, and the desktop source is the required
 * one, so the server-rendered HTML and the first paint are the desktop slot. A
 * visitor below the breakpoint keeps it until the client has read the real
 * width, which is one render after hydration — no mismatch warning.
 *
 * @returns Always false.
 */
function getServerSnapshot(): boolean {
  return false
}

/**
 * One external media source: an image, or a decorative video.
 *
 * The element follows the source's own type, so a block whose desktop and
 * mobile uploads differ in kind still renders each correctly. Images carry the
 * block's alt text; a video is decorative and never does.
 *
 * @param props.source - The canonical source to render.
 * @param props.alt - The block's alt text, applied to images only.
 * @param props.autoplay - Whether a video plays on its own.
 * @param props.loop - Whether a video restarts when it ends.
 * @param props.priority - Whether an image is above the fold and should load eagerly.
 * @returns The media element.
 */
function MediaSlot({
  source,
  alt,
  autoplay,
  loop,
  priority,
}: {
  source: ExternalMediaSource
  alt: string | null
  autoplay: boolean
  loop: boolean
  priority: boolean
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
      priority={priority}
      className={mediaClass}
    />
  ) : (
    // Intentionally a raw <img>: `next/image` needs both dimensions, and a bare
    // Cloudinary URL may carry none.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.src}
      alt={image.alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className={mediaClass}
    />
  )
}

/**
 * Two image sources as one `<picture>`.
 *
 * An image pair is the one case the browser itself can resolve: the `media`
 * attribute on `<source>` is evaluated before any request, so a narrow viewport
 * fetches only the mobile file and a wide one fetches only the desktop file —
 * no JavaScript, no hydration race, and no download of the source that will not
 * be shown. `getImageProps` keeps `next/image`'s resizing and the priority hint
 * on the fallback image.
 *
 * @param props.desktop - The wide-viewport image.
 * @param props.mobile - The narrow-viewport image.
 * @param props.alt - Alt text for both sources.
 * @param props.priority - Whether to load the image eagerly.
 * @returns The picture element.
 */
function PictureImage({
  desktop,
  mobile,
  alt,
  priority,
}: {
  desktop: ExternalMediaSource
  mobile: ExternalMediaSource
  alt: string | null
  priority: boolean
}) {
  const desktopImage = toImageProps({
    src: desktop.src,
    alt: alt ?? "",
    width: desktop.width,
    height: desktop.height,
  })
  const mobileImage = toImageProps({
    src: mobile.src,
    alt: alt ?? "",
    width: mobile.width,
    height: mobile.height,
  })

  if (desktopImage.kind === "sized" && mobileImage.kind === "sized") {
    const { props: desktopProps } = getImageProps({
      src: desktopImage.src,
      alt: desktopImage.alt,
      width: desktopImage.width,
      height: desktopImage.height,
      sizes: "100vw",
      priority,
      fetchPriority: priority ? "high" : undefined,
    })
    const { props: mobileProps } = getImageProps({
      src: mobileImage.src,
      alt: mobileImage.alt,
      width: mobileImage.width,
      height: mobileImage.height,
      sizes: "100vw",
    })

    return (
      <picture>
        <source media={MOBILE_MEDIA} srcSet={mobileProps.srcSet} />
        {/* `desktopProps` carries alt; naming it again keeps the a11y rule
            able to see it through the spread. */}
        <img {...desktopProps} alt={desktopImage.alt} className={s.media} />
      </picture>
    )
  }

  // One of the sources is unmeasured, so it cannot go through `next/image`.
  // The plain URLs still let the browser choose before fetching.
  return (
    <picture>
      <source media={MOBILE_MEDIA} srcSet={mobileImage.src} />
      <img
        src={desktopImage.src}
        alt={desktopImage.alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        className={clsx(s.media, s.unmeasured)}
      />
    </picture>
  )
}

/**
 * A Cloudinary-backed image or video, with an optional mobile source.
 *
 * The block is the media primitive every homepage section builds on, so it
 * renders nothing but the media: no heading, no caption, no margins. The caller
 * decides the frame.
 *
 * Exactly one source is mounted. An image pair is resolved by the browser
 * through `<picture>`, which loads only the matching file. Anything involving a
 * video — which has no media-query source — is chosen with the breakpoint hook:
 * the server renders the desktop source, and the mobile one replaces it after
 * hydration when the query matches.
 *
 * @param props.block - The canonical external media block.
 * @returns The active media source, sized to its container.
 */
export default function ExternalMediaBlockView({
  block,
}: {
  block: ExternalMediaBlock
}) {
  const mobileViewport = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )
  const { desktop, mobile } = block

  if (desktop.type === "image" && mobile?.type === "image") {
    return (
      <div className={s.root}>
        <PictureImage
          desktop={desktop}
          mobile={mobile}
          alt={block.alt}
          priority={block.priority}
        />
      </div>
    )
  }

  const source = mobileViewport && mobile ? mobile : desktop

  return (
    <div className={s.root}>
      <MediaSlot
        source={source}
        alt={block.alt}
        autoplay={block.autoplay}
        loop={block.loop}
        priority={block.priority}
      />
    </div>
  )
}
