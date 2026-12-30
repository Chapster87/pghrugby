import type { Metadata, ResolvingMetadata } from "next"
import contentStyles from "@/styles/content.module.css"
import { ForgeCmsMatch, getAllMatches } from "@/lib/forgecms/competition.query"
import MatchArchive, { type ArchiveMatch } from "./_components/match-archive"
import s from "./styles.module.css"

const FORGE_PREFIX = "Pittsburgh Forge"

/** Format a ForgeCMS match into the archive's display shape. */
function toArchiveMatch(match: ForgeCmsMatch): ArchiveMatch {
  const homeScore =
    typeof match.home_team_score === "number" ? match.home_team_score : null
  const awayScore =
    typeof match.away_team_score === "number" ? match.away_team_score : null

  const homeName = match.home_team?.team_name || "TBD"
  const awayName = match.away_team?.team_name || "TBD"
  const homeIsForge = homeName.startsWith(FORGE_PREFIX)
  const awayIsForge = awayName.startsWith(FORGE_PREFIX)
  const forgeSide: ArchiveMatch["forgeSide"] = homeIsForge
    ? "home"
    : awayIsForge
    ? "away"
    : null

  // Result is from the Forge side's point of view so every row in the archive
  // reads the same way regardless of whether the club was home or away.
  let result: ArchiveMatch["result"] = null
  if (forgeSide && homeScore !== null && awayScore !== null) {
    const forgeScore = forgeSide === "home" ? homeScore : awayScore
    const oppositionScore = forgeSide === "home" ? awayScore : homeScore
    result =
      forgeScore > oppositionScore
        ? "W"
        : forgeScore < oppositionScore
        ? "L"
        : "D"
  }

  const league = match.league?.short_name || match.league?.name || "Other"
  const division = match.division?.short_name || ""

  return {
    id: match.id,
    dateISO: match.match_date_time,
    eventName: match.event_name,
    season:
      match.season?.display_name ||
      (match.season
        ? `${match.season.season} ${match.season.year}`
        : "Unknown season"),
    seasonYear: match.season?.year ?? 0,
    league,
    competition: division ? `${league} ${division}` : league,
    isFriendly: match.match_type === "friendly",
    isPlayoff: match.is_playoff === true,
    playoffRound: match.playoff_round ?? null,
    homeTeam: homeName,
    awayTeam: awayName,
    homeLogo: match.home_team?.team_logo?.url ?? "",
    awayLogo: match.away_team?.team_logo?.url ?? "",
    homeScore,
    awayScore,
    forgeSide,
    result,
  }
}

/**
 * Generate metadata for the page.
 */
export async function generateMetadata(
  props: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata
): Promise<Metadata> {
  // Build canonical URL using current URL and slug
  const url = new URL((await parent).metadataBase || "https://pghrugby.com")
  url.pathname = `/matches/all`

  return {
    title: "All Club Matches | Pittsburgh Forge Rugby Club",
    description:
      "Match archive of every Pittsburgh Forge Rugby Club fixture, grouped by season and filterable by side and competition.",
    alternates: {
      canonical: url.toString(),
    },
    openGraph: {
      url: url.toString(),
    },
  } satisfies Metadata
}

export default async function AllMatchesPage() {
  const matches = await getAllMatches()
  const archiveMatches = matches.map(toArchiveMatch)

  return (
    <div className={contentStyles.main}>
      <div className={`${contentStyles.contentBlock} ${s.page}`}>
        <MatchArchive matches={archiveMatches} />
      </div>
    </div>
  )
}
