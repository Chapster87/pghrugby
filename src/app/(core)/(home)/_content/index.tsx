import Image from "next/image"
import Link from "next/link"

import { urlBuilder } from "@/content/formatters/url"
import type { ForgeCmsMatch } from "@/lib/forgecms/competition.query"
import Crest from "@svg/Crest"

import { MatchTicker } from "./match-ticker"
import { NewsImage } from "./news-image"
import { demoUpcoming } from "./demo-fixtures"
import s from "./style.module.css"

/** The article fields the homepage sections read. */
export type HomepageArticle = {
  title: string | null
  slug: string | null
  featuredImage?: unknown
  wpexcerpt?: string | null
  creationDate?: string | null
  _updatedAt?: string | null
}

/**
 * Format a date string for display on the homepage.
 * @param value - An ISO date string, or null.
 * @returns A short human date, or an empty string.
 */
function formatDate(value?: string | null): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/**
 * Whether a team name refers to the Forge.
 * @param name - A team name from ForgeCMS.
 * @returns True when the name contains "forge".
 */
function isForge(name?: string | null): boolean {
  return !!name && name.toLowerCase().includes("forge")
}

/**
 * Read an image URL and dimensions from a DatoCMS featured-image field.
 * @param featured - The raw `featuredImage` value.
 * @returns The image URL and dimensions, or null when there is no usable image.
 */
function readFeaturedImage(featured: unknown): {
  url: string
  width: number
  height: number
} | null {
  if (typeof featured !== "object" || featured === null) return null
  const record = featured as {
    secure_url?: unknown
    url?: unknown
    width?: unknown
    height?: unknown
  }
  const url =
    typeof record.secure_url === "string"
      ? record.secure_url
      : typeof record.url === "string"
      ? record.url
      : null
  if (!url) return null
  return {
    url,
    width: typeof record.width === "number" ? record.width : 800,
    height: typeof record.height === "number" ? record.height : 500,
  }
}

/**
 * Select the most recent completed matches.
 * @param matches - All ForgeCMS matches.
 * @returns The last ten completed matches, newest first.
 */
function selectMatches(matches: ForgeCmsMatch[]): {
  recent: ForgeCmsMatch[]
} {
  const now = Date.now()
  const recent = matches
    .filter(
      (match) =>
        new Date(match.match_date_time).getTime() < now &&
        (match.home_team_score != null || match.away_team_score != null)
    )
    .sort(
      (a, b) =>
        new Date(b.match_date_time).getTime() -
        new Date(a.match_date_time).getTime()
    )
    .slice(0, 10)
  return { recent }
}

/**
 * Group matches by their calendar day for the results board.
 * @param matches - Matches already sorted newest first.
 * @returns One group per day, in the order the matches arrived.
 */
function groupByDate(
  matches: ForgeCmsMatch[]
): { label: string; matches: ForgeCmsMatch[] }[] {
  const groups = new Map<string, ForgeCmsMatch[]>()

  for (const match of matches) {
    const label = new Date(match.match_date_time).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    })
    const list = groups.get(label) ?? []
    list.push(match)
    groups.set(label, list)
  }

  return Array.from(groups, ([label, groupMatches]) => ({
    label,
    matches: groupMatches,
  }))
}

/**
 * The static homepage content below the CMS-rendered sections: the matchday
 * ticker, recent results, latest news, and the join band. The homepage stack is owned by the site owner and is removed separately.
 * @param props.articles - The latest DatoCMS articles.
 * @param props.matches - All ForgeCMS matches.
 * @returns The full static content stack.
 */
