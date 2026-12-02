import type { Metadata, ResolvingMetadata } from "next"
import { notFound } from "next/navigation"

import ShareBar from "@/components/share-bar"
import Heading from "@/components/typography/heading"
import { toMetaImageUrl, toRichText } from "@/content/datocms/adapter"
import { formatDate, toIsoDate } from "@/content/formatters/date"
import { toPlainText } from "@/content/formatters/plain-text"
import { blogPostingStructuredData } from "@/content/formatters/structured-data"
import RenderContent from "@/content/render-content"
import SidebarLayout from "@/layouts/sidebar"
import { isDatocmsPreviewEnabled } from "@/lib/cms-preview"
import { executeQuery } from "@/lib/datocms/executeQuery"
import { postSlugs, postQuery } from "./posts.query"

import contentStyles from "@/styles/content.module.css"
import s from "./styles.module.css"

type PostProps = {
  params: Promise<{ slug: string }>
}

/**
 * Generate the static params for the page.
 * Always use published content here.
 */
export async function generateStaticParams() {
  const { allArticles: data } = await executeQuery(postSlugs, {
    includeDrafts: false,
  })

  return data
}

/**
 * Generate metadata for the page.
 */
export async function generateMetadata(
  props: PostProps,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const isPreviewEnabled = isDatocmsPreviewEnabled()
  const { slug } = await props.params

  const { article } = await executeQuery(postQuery, {
    variables: { slug },
    excludeInvalid: false,
    includeDrafts: isPreviewEnabled,
  })

  if (!article) {
    return {}
  }

  // Build canonical URL using current URL and slug
  const url = new URL((await parent).metadataBase || "https://pghrugby.com")
  url.pathname = `/post/${slug}`

  const imageUrl = toMetaImageUrl(article.metaImage)
  const description = article.metaDescription || toPlainText(article.wpexcerpt)

  const structuredData = blogPostingStructuredData({
    title: article.title,
    metaTitle: article.metaTitle,
    metaDescription: article.metaDescription,
    excerpt: article.wpexcerpt,
    imageUrl,
    canonicalUrl: article.canonicalUrl,
    publishedAt: article.creationDate,
    updatedAt: article._updatedAt,
    authorName: article.author?.name,
    path: `/post/${slug}`,
  })

  return {
    title:
      article.metaTitle ||
      `${article.title || ""} | Pittsburgh Forge Rugby Club`,
    description: article.metaDescription || undefined,
    alternates: {
      canonical: article.canonicalUrl || url.toString(),
    },
    openGraph: {
      title: article.metaTitle || article.title || undefined,
      description: description || undefined,
      url: article.canonicalUrl || url.toString(),
      images: imageUrl ? [{ url: imageUrl }] : undefined,
      type: "article",
      publishedTime: toIsoDate(article.creationDate) || undefined,
      modifiedTime: toIsoDate(article._updatedAt) || undefined,
      authors: article.author?.name ? [article.author.name] : [],
    },
    twitter: {
      title: article.metaTitle || article.title || undefined,
      description: description || undefined,
      images: imageUrl ? [{ url: imageUrl }] : undefined,
    },
    other: {
      "application/ld+json": JSON.stringify(structuredData),
    },
  } satisfies Metadata
}

export default async function PostPage({ params }: PostProps) {
  const { slug } = await params
  const isPreviewEnabled = isDatocmsPreviewEnabled()

  const { article } = await executeQuery(postQuery, {
    variables: { slug },
    excludeInvalid: false,
    includeDrafts: isPreviewEnabled,
  })

  if (!article) {
    notFound()
  }

  const shareUrl = article.canonicalUrl || `https://pghrugby.com/post/${slug}`
  const shareTitle = article.metaTitle
    ? article.metaTitle
    : `${article.title ?? ""} | Pittsburgh Forge Rugby Club`

  const tags = Array.isArray(article.tags) ? (article.tags as string[]) : []

  return (
    <SidebarLayout className={contentStyles.mainWithSidebarNarrow}>
      <article className={`${contentStyles.contentBlock} ${s.pageContent}`}>
        <div className={s.body}>
          <div className="prose">
            <header className={s.header}>
              <Heading level="h1" className={s.title}>
                {article.title}
              </Heading>

              <div className={s.byline}>
                {article.author?.name && (
                  <span className={s.author}>By {article.author.name}</span>
                )}
                <span className={s.dateline}>
                  {article._updatedAt ? (
                    <time dateTime={toIsoDate(article._updatedAt)}>
                      Updated {formatDate(article._updatedAt)}
                    </time>
                  ) : article.creationDate ? (
                    <time dateTime={toIsoDate(article.creationDate)}>
                      Published {formatDate(article.creationDate)}
                    </time>
                  ) : null}
                </span>
              </div>
            </header>

            <RenderContent content={toRichText(article.content)} />
          </div>

          {tags.length > 0 && (
            <ul className={s.tags} aria-label="Tags">
              {tags.map((tag) => (
                <li key={tag} className={s.tag}>
                  {tag}
                </li>
              ))}
            </ul>
          )}

          <ShareBar url={shareUrl} title={shareTitle} />
        </div>
      </article>
    </SidebarLayout>
  )
}
