import type { ExternalMediaBlock } from "@/content/model"

/**
 * Canonical fixtures for the external-media demo.
 *
 * Plain objects: no CMS, no `__typename`, no Cloudinary JSON. The URLs point at
 * Cloudinary's public demo account so the image and video really load, but the
 * values are samples, not club content.
 */

/** An image on both breakpoints, so the mobile source can be seen. */
const imageFixture: ExternalMediaBlock = {
  kind: "externalMedia",
  id: "fixture-external-image",
  desktop: {
    type: "image",
    src: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    poster: null,
    width: 1200,
    height: 800,
  },
  mobile: {
    type: "image",
    src: "https://res.cloudinary.com/demo/image/upload/w_800/sample.jpg",
    poster: null,
    width: 800,
    height: 533,
  },
  alt: "Sample image fixture",
  autoplay: true,
  loop: true,
  priority: true,
}

/** A video with no mobile source, so desktop is what every width renders. */
const videoFixture: ExternalMediaBlock = {
  kind: "externalMedia",
  id: "fixture-external-video",
  desktop: {
    type: "video",
    src: "https://res.cloudinary.com/demo/video/upload/dog.mp4",
    poster: "https://res.cloudinary.com/demo/video/upload/so_0/dog.jpg",
    width: null,
    height: null,
  },
  mobile: null,
  alt: null,
  autoplay: true,
  loop: true,
  priority: false,
}

/** The two fixtures the demo presents. */
export const externalMediaFixtures = {
  image: imageFixture,
  video: videoFixture,
} as const
