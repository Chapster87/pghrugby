import type { Metadata, ResolvingMetadata } from "next"
import Link from "next/link"

import Heading from "@components/typography/heading"
import storefrontCatalog from "@/lib/checkout/storefront-catalog.json"
import { executeQuery } from "@/lib/datocms/executeQuery"
import { graphql } from "@/lib/datocms/graphql"

import contentStyles from "@/styles/content.module.css"
import s from "./styles.module.css"

/**
 * Generate metadata for the page.
 */
export async function generateMetadata(
  parent: ResolvingMetadata
): Promise<Metadata> {
  // Build canonical URL using current URL and slug
  const url = new URL((await parent).metadataBase || "https://pghrugby.com")
  url.pathname = `/sitemap`

  return {
    title: "Sitemap | Pittsburgh Forge Rugby Club",
    description:
      "Browse every page on the Pittsburgh Forge Rugby Club site — club pages, storefront flows, and the latest news.",
    alternates: {
      canonical: url.toString(),
    },
    openGraph: {
      url: url.toString(),
    },
  } satisfies Metadata
}

type SitemapLink = { href: string; label: string }

type SitemapSection = {
  id: string
  title: string
  links: SitemapLink[]
  /** Column count on large screens; long titles read better at 2. */
  columns?: 2 | 3
}

// Static, hand-written routes. `/matches/all` is the real matches index — the
// old `/matches` entry 404'd.
const staticRoutes: SitemapLink[] = [
  { href: "/", label: "Home" },
  { href: "/membership", label: "Membership" },
  { href: "/calendar", label: "Event Calendar" },
  { href: "/matches/all", label: "All Matches" },
  { href: "/mens-schedule", label: "Men's Schedule" },
  { href: "/womens-schedule", label: "Women's Schedule" },
  { href: "/mens-standings", label: "Men's Standings" },
  { href: "/womens-standings", label: "Women's Standings" },
  { href: "/contact", label: "Contact" },
  { href: "/links", label: "Links" },
  { href: "/cart", label: "Build Your Order" },
  { href: "/styleguide", label: "Style Guide" },
]

// Storefront flow pages — clean root URLs. Derived from the catalog so the
// list stays complete as flows are added (the /product/* internals are
// rewritten away; see next.config.js).
const storefrontRoutes: SitemapLink[] = storefrontCatalog.flows.map((flow) => ({
  href: `/${flow.slug}`,
  label: flow.title,
}))

const allArticlesSlugs = graphql(`
  query SitemapArticlesQuery {
    allArticles(
      filter: { _status: { eq: published } }
      orderBy: [_updatedAt_DESC]
      first: 100
    ) {
      slug
      title
    }
  }
`)

const allPagesSlugs = graphql(`
  query SitemapPagesQuery {
    allPages(
      filter: { _status: { eq: published } }
      orderBy: [_updatedAt_DESC]
      first: 100
    ) {
      slug
      title
    }
  }
`)

/**
 * Fetch all published articles from DatoCMS as sitemap links.
 * @returns One `/post/{slug}` link per published article.
 */
async function getAllBlogPosts(): Promise<SitemapLink[]> {
  const { allArticles } = await executeQuery(allArticlesSlugs, {
    includeDrafts: false,
  })
  return (allArticles ?? []).flatMap((article) =>
    article.slug
      ? [
          {
            href: `/post/${article.slug}`,
            label: article.title || article.slug,
          },
        ]
      : []
  )
}

/**
 * Fetch all published pages from DatoCMS as sitemap links.
 * @returns One `/{slug}` link per published page.
 */
async function getAllPages(): Promise<SitemapLink[]> {
  const { allPages } = await executeQuery(allPagesSlugs, {
    includeDrafts: false,
  })
  return (allPages ?? []).flatMap((page) =>
    page.slug ? [{ href: `/${page.slug}`, label: page.title || page.slug }] : []
  )
}

export default async function SiteMap() {
  const [blogPosts, allPages] = await Promise.all([
    getAllBlogPosts(),
    getAllPages(),
  ])

  const allSections: SitemapSection[] = [
    { id: "main-pages", title: "Main Pages", links: staticRoutes },
    { id: "storefront", title: "Storefront", links: storefrontRoutes },
    { id: "pages", title: "Pages", links: allPages, columns: 2 },
    { id: "blog-posts", title: "Blog Posts", links: blogPosts, columns: 2 },
  ]
  const sections = allSections.filter((section) => section.links.length > 0)

  return (
    <div className={contentStyles.main}>
      <div className={`${contentStyles.contentBlock} ${s.page}`}>
        <header className={s.header}>
          <Heading level="h1" className={s.title}>
            Sitemap
          </Heading>
          <p className={s.intro}>
            Every page on the Pittsburgh Forge Rugby Club site, grouped for
            quick navigation.
          </p>
        </header>

        <nav className={s.jumpNav} aria-label="Jump to a section">
          {sections.map((section) => (
            <a key={section.id} href={`#${section.id}`} className={s.jumpLink}>
              {section.title}
            </a>
          ))}
        </nav>

        <div className={s.sections}>
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className={s.section}
              aria-labelledby={`${section.id}-heading`}
            >
              <div className={s.sectionHeader}>
                <h2 id={`${section.id}-heading`} className={s.sectionTitle}>
                  {section.title}
                </h2>
                <span className={s.count}>{section.links.length}</span>
              </div>
              <ul
                className={
                  section.columns === 2
                    ? `${s.linkList} ${s.linkListTwo}`
                    : s.linkList
                }
              >
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={s.link}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
