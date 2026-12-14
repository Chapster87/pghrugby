import { graphql } from "@/lib/datocms/graphql"

/**
 * The file fields a block's asset carries.
 *
 * Declared on `FileFieldInterface`, not on `FileField`. The CDA rejects the
 * narrower condition as soon as the read carries `excludeInvalid` — which
 * `executeQuery` sets by default — with "Fragment FileFieldFragment on FileField
 * can't be spread inside ImageFileField", naming a type the published schema does
 * not contain. A `FileFieldFragment on FileField` document therefore passes
 * `gql.tada` and then fails at runtime on **every** route that reads a page body
 * (`page`, `article`, `membership`, the homepage), not just the PDP. The interface
 * is the supertype the CDA's own asset types satisfy, so it validates under both
 * settings and selects the same fields.
 */
export const fileFieldFragment = graphql(`
  fragment FileFieldFragment on FileFieldInterface {
    id
    url
    alt
    width
    height
    title
  }
`)

/**
 * The blocks that can appear anywhere a body appears — including inside a
 * column.
 *
 * Split out from `BlocksFragment` so the columns block can select its own
 * children without the document referring to itself. A fragment that spreads
 * itself is an invalid GraphQL document, even when the schema is what stops the
 * recursion; one level of indirection is what lets the columns block nest.
 *
 * The set is closed: `columns_block` is deliberately absent, because the CMS
 * does not allow it inside a column.
 */
export const leafBlocksFragment = graphql(
  `
    fragment LeafBlocksFragment on RecordInterface {
      id
      __typename
      ... on ExternalImageBlockRecord {
        id
        __typename
        url
        cloudinary
        caption
        alignment
        width
        linkUrl
        openInNewTab
        alt
      }
      ... on ImageBlockRecord {
        id
        __typename
        asset {
          ...FileFieldFragment
        }
        caption
        alignment
        width
        linkUrl
        openInNewTab
        alt
      }
      ... on ImageGalleryBlockRecord {
        id
        __typename
        assets {
          ...FileFieldFragment
        }
      }
      ... on VideoBlockRecord {
        id
        __typename
        asset {
          ...FileFieldFragment
        }
      }
      ... on LinkButtonRecord {
        id
        __typename
        label
        href
        variant
        size
        openInNewTab
      }
      ... on ExternalMediaBlockRecord {
        id
        __typename
        desktop
        mobile
        alt
        autoplay
        loop
        priority
      }
    }
  `,
  [fileFieldFragment]
)

/**
 * The blocks that can appear inside a `link_card` and a `homepage_hero`.
 *
 * Split out so the parent fragments can select their nested modular content
 * without repeating the selection or recursing.
 */
export const anchorLinkFragment = graphql(`
  fragment AnchorLinkFragment on AnchorLinkRecord {
    id
    __typename
    label
    href
    openInNewTab
  }
`)

export const metaItemFragment = graphql(`
  fragment MetaItemFragment on MetaItemRecord {
    id
    __typename
    text
  }
`)

/**
 * The homepage hero, as a linked `homepage_hero` record.
 *
 * Single Block fields arrive as whole block objects, so `media` and both
 * actions need no union narrowing. `metaItems` is an ordered list of
 * `meta_item` blocks.
 */
export const homepageHeroFragment = graphql(
  `
    fragment HomepageHeroFragment on HomepageHeroRecord {
      id
      __typename
      title
      subline
      metaItems {
        ...MetaItemFragment
      }
      media {
        id
        __typename
        desktop
        mobile
        alt
        autoplay
        loop
        priority
      }
      primaryAction {
        id
        __typename
        label
        href
        variant
        size
        openInNewTab
      }
      secondaryAction {
        id
        __typename
        label
        href
        variant
        size
        openInNewTab
      }
    }
  `,
  [metaItemFragment]
)

/**
 * Every block a body can carry.
 *
 * The columns block selects both columns as Structured Text, each with its own
 * list of leaf blocks — the renderer resolves those per column, so the document
 * and the canonical map stay one level deep.
 */
export const blocksFragment = graphql(
  `
    fragment BlocksFragment on RecordInterface {
      ...LeafBlocksFragment
      ... on ColumnsBlockRecord {
        id
        __typename
        sectionId
        split
        gap
        alignment
        columnOne {
          value
          blocks {
            ...LeafBlocksFragment
          }
        }
        columnTwo {
          value
          blocks {
            ...LeafBlocksFragment
          }
        }
      }
    }
  `,
  [leafBlocksFragment]
)

/**
 * One `page_section` block, as it lives in the homepage's `sections` field.
 *
 * The section body is Structured Text: it reuses `BlocksFragment` for every
 * embed a body already accepts (including a columns block), and adds the two
 * section-only embeds — a link card and a cta block. A cta block's action is a
 * `single_block` link button, so its fields are selected inline. `reference` is
 * deferred and deliberately absent.
 */
export const pageSectionFragment = graphql(
  `
    fragment PageSectionFragment on PageSectionRecord {
      id
      __typename
      title
      theme
      background {
        hex
      }
      content {
        value
        blocks {
          ...BlocksFragment
          ... on LinkCardRecord {
            id
            __typename
            title
            href
            summary
            links {
              ...AnchorLinkFragment
            }
          }
          ... on CtaBlockRecord {
            id
            __typename
            title
            text
            action {
              id
              __typename
              label
              href
              variant
              size
              openInNewTab
            }
          }
        }
      }
    }
  `,
  [blocksFragment, anchorLinkFragment]
)
