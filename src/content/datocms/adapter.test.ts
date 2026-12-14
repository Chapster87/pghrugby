import { describe, expect, it } from "vitest"

import {
  toContentBlock,
  toContentBlocks,
  toHomepageHero,
  toMetaImageUrl,
  toRichText,
} from "./adapter"
import type {
  DatoAsset,
  DatoBlockRecord,
  DatoHomepageHeroRecord,
} from "./types"

/**
 * A DatoCMS upload fixture. Overrides let each spec state only the field it is
 * exercising, so a spec reads as the difference that matters.
 */
function asset(overrides: Partial<DatoAsset> = {}): DatoAsset {
  return {
    id: "asset-1",
    url: "https://example.test/image.jpg",
    alt: "A rugby ball",
    width: 800,
    height: 600,
    ...overrides,
  }
}

describe("toContentBlock — external image", () => {
  it("maps a Cloudinary upload to an image with its dimensions", () => {
    const block = toContentBlock({
      __typename: "ExternalImageBlockRecord",
      id: "block-1",
      cloudinary: {
        secure_url: "https://res.cloudinary.com/demo/image/upload/crest.png",
        public_id: "Crest/Crest",
        width: 300,
        height: 300,
      },
    })

    expect(block).toEqual({
      kind: "inlineImage",
      id: "block-1",
      image: {
        src: "https://res.cloudinary.com/demo/image/upload/crest.png",
        alt: "Crest/Crest",
        width: 300,
        height: 300,
      },
      caption: null,
      alignment: "center",
      width: "normal",
      link: null,
    })
  })

  it("falls back to the bare URL with unknown dimensions when the upload is absent", () => {
    const block = toContentBlock({
      __typename: "ExternalImageBlockRecord",
      id: "block-1",
      url: "https://res.cloudinary.com/demo/image/upload/crest.png",
    })

    expect(block).toEqual({
      kind: "inlineImage",
      id: "block-1",
      image: {
        src: "https://res.cloudinary.com/demo/image/upload/crest.png",
        alt: "",
        width: null,
        height: null,
      },
      caption: null,
      alignment: "center",
      width: "normal",
      link: null,
    })
  })

  it("does not parse dimensions out of the URL", () => {
    // A draft read carries Content-Link stega, which rewrites string fields, so
    // a regex over the URL would stop matching in preview only. Dimensions must
    // come from the upload's own fields or not at all.
    const block = toContentBlock({
      __typename: "ExternalImageBlockRecord",
      id: "block-1",
      url: "https://res.cloudinary.com/demo/image/upload/w_300,h_300,c_scale/crest.png",
    })

    expect(block).toMatchObject({
      image: { width: null, height: null },
    })
  })

  it("returns null when neither the upload nor the URL is present", () => {
    expect(
      toContentBlock({
        __typename: "ExternalImageBlockRecord",
        id: "block-1",
      })
    ).toBeNull()
  })

  it("returns null when the upload has no secure_url and there is no URL", () => {
    expect(
      toContentBlock({
        __typename: "ExternalImageBlockRecord",
        id: "block-1",
        cloudinary: { public_id: "Crest/Crest" },
      })
    ).toBeNull()
  })

  it("returns null when the upload is not an object", () => {
    expect(
      toContentBlock({
        __typename: "ExternalImageBlockRecord",
        id: "block-1",
        cloudinary: "not-an-upload",
      })
    ).toBeNull()
  })
})

describe("toContentBlock — image", () => {
  it("maps an asset to an image", () => {
    expect(
      toContentBlock({
        __typename: "ImageBlockRecord",
        id: "block-2",
        asset: asset(),
      })
    ).toEqual({
      kind: "inlineImage",
      id: "block-2",
      image: {
        src: "https://example.test/image.jpg",
        alt: "A rugby ball",
        width: 800,
        height: 600,
      },
      caption: null,
      alignment: "center",
      width: "normal",
      link: null,
    })
  })

  it("defaults a missing alt to an empty string", () => {
    const block = toContentBlock({
      __typename: "ImageBlockRecord",
      id: "block-2",
      asset: asset({ alt: null }),
    })

    expect(block).toMatchObject({ image: { alt: "" } })
  })

  it("returns null when the asset is missing", () => {
    expect(
      toContentBlock({ __typename: "ImageBlockRecord", id: "block-2" })
    ).toBeNull()
  })

  it("returns null when the asset carries no URL", () => {
    expect(
      toContentBlock({
        __typename: "ImageBlockRecord",
        id: "block-2",
        asset: asset({ url: "" }),
      })
    ).toBeNull()
  })
})