export function NewHomeContent({
  articles,
  matches,
}: {
  articles: HomepageArticle[]
  matches: ForgeCmsMatch[]
}) {
  const { recent } = selectMatches(matches)

  const news = articles.slice(0, 4).map((item) => ({
    title: item.title ?? "",
    slug: item.slug,
    date: item.creationDate ?? item._updatedAt,
    excerpt: item.wpexcerpt ?? "",
    image: readFeaturedImage(item.featuredImage),
  }))

  const resultGroups = groupByDate(recent).slice(0, 3)

  return (
    <>
      <MatchTicker matches={demoUpcoming} />

      <section className={`${s.section} ${s.results}`}>
        <div className={s.sectionInner}>
          <div className={s.sectionHead}>
            <h2 className={s.sectionTitle}>Recent results</h2>
          </div>
          {resultGroups.length > 0 ? (
            <div className={s.resultGroups}>
              {resultGroups.map((group) => (
                <div key={group.label} className={s.resultGroup}>
                  <h3 className={s.resultGroupDate}>{group.label}</h3>
                  <ul className={s.resultList}>
                    {group.matches.map((match) => {
                      const forgeHome = isForge(match.home_team?.team_name)
                      const forgeScore = forgeHome
                        ? match.home_team_score
                        : match.away_team_score
                      const opponentScore = forgeHome
                        ? match.away_team_score
                        : match.home_team_score
                      const result =
                        (forgeScore ?? 0) > (opponentScore ?? 0)
                          ? "W"
                          : (forgeScore ?? 0) < (opponentScore ?? 0)
                          ? "L"
                          : "D"
                      const opponent = forgeHome
                        ? match.away_team?.team_name
                        : match.home_team?.team_name
                      return (
                        <li key={match.id} className={s.resultRow}>
                          <span className={s.resultSide}>
                            {match.league?.short_name}{" "}
                            {match.division?.short_name}
                          </span>
                          <span className={s.resultOpponent}>
                            {forgeHome ? "vs" : "at"} {opponent ?? "TBD"}
                          </span>
                          <span className={s.resultScore}>
                            {forgeScore ?? 0}–{opponentScore ?? 0}
                          </span>
                          <span
                            className={`${s.resultBadge} ${
                              result === "W"
                                ? s.resultW
                                : result === "L"
                                ? s.resultL
                                : s.resultD
                            }`}
                          >
                            {result}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className={s.empty}>
              Results will appear here once the season is underway.
            </p>
          )}
        </div>
      </section>

      <section className={`${s.section} ${s.news}`}>
        <div className={s.sectionInner}>
          <div className={s.sectionHead}>
            <h2 className={s.sectionTitle}>Latest news</h2>
          </div>
          {news.length > 0 ? (
            <div className={s.newsGrid}>
              {news.map((item) => (
                <article key={item.slug} className={s.newsCard}>
                  <Link
                    href={urlBuilder("post", item.slug ?? undefined)}
                    className={s.newsImageLink}
                    tabIndex={-1}
                    aria-hidden
                  >
                    {item.image ? (
                      <NewsImage
                        src={item.image.url}
                        alt=""
                        width={item.image.width}
                        height={item.image.height}
                      />
                    ) : (
                      <div className={s.newsImageFallback}>
                        <Crest className={s.newsFallbackCrest} />
                      </div>
                    )}
                  </Link>
                  <div className={s.newsBody}>
                    <span className={s.newsDate}>{formatDate(item.date)}</span>
                    <h3 className={s.newsTitle}>
                      <Link href={urlBuilder("post", item.slug ?? undefined)}>
                        {item.title}
                      </Link>
                    </h3>
                    {item.excerpt ? (
                      <p className={s.newsExcerpt}>{item.excerpt}</p>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className={s.empty}>News and match reports will appear here.</p>
          )}
        </div>
      </section>

      <section className={s.joinBand}>
        <div className={s.joinInner}>
          <Image
            src="https://res.cloudinary.com/dvwhsjqsl/image/upload/v1795576607/Forge-Logo-black_essw3b.png"
            alt="Pittsburgh Forge Rugby Club"
            width={180}
            height={180}
            unoptimized
            className={s.joinLogo}
          />
          <div className={s.joinText}>
            <h2 className={s.joinTitle}>Pull on the jersey.</h2>
            <p className={s.joinCopy}>
              Join a club with a legacy in Pittsburgh and a place for every
              player.
            </p>
          </div>
          <Link href="/contact" className={s.joinButton}>
            Contact Us
          </Link>
        </div>
      </section>
    </>
  )
}
