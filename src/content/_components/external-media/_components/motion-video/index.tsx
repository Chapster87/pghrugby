"use client"

import { useSyncExternalStore } from "react"

import type { ExternalMediaSource } from "@/content/model"

/** The visitor's motion preference, as a media query. */
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

/**
 * Subscribe to changes in the motion preference.
 *
 * @param onStoreChange - React's re-render callback.
 * @returns The unsubscribe function.
 */
function subscribe(onStoreChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION_QUERY)
  query.addEventListener("change", onStoreChange)
  return () => query.removeEventListener("change", onStoreChange)
}

/**
 * Read the current motion preference.
 *
 * @returns Whether the visitor asked for reduced motion.
 */
function getSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

/**
 * The preference the server assumes.
 *
 * The server cannot know it, and a still never plays, so the safe assumption is
 * "reduce": the first paint shows the poster, and a visitor who allows motion
 * gets the video as soon as the client has read the real value.
 *
 * @returns Always true.
 */
function getServerSnapshot(): boolean {
  return true
}

/**
 * A decorative video that yields to `prefers-reduced-motion`.
 *
 * With motion allowed the video is muted, looping and plays inline, exactly what
 * an autoplaying background needs. When the visitor asks for reduced motion it
 * is replaced by the derived first-frame poster, so no motion ever starts and the
 * video file is not fetched at all. A video without a derivable poster renders
 * paused instead, which is the only still it can supply without moving.
 *
 * @param props.source - The canonical source; must be a video.
 * @param props.autoplay - Whether to play on its own.
 * @param props.loop - Whether to restart when it ends.
 * @param props.className - Sizing classes from the caller's CSS module.
 * @returns The video, or its poster.
 */
export default function MotionVideo({
  source,
  autoplay,
  loop,
  className,
}: {
  source: ExternalMediaSource
  autoplay: boolean
  loop: boolean
  className?: string
}) {
  const reducedMotion = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )

  if (reducedMotion) {
    return source.poster ? (
      // The poster is the video's own still, so it is decoration, not a second
      // image with its own meaning. Its intrinsic size is carried over from the
      // upload so swapping it for the video does not shift the layout.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={source.poster}
        alt=""
        aria-hidden="true"
        className={className}
        width={source.width ?? undefined}
        height={source.height ?? undefined}
      />
    ) : (
      <video
        src={source.src}
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        className={className}
        width={source.width ?? undefined}
        height={source.height ?? undefined}
      />
    )
  }

  return (
    <video
      src={source.src}
      poster={source.poster ?? undefined}
      muted
      loop={loop}
      autoPlay={autoplay}
      playsInline
      preload="metadata"
      aria-hidden="true"
      className={className}
      width={source.width ?? undefined}
      height={source.height ?? undefined}
    />
  )
}