describe("toContentBlock — inline image fields", () => {
  it("maps the caption, alignment, width and link", () => {
    const block = toContentBlock({
      __typename: "ImageBlockRecord",
      id: "block-2",
      asset: asset(),
      caption: "A caption",
      alignment: "left",
      width: "wide",
      linkUrl: "/membership",
      openInNewTab: true,
    })

    expect(block).toMatchObject({
      caption: "A caption",
      alignment: "left",
      width: "wide",
      link: { href: "/membership", openInNewTab: true },
    })
  })

  it("defaults an unknown alignment and width", () => {
    const block = toContentBlock({
      __typename: "ImageBlockRecord",
      id: "block-2",
      asset: asset(),
      alignment: "diagonal",
      width: "enormous",
    })

    expect(block).toMatchObject({ alignment: "center", width: "normal" })
  })

  it("defaults openInNewTab to false when a link is present", () => {
    const block = toContentBlock({
      __typename: "ImageBlockRecord",
      id: "block-2",
      asset: asset(),
      linkUrl: "/membership",
    })

    expect(block).toMatchObject({
      link: { href: "/membership", openInNewTab: false },
    })
  })

  it("prefers the alt override over the asset's alt", () => {
    const block = toContentBlock({
      __typename: "ImageBlockRecord",
      id: "block-2",
      asset: asset({ alt: "Asset alt" }),
      alt: "Override alt",
    })

    expect(block).toMatchObject({ image: { alt: "Override alt" } })
  })

  it("prefers the alt override over a Cloudinary public_id", () => {
    const block = toContentBlock({
      __typename: "ExternalImageBlockRecord",
      id: "block-1",
      cloudinary: {
        secure_url: "https://res.cloudinary.com/demo/image/upload/crest.png",
        public_id: "Crest/Crest",
      },
      alt: "Override alt",
    })

    expect(block).toMatchObject({ image: { alt: "Override alt" } })
  })

  it("ignores stega in the alignment, width and link fields", () => {
    // A draft read rewrites every string, including enums and URLs. An
    // alignment compared raw to "left" would silently fall back to the default.
    const block = toContentBlock({
      __typename: "ImageBlockRecord",
      id: "block-2",
      asset: asset(),
      alignment: "left\u200B\u200C",
      width: "wide\u200B",
      linkUrl: "/membership\u200B",
    })

    expect(block).toMatchObject({
      alignment: "left",
      width: "wide",
      link: { href: "/membership", openInNewTab: false },
    })
  })

  it("leaves stega in the caption untouched", () => {
    // Captions are editorial text: the stega is what makes click-to-edit work.
    const caption = "A caption\u200B"
    const block = toContentBlock({
      __typename: "ImageBlockRecord",
      id: "block-2",
      asset: asset(),
      caption,
    })

    expect(block).toMatchObject({ caption })
  })
})

describe("toContentBlock — gallery", () => {
  it("maps every asset", () => {
    const block = toContentBlock({
      __typename: "ImageGalleryBlockRecord",
      id: "block-3",
      assets: [
        asset({ id: "a", url: "https://example.test/a.jpg" }),
        asset({ id: "b", url: "https://example.test/b.jpg" }),
      ],
    })

    expect(block).toMatchObject({
      kind: "imageGallery",
      images: [
        { src: "https://example.test/a.jpg" },
        { src: "https://example.test/b.jpg" },
      ],
    })
  })

  it("drops assets with no URL", () => {
    const block = toContentBlock({
      __typename: "ImageGalleryBlockRecord",
      id: "block-3",
      assets: [
        asset({ id: "a", url: "https://example.test/a.jpg" }),
        asset({ id: "b", url: "" }),
      ],
    })

    expect(block).toMatchObject({
      images: [{ src: "https://example.test/a.jpg" }],
    })
  })

  it("returns null when there are no usable images", () => {
    expect(
      toContentBlock({
        __typename: "ImageGalleryBlockRecord",
        id: "block-3",
        assets: [],
      })
    ).toBeNull()
  })
})

