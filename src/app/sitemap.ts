import type { MetadataRoute } from "next"

import storefrontCatalog from "@/lib/checkout/storefront-catalog.json"
import { executeQuery } from "@/lib/datocms/executeQuery"
import { graphql } from "@/lib/datocms/graphql"
import { getBaseURL } from "@/lib/util/env"

/**
 * `/sitemap.xml` — the machine-readable sitemap crawlers read.
 *
 * Generated at build time from the same sources the pages render from, then
 * refreshed on the `(core)` ISR window so new content appears without a deploy:
 *
 * - **Static routes** — the hand-written pages under `src/app/(core)` that have
 *   crawl value. Transactional (`/cart`, `/checkout`), dev-only (`/workbench`)
 *   and reference (`/styleguide`) routes are deliberately omitted.
 * - **DatoCMS** — published `page` records at `/{slug}`, `article` records at
 *   `/post/{slug}`, and `productDetailPage` records at their clean URL.
 * - **ForgeCMS** — the competition routes (`/matches/all`, `/schedule`,
 *   `/standings`, and the per-league schedule/standings pages). ForgeCMS exposes
 *   no standalone page model, so it contributes no dynamic URLs of its own; its
 *   content is served through those static routes.
 *
 * @TODO: When pages eventually move from DatoCMS to ForgeCMS, add a ForgeCMS
 * page query here (alongside the DatoCMS reads below) so those URLs are listed.
 * ForgeCMS has no page model today, which is why only its competition routes are
 * covered — this sitemap will silently miss any ForgeCMS-hosted page until then.
 *
 * The HTML sitemap at `/sitemap` is a separate, human-facing page.
 */

// Matches the `(core)` group's ISR window (`(core)/layout.tsx`) so the sitemap
// is no staler than the pages it lists.
export const revalidate = 3600

// DatoCMS caps `first` at 100. The project currently holds well under that
// (18 pages, 66 articles, 9 PDPs); a collection that outgrows it needs a
// skip/first loop rather than a larger `first`.
const sitemapPagesQuery = graphql(`
  query SitemapXmlPagesQuery {
    allPages(filter: { _status: { eq: published } }, first: 100) {
      slug
      _updatedAt
    }
  }
`)

const sitemapArticlesQuery = graphql(`
  query SitemapXmlArticlesQuery {
    allArticles(filter: { _status: { eq: published } }, first: 100) {
      slug
      _updatedAt
    }
  }
`)

const sitemapProductPagesQuery = graphql(`
  query SitemapXmlProductPagesQuery {
    allProductDetailPages(filter: { _status: { eq: published } }, first: 100) {
      slug
      _updatedAt
    }
  }
`)

/**
 * DatoCMS page slugs whose URL is not the canonical one, so they must not be
 * listed:
 *
 * - `home` — `/home` 308-redirects to `/`.
 * - `style-guide` — `/style-guide` 308-redirects to `/styleguide`.
 *
 * `contact` is intentionally absent: it is a real published page, and its
 * `/contact` URL is deduplicated against the static route below.
 */
const EXCLUDED_PAGE_SLUGS = new Set(["home", "style-guide"])

type StaticRoute = {
  path: string
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>
  priority: number
}

/** Static, indexable routes with their crawl hints. */
const staticRoutes: StaticRoute[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/membership", changeFrequency: "monthly", priority: 0.8 },
  { path: "/calendar", changeFrequency: "weekly", priority: 0.7 },
  { path: "/matches/all", changeFrequency: "weekly", priority: 0.7 },
  { path: "/schedule", changeFrequency: "weekly", priority: 0.7 },
  { path: "/standings", changeFrequency: "weekly", priority: 0.7 },
  { path: "/mens-schedule", changeFrequency: "weekly", priority: 0.6 },
  { path: "/womens-schedule", changeFrequency: "weekly", priority: 0.6 },
  { path: "/mens-standings", changeFrequency: "weekly", priority: 0.6 },
  { path: "/womens-standings", changeFrequency: "weekly", priority: 0.6 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.6 },
  { path: "/merchandise", changeFrequency: "monthly", priority: 0.6 },
  { path: "/links", changeFrequency: "monthly", priority: 0.5 },
  { path: "/sitemap", changeFrequency: "monthly", priority: 0.3 },
]

/**
 * Narrows a DatoCMS record to one with a non-null slug, so a record without a
 * slug is skipped rather than producing a `/{null}` URL.
 *
 * @param item - A record whose `slug` may be null.
 * @returns Whether the record has a usable slug.
 */
function hasSlug<T extends { slug: string | null }>(
  item: T
): item is T & { slug: string } {
  return item.slug !== null
}

/**
 * Reads one sitemap collection, degrading to an empty list on failure.
 *
 * A sitemap is a derived artifact: a transient CMS fault should not fail the
 * whole build or drop the static routes with it. The failure is logged so a
 * silently thin sitemap is still visible in the build output.
 *
 * @param label - The collection name, for the warning.
 * @param run - The read to attempt.
 * @returns The collection, or an empty array when the read failed.
 */
async function safeRead<T>(
  label: string,
  run: () => Promise<T[]>
): Promise<T[]> {
  try {
    return await run()
  } catch (error) {
    console.warn(
      `[sitemap] ${label} unavailable; omitting from sitemap.xml. ` +
        (error instanceof Error ? error.message : String(error))
    )
    return []
  }
}

/**
 * Builds `/sitemap.xml` from static routes plus DatoCMS and ForgeCMS-backed
 * pages.
 *
 * @returns The sitemap entries, deduplicated by absolute URL.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseURL()

  const [pages, articles, productPages] = await Promise.all([
    safeRead("DatoCMS pages", async () => {
      const { allPages } = await executeQuery(sitemapPagesQuery, {
        includeDrafts: false,
      })
      return allPages ?? []
    }),
    safeRead("DatoCMS articles", async () => {
      const { allArticles } = await executeQuery(sitemapArticlesQuery, {
        includeDrafts: false,
      })
      return allArticles ?? []
    }),
    safeRead("DatoCMS product pages", async () => {
      const { allProductDetailPages } = await executeQuery(
        sitemapProductPagesQuery,
        { includeDrafts: false }
      )
      return allProductDetailPages ?? []
    }),
  ])

  // Only PDPs with a clean-URL flow are publicly addressable at `/{slug}`; a
  // PDP without one has no canonical public URL to list.
  const flowSlugs = new Set(storefrontCatalog.flows.map((flow) => flow.slug))

  const entries: MetadataRoute.Sitemap = [
    ...staticRoutes.map((route) => ({
      url: new URL(route.path, baseUrl).toString(),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...pages
      .filter(hasSlug)
      .filter((page) => !EXCLUDED_PAGE_SLUGS.has(page.slug))
      .map((page) => ({
        url: new URL(`/${page.slug}`, baseUrl).toString(),
        lastModified: page._updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
    ...articles.map((article) => ({
      url: new URL(`/post/${article.slug}`, baseUrl).toString(),
      lastModified: article._updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...productPages
      .filter(hasSlug)
      .filter((page) => flowSlugs.has(page.slug))
      .map((page) => ({
        url: new URL(`/${page.slug}`, baseUrl).toString(),
        lastModified: page._updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.8,
      })),
  ]

  // Deduplicate by URL — a DatoCMS page can share a path with a static route
  // (e.g. `contact`). First occurrence wins, so the static entry is kept.
  const seen = new Set<string>()
  return entries.filter((entry) => {
    if (seen.has(entry.url)) return false
    seen.add(entry.url)
    return true
  })
}