describe("toContentBlock — video", () => {
  it("maps the asset URL", () => {
    expect(
      toContentBlock({
        __typename: "VideoBlockRecord",
        id: "block-4",
        asset: asset({ url: "https://example.test/clip.mp4" }),
      })
    ).toEqual({
      kind: "video",
      id: "block-4",
      src: "https://example.test/clip.mp4",
    })
  })

  it("returns null when there is no asset", () => {
    expect(
      toContentBlock({ __typename: "VideoBlockRecord", id: "block-4" })
    ).toBeNull()
  })
})

describe("toContentBlock — link button", () => {
  it("returns null while label and href are absent", () => {
    expect(
      toContentBlock({
        __typename: "LinkButtonRecord",
        id: "block-5",
        variant: "primary",
        size: "large",
        openInNewTab: true,
      })
    ).toBeNull()
  })

  it("returns null when only one of label and href is present", () => {
    expect(
      toContentBlock({
        __typename: "LinkButtonRecord",
        id: "block-5",
        label: "Join",
      })
    ).toBeNull()

    expect(
      toContentBlock({
        __typename: "LinkButtonRecord",
        id: "block-5",
        href: "/membership",
      })
    ).toBeNull()
  })

  it("maps label, href and presentation props once both exist", () => {
    expect(
      toContentBlock({
        __typename: "LinkButtonRecord",
        id: "block-5",
        label: "Join",
        href: "/membership",
        variant: "primary",
        size: "large",
        openInNewTab: true,
      })
    ).toEqual({
      kind: "linkButton",
      id: "block-5",
      label: "Join",
      href: "/membership",
      variant: "primary",
      size: "large",
      openInNewTab: true,
    })
  })

  it("defaults openInNewTab to false and the presentation props to null", () => {
    const block = toContentBlock({
      __typename: "LinkButtonRecord",
      id: "block-5",
      label: "Join",
      href: "/membership",
    })

    expect(block).toMatchObject({
      variant: null,
      size: null,
      openInNewTab: false,
    })
  })

  it("strips stega from variant and size so a secondary CTA stays secondary", () => {
    const block = toContentBlock({
      __typename: "LinkButtonRecord",
      id: "block-5",
      label: "See fixtures",
      href: "/mens-schedule",
      variant: "secondary\u200B",
      size: "large\u200B",
    })

    expect(block).toMatchObject({ variant: "secondary", size: "large" })
  })
})

describe("toContentBlocks", () => {
  it("returns an empty list for a missing or empty field", () => {
    expect(toContentBlocks(null)).toEqual([])
    expect(toContentBlocks(undefined)).toEqual([])
    expect(toContentBlocks([])).toEqual([])
  })

  it("maps every block in author order", () => {
    const blocks = toContentBlocks([
      {
        __typename: "VideoBlockRecord",
        id: "clip",
        asset: asset({ url: "https://example.test/clip.mp4" }),
      },
      { __typename: "ImageBlockRecord", id: "still", asset: asset() },
    ])

    expect(blocks.map((block) => block.id)).toEqual(["clip", "still"])
  })

  it("drops unrenderable blocks rather than storing nulls", () => {
    const blocks = toContentBlocks([
      { __typename: "ImageBlockRecord", id: "empty" },
      { __typename: "ImageBlockRecord", id: "still", asset: asset() },
    ])

    expect(blocks.map((block) => block.id)).toEqual(["still"])
  })
})

describe("toRichText", () => {
  it("returns null for a missing field", () => {
    expect(toRichText(null)).toBeNull()
    expect(toRichText(undefined)).toBeNull()
  })

  it("returns null when the field carries no value", () => {
    expect(toRichText({ value: null, blocks: [] })).toBeNull()
  })

  it("keys blocks by their source id", () => {
    const richText = toRichText({
      value: { schema: "dast" },
      blocks: [
        {
          __typename: "ImageBlockRecord",
          id: "block-2",
          asset: asset(),
        },
      ],
    })

    expect(richText?.blocks["block-2"]).toMatchObject({ kind: "inlineImage" })
  })

  it("drops unrenderable blocks rather than storing nulls", () => {
    const richText = toRichText({
      value: { schema: "dast" },
      blocks: [
        { __typename: "ImageBlockRecord", id: "empty" },
        {
          __typename: "VideoBlockRecord",
          id: "clip",
          asset: asset({ url: "https://example.test/clip.mp4" }),
        },
      ],
    })

    expect(Object.keys(richText?.blocks ?? {})).toEqual(["clip"])
  })

  it("passes the document through untouched", () => {
    const field = { value: { schema: "dast" }, blocks: [] }

    expect(toRichText(field)?.document).toBe(field)
  })
})

describe("toContentBlock — columns", () => {
  const document = { value: { schema: "dast" }, blocks: [] }

  it("maps both columns and keeps a null slot for an empty one", () => {
    const block = toContentBlock({
      __typename: "ColumnsBlockRecord",
      id: "block-6",
      split: "60/40",
      gap: "large",
      columnOne: document,
    })

    if (block?.kind !== "columns") throw new Error("expected a columns block")

    expect(block).toMatchObject({ split: "60/40", gap: "large" })
    expect(block.columns).toHaveLength(2)
    expect(block.columns[0]).not.toBeNull()
    expect(block.columns[1]).toBeNull()
  })

  it("keeps the document untouched so the renderer can resolve its embeds", () => {
    const block = toContentBlock({
      __typename: "ColumnsBlockRecord",
      id: "block-6",
      columnOne: document,
    })

    if (block?.kind !== "columns") throw new Error("expected a columns block")

    expect(block.columns[0]?.document).toBe(document)
  })

  it("defaults a missing split, gap and alignment", () => {
    expect(
      toContentBlock({ __typename: "ColumnsBlockRecord", id: "block-6" })
    ).toMatchObject({ split: "50/50", gap: "medium", alignment: "top" })
  })

  it("maps the vertical alignment, stripping stega first", () => {
    expect(
      toContentBlock({
        __typename: "ColumnsBlockRecord",
        id: "block-6",
        alignment: "\u200Bmiddle\u200B",
      })
    ).toMatchObject({ alignment: "middle" })

    expect(
      toContentBlock({
        __typename: "ColumnsBlockRecord",
        id: "block-6",
        alignment: "bottom",
      })
    ).toMatchObject({ alignment: "bottom" })
  })

  it("strips stega from split and gap before narrowing", () => {
    // A draft read rewrites every string; a raw comparison would miss the stega
    // and silently fall back to the default ratio.
    expect(
      toContentBlock({
        __typename: "ColumnsBlockRecord",
        id: "block-6",
        split: "\u200B40/60\u200B",
        gap: "\u200Bsmall\u200B",
      })
    ).toMatchObject({ split: "40/60", gap: "small" })
  })

  it("carries the section id, stripped of stega", () => {
    // The id lands in the DOM and is what an anchor points at, so a draft read's
    // invisible characters must not survive.
    expect(
      toContentBlock({
        __typename: "ColumnsBlockRecord",
        id: "block-6",
        sectionId: "\u200Bscholarships\u200B",
      })
    ).toMatchObject({ sectionId: "scholarships" })
  })

  it("has no section id when the field is absent or blank", () => {
    expect(
      toContentBlock({ __typename: "ColumnsBlockRecord", id: "block-6" })
    ).toMatchObject({ sectionId: null })

    expect(
      toContentBlock({
        __typename: "ColumnsBlockRecord",
        id: "block-6",
        sectionId: "   ",
      })
    ).toMatchObject({ sectionId: null })
  })

  it("falls back to the defaults for values the renderer does not know", () => {
    expect(
      toContentBlock({
        __typename: "ColumnsBlockRecord",
        id: "block-6",
        split: "33/67",
        gap: "huge",
        alignment: "sideways",
      })
    ).toMatchObject({ split: "50/50", gap: "medium", alignment: "top" })
  })
})

describe("toContentBlock — external media", () => {
  it("maps an image upload to an image source", () => {
    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: {
          secure_url: "https://res.cloudinary.com/demo/image/upload/wide.jpg",
          public_id: "samples/wide",
          resource_type: "image",
          width: 1600,
          height: 900,
        },
        alt: "A sample still",
      })
    ).toEqual({
      kind: "externalMedia",
      id: "media-1",
      desktop: {
        type: "image",
        src: "https://res.cloudinary.com/demo/image/upload/wide.jpg",
        poster: null,
        width: 1600,
        height: 900,
      },
      mobile: null,
      alt: "A sample still",
      autoplay: true,
      loop: true,
      priority: false,
    })
  })

  it("maps a video upload and derives its first-frame poster", () => {
    const block = toContentBlock({
      __typename: "ExternalMediaBlockRecord",
      id: "media-1",
      desktop: {
        secure_url:
          "https://res.cloudinary.com/demo/video/upload/v123/dogs/dog.mp4",
        public_id: "dogs/dog",
        resource_type: "video",
        width: 1280,
        height: 720,
      },
    })

    expect(block).toMatchObject({
      desktop: {
        type: "video",
        src: "https://res.cloudinary.com/demo/video/upload/v123/dogs/dog.mp4",
        poster:
          "https://res.cloudinary.com/demo/video/upload/so_0/v123/dogs/dog.jpg",
      },
    })
  })

  it("keeps a transformed video's transform path in the poster", () => {
    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: {
          secure_url:
            "https://res.cloudinary.com/demo/video/upload/w_1200,c_fill/v123/dogs/dog.mp4",
          public_id: "dogs/dog",
          resource_type: "video",
        },
      })
    ).toMatchObject({
      desktop: {
        poster:
          "https://res.cloudinary.com/demo/video/upload/so_0/w_1200,c_fill/v123/dogs/dog.jpg",
      },
    })
  })

  it("keeps a signed-delivery prefix first in the poster", () => {
    // Cloudinary signs everything after `s--<signature>--`, so the seek
    // transformation has to sit after the signature or the poster 401s.
    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: {
          secure_url:
            "https://res.cloudinary.com/demo/video/upload/s--T4sDw3Mj--/w_1200/v123/dogs/dog.mp4",
          public_id: "dogs/dog",
          resource_type: "video",
        },
      })
    ).toMatchObject({
      desktop: {
        poster:
          "https://res.cloudinary.com/demo/video/upload/s--T4sDw3Mj--/so_0/w_1200/v123/dogs/dog.jpg",
      },
    })
  })

  it("returns a null poster when the URL cannot describe the upload", () => {
    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: {
          secure_url: "https://cdn.example.test/videos/dog.mp4",
          public_id: "dogs/dog",
          resource_type: "video",
        },
      })
    ).toMatchObject({ desktop: { type: "video", poster: null } })
  })

  it("defaults priority to false and maps it when present", () => {
    const upload = {
      secure_url: "https://res.cloudinary.com/demo/image/upload/wide.jpg",
      public_id: "samples/wide",
      resource_type: "image",
    }

    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: upload,
      })
    ).toMatchObject({ priority: false })

    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: upload,
        priority: true,
      })
    ).toMatchObject({ priority: true })
  })

  it("treats an absent or unknown resource type as an image", () => {
    const upload = {
      secure_url: "https://res.cloudinary.com/demo/image/upload/wide.jpg",
      public_id: "samples/wide",
    }

    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: upload,
      })
    ).toMatchObject({ desktop: { type: "image", poster: null } })

    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: { ...upload, resource_type: "raw" },
      })
    ).toMatchObject({ desktop: { type: "image", poster: null } })
  })

  it("leaves the poster null when a video has no public id", () => {
    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: {
          secure_url: "https://res.cloudinary.com/demo/video/upload/dog.mp4",
          resource_type: "video",
        },
      })
    ).toMatchObject({ desktop: { type: "video", poster: null } })
  })

  it("carries a usable mobile source and drops an unusable one", () => {
    const mobile = {
      secure_url: "https://res.cloudinary.com/demo/image/upload/narrow.jpg",
      public_id: "samples/narrow",
      resource_type: "image",
      width: 800,
      height: 1000,
    }

    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: mobile,
        mobile,
      })
    ).toMatchObject({ mobile: { src: mobile.secure_url } })

    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: mobile,
        mobile: { public_id: "samples/narrow" },
      })
    ).toMatchObject({ mobile: null })
  })

  it("returns null when the required desktop source is absent", () => {
    expect(
      toContentBlock({
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        mobile: {
          secure_url: "https://res.cloudinary.com/demo/image/upload/narrow.jpg",
        },
      })
    ).toBeNull()
  })

  it("strips stega from the functional upload fields", () => {
    // A draft read rewrites every string; a raw comparison would miss the
    // resource type and render a video as a broken image.
    const block = toContentBlock({
      __typename: "ExternalMediaBlockRecord",
      id: "media-1",
      desktop: {
        secure_url:
          "https://res.cloudinary.com/demo/video/upload/dog.mp4\u200B",
        public_id: "dog\u200B",
        resource_type: "video\u200B",
      },
    })

    expect(block).toMatchObject({
      desktop: {
        type: "video",
        src: "https://res.cloudinary.com/demo/video/upload/dog.mp4",
        poster: "https://res.cloudinary.com/demo/video/upload/so_0/dog.jpg",
      },
    })
  })
})

describe("toHomepageHero", () => {
  /** A complete hero record, shaped the way the CDA returns it. */
  function heroFixture(): DatoHomepageHeroRecord {
    return {
      __typename: "HomepageHeroRecord",
      id: "hero-1",
      title: "Forged in <em>Pittsburgh.</em>",
      subline: "Sample supporting line.",
      media: {
        __typename: "ExternalMediaBlockRecord",
        id: "media-1",
        desktop: {
          secure_url: "https://res.cloudinary.com/demo/image/upload/hero.jpg",
          public_id: "hero",
          resource_type: "image",
          width: 1600,
          height: 900,
        },
        priority: false,
      },
      primaryAction: {
        __typename: "LinkButtonRecord",
        id: "action-1",
        label: "Join the team",
        href: "/contact",
        variant: "primary",
      },
      secondaryAction: {
        __typename: "LinkButtonRecord",
        id: "action-2",
        label: "See fixtures",
        href: "/mens-schedule",
        variant: "secondary",
      },
    }
  }

  it("maps the hero and forces its media above the fold", () => {
    expect(toHomepageHero(heroFixture())).toMatchObject({
      id: "hero-1",
      title: "Forged in <em>Pittsburgh.</em>",
      media: { kind: "externalMedia", priority: true },
      primaryAction: { kind: "linkButton", variant: "primary" },
      secondaryAction: { kind: "linkButton", variant: "secondary" },
      meta: [],
    })
  })

  it("keeps at most four non-blank meta items", () => {
    const meta = (id: string, text: string | null) => ({
      __typename: "MetaItemRecord" as const,
      id,
      text,
    })
    expect(
      toHomepageHero({
        ...heroFixture(),
        metaItems: [
          meta("m1", "Women's - D1"),
          meta("m2", "  "),
          meta("m3", "Men's - D1"),
          meta("m4", "Pittsburgh, PA"),
          meta("m5", "Extra"),
          meta("m6", "Beyond the cap"),
        ],
      })
    ).toMatchObject({
      meta: [
        { kind: "metaItem", id: "m1", text: "Women's - D1" },
        { kind: "metaItem", id: "m3", text: "Men's - D1" },
        { kind: "metaItem", id: "m4", text: "Pittsburgh, PA" },
        { kind: "metaItem", id: "m5", text: "Extra" },
      ],
    })
  })

  it("strips stega from the headline so the em markers survive a draft read", () => {
    expect(
      toHomepageHero({
        ...heroFixture(),
        title: "Forged in <em>Pitt\u200Bsburgh.</em>",
      })
    ).toMatchObject({ title: "Forged in <em>Pittsburgh.</em>" })
  })

  it("returns null when the page has no hero", () => {
    expect(toHomepageHero(null)).toBeNull()
  })

  it("returns null when the required media is absent", () => {
    expect(toHomepageHero({ ...heroFixture(), media: null })).toBeNull()
  })

  it("returns null when the required primary action is absent", () => {
    expect(toHomepageHero({ ...heroFixture(), primaryAction: null })).toBeNull()
  })
})

describe("toContentBlock — link card", () => {
  it("maps the heading, optional link, summary and links", () => {
    expect(
      toContentBlock({
        __typename: "LinkCardRecord",
        id: "card-1",
        title: "Men's Team",
        href: "/mens-team",
        summary: "Competitive rugby across the men's divisions.",
        links: [
          { __typename: "AnchorLinkRecord", id: "l1", label: "Schedule", href: "/mens-schedule", openInNewTab: false },
          { __typename: "AnchorLinkRecord", id: "l2", label: "Standings", href: "/mens-standings", openInNewTab: false },
        ],
      })
    ).toEqual({
      kind: "linkCard",
      id: "card-1",
      title: "Men's Team",
      href: "/mens-team",
      summary: "Competitive rugby across the men's divisions.",
      links: [
        { kind: "anchorLink", id: "l1", label: "Schedule", href: "/mens-schedule", openInNewTab: false },
        { kind: "anchorLink", id: "l2", label: "Standings", href: "/mens-standings", openInNewTab: false },
      ],
    })
  })

  it("returns null when the required heading is absent or blank", () => {
    expect(
      toContentBlock({ __typename: "LinkCardRecord", id: "card-1" })
    ).toBeNull()
    expect(
      toContentBlock({
        __typename: "LinkCardRecord",
        id: "card-1",
        title: "   ",
        links: [{ __typename: "AnchorLinkRecord", id: "l1", label: "Schedule", href: "/mens-schedule" }],
      })
    ).toBeNull()
  })

  it("has no link when the href is absent or blank", () => {
    expect(
      toContentBlock({
        __typename: "LinkCardRecord",
        id: "card-1",
        title: "Club History",
        href: "   ",
      })
    ).toMatchObject({ href: null })
  })

  it("strips stega from the href", () => {
    expect(
      toContentBlock({
        __typename: "LinkCardRecord",
        id: "card-1",
        title: "Men's Team",
        href: "/mens-team\u200B",
      })
    ).toMatchObject({ href: "/mens-team" })
  })

  it("drops malformed link entries and caps the list at four", () => {
    expect(
      toContentBlock({
        __typename: "LinkCardRecord",
        id: "card-1",
        title: "Men's Team",
        links: [
          { __typename: "AnchorLinkRecord", id: "a", label: "One", href: "/one" },
          { __typename: "AnchorLinkRecord", id: "b", label: "  ", href: "/blank" },
          { __typename: "AnchorLinkRecord", id: "c", label: "No href", href: null },
          { __typename: "AnchorLinkRecord", id: "d", label: "Two", href: "/two" },
          { __typename: "AnchorLinkRecord", id: "e", label: "Three", href: "/three" },
          { __typename: "AnchorLinkRecord", id: "f", label: "Four", href: "/four" },
          { __typename: "AnchorLinkRecord", id: "g", label: "Five", href: "/five" },
        ],
      })
    ).toMatchObject({
      links: [
        { kind: "anchorLink", id: "a", label: "One", href: "/one", openInNewTab: false },
        { kind: "anchorLink", id: "d", label: "Two", href: "/two", openInNewTab: false },
        { kind: "anchorLink", id: "e", label: "Three", href: "/three", openInNewTab: false },
        { kind: "anchorLink", id: "f", label: "Four", href: "/four", openInNewTab: false },
      ],
    })
  })

  it("has no links when the field is absent or empty", () => {
    expect(
      toContentBlock({
        __typename: "LinkCardRecord",
        id: "card-1",
        title: "Men's Team",
        links: [],
      })
    ).toMatchObject({ links: [] })
    expect(
      toContentBlock({
        __typename: "LinkCardRecord",
        id: "card-1",
        title: "Men's Team",
      })
    ).toMatchObject({ links: [] })
  })
})

describe("toContentBlock — cta block", () => {
  it("maps the heading, copy and shared link button", () => {
    expect(
      toContentBlock({
        __typename: "CtaBlockRecord",
        id: "cta-1",
        title: "Stay close to the Forge",
        text: "Join our newsletter for club updates.",
        action: {
          __typename: "LinkButtonRecord",
          id: "cta-1-action",
          label: "Subscribe",
          href: "/subscribe",
          variant: "primary",
        },
      })
    ).toEqual({
      kind: "ctaBlock",
      id: "cta-1",
      title: "Stay close to the Forge",
      text: "Join our newsletter for club updates.",
      action: {
        kind: "linkButton",
        id: "cta-1-action",
        label: "Subscribe",
        href: "/subscribe",
        variant: "primary",
        size: null,
        openInNewTab: false,
      },
    })
  })

  it("has no copy when the text is absent or blank", () => {
    const block = toContentBlock({
      __typename: "CtaBlockRecord",
      id: "cta-1",
      title: "Volunteer",
      text: "   ",
      action: {
        __typename: "LinkButtonRecord",
        id: "cta-1-action",
        label: "Get involved",
        href: "/contact",
      },
    })

    expect(block).toMatchObject({ text: null })
  })

  it("returns null when the heading, the action, or a usable button is missing", () => {
    const action = {
      __typename: "LinkButtonRecord" as const,
      id: "cta-1-action",
      label: "Subscribe",
      href: "/subscribe",
    }

    expect(
      toContentBlock({
        __typename: "CtaBlockRecord",
        id: "cta-1",
        title: "Stay close",
      })
    ).toBeNull()

    expect(
      toContentBlock({
        __typename: "CtaBlockRecord",
        id: "cta-1",
        action,
      })
    ).toBeNull()

    expect(
      toContentBlock({
        __typename: "CtaBlockRecord",
        id: "cta-1",
        title: "Stay close",
        action: { __typename: "LinkButtonRecord", id: "cta-1-action", label: "x" },
      })
    ).toBeNull()
  })
})

describe("toContentBlock — page section", () => {
  const document = { value: { schema: "dast" }, blocks: [] }

  it("maps the heading, theme and body", () => {
    const block = toContentBlock({
      __typename: "PageSectionRecord",
      id: "section-1",
      title: "Forward With Honor.",
      theme: "light",
      content: document,
    })

    if (block?.kind !== "pageSection") throw new Error("expected a page section")

    expect(block).toMatchObject({
      id: "section-1",
      title: "Forward With Honor.",
      theme: "light",
      background: null,
    })
    expect(block.content?.document).toBe(document)
  })

  it("defaults the theme to light for an unknown or absent value", () => {
    expect(
      toContentBlock({
        __typename: "PageSectionRecord",
        id: "section-1",
        content: document,
      })
    ).toMatchObject({ theme: "light" })

    expect(
      toContentBlock({
        __typename: "PageSectionRecord",
        id: "section-1",
        theme: "midnight",
        content: document,
      })
    ).toMatchObject({ theme: "light" })
  })

  it("narrows the dark theme, stripping stega first", () => {
    expect(
      toContentBlock({
        __typename: "PageSectionRecord",
        id: "section-1",
        theme: "\u200Bdark\u200B",
        content: document,
      })
    ).toMatchObject({ theme: "dark" })
  })

  it("carries a background override, stripped of stega", () => {
    expect(
      toContentBlock({
        __typename: "PageSectionRecord",
        id: "section-1",
        background: { hex: "#222222\u200B" },
        content: document,
      })
    ).toMatchObject({ background: "#222222" })
  })

  it("has no heading or body when they are empty", () => {
    const block = toContentBlock({
      __typename: "PageSectionRecord",
      id: "section-1",
      title: "   ",
    })

    expect(block).toMatchObject({ title: null, content: null })
  })

  it("maps embedded blocks such as a link card and a cta block", () => {
    const block = toContentBlock({
      __typename: "PageSectionRecord",
      id: "section-1",
      content: {
        value: { schema: "dast" },
        blocks: [
          {
            __typename: "LinkCardRecord",
            id: "card-1",
            title: "Men's Team",
            href: "/mens-team",
          },
        ],
      },
    })

    if (block?.kind !== "pageSection") throw new Error("expected a page section")

    expect(block.content?.blocks["card-1"]).toMatchObject({
      kind: "linkCard",
      title: "Men's Team",
    })
  })
})

describe("toContentBlock — unknown record", () => {
  it("returns null for a block type the adapter does not know", () => {
    // The registry and the adapter must both tolerate a type arriving before a
    // renderer exists — that is the whole point of the unknown-block rule.
    const unknown = {
      __typename: "SomeFutureBlockRecord",
      id: "block-9",
    } as unknown as DatoBlockRecord

    expect(toContentBlock(unknown)).toBeNull()
  })
})

describe("toMetaImageUrl", () => {
  it("reads the first image's URL", () => {
    expect(
      toMetaImageUrl([
        { url: "https://example.test/meta.jpg" },
        { url: "https://example.test/second.jpg" },
      ])
    ).toBe("https://example.test/meta.jpg")
  })

  it("returns null for an empty or malformed field", () => {
    expect(toMetaImageUrl(null)).toBeNull()
    expect(toMetaImageUrl(undefined)).toBeNull()
    expect(toMetaImageUrl([])).toBeNull()
    expect(toMetaImageUrl("not-an-array")).toBeNull()
    expect(toMetaImageUrl([{}])).toBeNull()
    expect(toMetaImageUrl([{ url: 42 }])).toBeNull()
  })
})
