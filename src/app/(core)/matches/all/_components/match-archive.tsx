"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import clsx from "clsx"

import s from "./match-archive.module.css"

export interface ArchiveMatch {
  id: string
  dateISO: string
  eventName: string
  season: string
  seasonYear: number
  league: string
  competition: string
  isFriendly: boolean
  isPlayoff: boolean
  playoffRound: string | null
  homeTeam: string
  awayTeam: string
  homeLogo: string
  awayLogo: string
  homeScore: number | null
  awayScore: number | null
  forgeSide: "home" | "away" | null
  result: "W" | "L" | "D" | null
}

/** Display labels for ForgeCMS `playoff_round` select values. */
const PLAYOFF_ROUND_LABELS: Record<string, string> = {
  midwest_play_in: "Midwest Play-In",
  midwest_quarterfinal: "Midwest Quarterfinal",
  midwest_semifinal: "Midwest Semifinal",
  midwest_championship: "Midwest Championship",
  national_semifinal: "National Semifinal",
  national_championship: "National Championship",
}

function playoffRoundLabel(round: string | null): string {
  if (!round) return "Playoff"
  return PLAYOFF_ROUND_LABELS[round] ?? round
}

/** Kickoff dates are stored in UTC; read them in the club's time zone. */
const CLUB_TIME_ZONE = "America/New_York"

function formatMonthDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: CLUB_TIME_ZONE,
  })
}

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: CLUB_TIME_ZONE,
  })
}

type Tally = { played: number; w: number; l: number; d: number; unplayed: number }

function tally(list: ArchiveMatch[]): Tally {
  const t: Tally = { played: 0, w: 0, l: 0, d: 0, unplayed: 0 }
  for (const match of list) {
    if (match.result === "W") t.w += 1
    else if (match.result === "L") t.l += 1
    else if (match.result === "D") t.d += 1
    else t.unplayed += 1
  }
  t.played = t.w + t.l + t.d
  return t
}

const RESULT_CLASS: Record<"W" | "L" | "D", string> = {
  W: s.resultWin,
  L: s.resultLoss,
  D: s.resultDraw,
}

const RESULT_LABEL: Record<"W" | "L" | "D", string> = {
  W: "Win",
  L: "Loss",
  D: "Draw",
}

type SideFilter = "all" | "men" | "women"

const SIDES: { value: SideFilter; label: string }[] = [
  { value: "all", label: "All sides" },
  { value: "men", label: "Men's" },
  { value: "women", label: "Women's" },
]

function matchesSide(match: ArchiveMatch, side: SideFilter): boolean {
  if (side === "men") return match.league.startsWith("Men")
  if (side === "women") return match.league.startsWith("Women")
  return true
}

export default function MatchArchive({
  matches,
}: {
  matches: ArchiveMatch[]
}) {
  const [side, setSide] = useState<SideFilter>("all")
  const [season, setSeason] = useState("all")
  const [competition, setCompetition] = useState("all")
  const [query, setQuery] = useState("")

  // Newest first, both across the archive and inside each season.
  const sorted = useMemo(
    () =>
      [...matches].sort(
        (a, b) => new Date(b.dateISO).getTime() - new Date(a.dateISO).getTime()
      ),
    [matches]
  )

  const seasons = useMemo(() => {
    const seen = new Set<string>()
    const list: string[] = []
    for (const match of sorted) {
      if (!seen.has(match.season)) {
        seen.add(match.season)
        list.push(match.season)
      }
    }
    return list
  }, [sorted])

  const competitionsForSide = useMemo(() => {
    const set = new Set<string>()
    for (const match of matches) {
      if (matchesSide(match, side)) set.add(match.competition)
    }
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [matches, side])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sorted.filter((match) => {
      if (!matchesSide(match, side)) return false
      if (season !== "all" && match.season !== season) return false
      if (competition !== "all" && match.competition !== competition)
        return false
      if (q) {
        const haystack =
          `${match.homeTeam} ${match.awayTeam} ${match.eventName} ${match.competition}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [sorted, side, season, competition, query])

  const groups = useMemo(() => {
    const map = new Map<string, ArchiveMatch[]>()
    for (const match of filtered) {
      const list = map.get(match.season)
      if (list) list.push(match)
      else map.set(match.season, [match])
    }
    return [...map.entries()].map(([name, list]) => ({
      name,
      list,
      record: tally(list),
    }))
  }, [filtered])

  const allRecord = useMemo(() => tally(matches), [matches])
  const filteredRecord = useMemo(() => tally(filtered), [filtered])

  const yearList = useMemo(
    () => matches.map((match) => match.seasonYear).filter((year) => year > 0),
    [matches]
  )
  const firstYear = yearList.length ? Math.min(...yearList) : ""
  const lastYear = yearList.length ? Math.max(...yearList) : ""
  const years =
    firstYear && lastYear
      ? firstYear === lastYear
        ? String(firstYear)
        : `${firstYear}–${lastYear}`
      : ""

  const hasFilters =
    side !== "all" ||
    season !== "all" ||
    competition !== "all" ||
    query.trim() !== ""

  const changeSide = (next: SideFilter) => {
    setSide(next)
    if (competition !== "all") {
      const stillAvailable = matches.some(
        (match) =>
          matchesSide(match, next) && match.competition === competition
      )
      if (!stillAvailable) setCompetition("all")
    }
  }

  const resetFilters = () => {
    setSide("all")
    setSeason("all")
    setCompetition("all")
    setQuery("")
  }

  return (
    <section className={s.archive} aria-labelledby="match-archive-title">
      <header className={s.masthead}>
        <div className={s.mastheadCopy}>
          <h1 id="match-archive-title" className={s.title}>
            Match Archive
          </h1>
          <p className={s.subline}>
            Every Pittsburgh Forge fixture, season by season, from the first
            kickoff in {firstYear} to the final whistle of {lastYear}.
          </p>
        </div>
        <dl className={s.record}>
          <div className={s.recordItem}>
            <dt className={s.recordLabel}>All-time record</dt>
            <dd
              className={s.recordValue}
              aria-label={`${allRecord.w} wins, ${allRecord.l} losses, ${allRecord.d} draws`}
            >
              <span className={s.recordWins}>{allRecord.w}</span>
              <span className={s.recordDivider}>–</span>
              {allRecord.l}
              <span className={s.recordDivider}>–</span>
              {allRecord.d}
            </dd>
            <dd className={s.recordHint} aria-hidden="true">
              Wins – Losses – Draws
            </dd>
          </div>
          <div className={s.recordItem}>
            <dt className={s.recordLabel}>Matches</dt>
            <dd className={s.recordValue}>{matches.length}</dd>
            {years && <dd className={s.recordHint}>{years}</dd>}
          </div>
        </dl>
      </header>

      <div className={s.controls}>
        <div className={s.control}>
          <span id="archive-side-label" className={s.controlLabel}>
            Side
          </span>
          <div
            className={s.segment}
            role="group"
            aria-labelledby="archive-side-label"
          >
            {SIDES.map((option) => (
              <button
                key={option.value}
                type="button"
                className={clsx(
                  s.segmentButton,
                  side === option.value && s.segmentActive
                )}
                aria-pressed={side === option.value}
                onClick={() => changeSide(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <label className={s.control}>
          <span className={s.controlLabel}>Season</span>
          <select
            className={s.select}
            value={season}
            onChange={(event) => setSeason(event.target.value)}
          >
            <option value="all">All seasons</option>
            {seasons.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label className={s.control}>
          <span className={s.controlLabel}>Competition</span>
          <select
            className={s.select}
            value={competition}
            onChange={(event) => setCompetition(event.target.value)}
          >
            <option value="all">All competitions</option>
            {competitionsForSide.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label className={clsx(s.control, s.searchControl)}>
          <span className={s.controlLabel}>Search</span>
          <span className={s.searchField}>
            <svg
              className={s.searchIcon}
              aria-hidden="true"
              viewBox="0 0 20 20"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            >
              <circle cx="8.5" cy="8.5" r="5.75" />
              <path d="m13 13 4.5 4.5" />
            </svg>
            <input
              type="search"
              className={s.searchInput}
              placeholder="Team or event"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </span>
        </label>

        <button
          type="button"
          className={s.reset}
          onClick={resetFilters}
          disabled={!hasFilters}
        >
          Reset
        </button>
      </div>

      <div className={s.summary}>
        <p className={s.summaryText} aria-live="polite">
          {hasFilters ? (
            <>
              Showing <strong>{filtered.length}</strong> of {matches.length}{" "}
              matches
            </>
          ) : (
            <>
              <strong>{matches.length}</strong> matches
            </>
          )}
        </p>
        {filtered.length > 0 && (
          <p className={s.summaryRecord}>
            {filteredRecord.w} wins · {filteredRecord.l} losses ·{" "}
            {filteredRecord.d} draws
            {filteredRecord.unplayed > 0 && (
              <> · {filteredRecord.unplayed} without a recorded score</>
            )}
          </p>
        )}
      </div>

      {groups.length === 0 ? (
        <div className={s.empty}>
          <p className={s.emptyTitle}>No matches found</p>
          <p className={s.emptyCopy}>
            Try another season or competition, or clear the search.
          </p>
          <button
            type="button"
            className={s.emptyAction}
            onClick={resetFilters}
          >
            Reset filters
          </button>
        </div>
      ) : (
        groups.map((group, index) => {
          const headingId = `archive-season-${group.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")}`
          return (
            <section
              key={group.name}
              className={clsx(s.season, index === 0 && s.firstSeason)}
              aria-labelledby={headingId}
            >
              <div className={s.seasonHeader}>
                <h2 id={headingId} className={s.seasonTitle}>
                  {group.name}
                </h2>
                <p className={s.seasonMeta}>
                  {group.list.length}{" "}
                  {group.list.length === 1 ? "match" : "matches"}
                  <span aria-hidden="true"> · </span>
                  <span className={s.srOnly}>record </span>
                  {group.record.w}–{group.record.l}–{group.record.d}
                </p>
              </div>
              <ol className={s.matchList}>
                {group.list.map((match) => (
                  <MatchRow key={match.id} match={match} />
                ))}
              </ol>
            </section>
          )
        })
      )}
    </section>
  )
}

function MatchRow({ match }: { match: ArchiveMatch }) {
  const hasScore = match.homeScore !== null && match.awayScore !== null
  const homeWon =
    hasScore && (match.homeScore as number) > (match.awayScore as number)
  const awayWon =
    hasScore && (match.awayScore as number) > (match.homeScore as number)

  return (
    <li className={clsx(s.match, match.isPlayoff && s.playoffMatch)}>
      <div className={s.when}>
        {match.isPlayoff && (
          <span className={s.playoffTag}>
            {playoffRoundLabel(match.playoffRound)}
          </span>
        )}
        <time
          className={s.date}
          dateTime={match.dateISO}
          title={formatFullDate(match.dateISO)}
        >
          {formatMonthDay(match.dateISO)}
        </time>
        <span className={s.matchMeta}>
          {match.competition}
          {match.isFriendly && " · Friendly"}
        </span>
      </div>

      <div className={clsx(s.team, s.homeTeam)}>
        <span className={s.teamName}>{match.homeTeam}</span>
        {match.homeLogo && (
          <Image
            src={match.homeLogo}
            alt=""
            width={26}
            height={26}
            className={s.logo}
          />
        )}
      </div>

      <div className={s.score}>
        {hasScore ? (
          <>
            <span
              className={clsx(
                s.scoreNumber,
                s.homeScore,
                homeWon && s.winningScore
              )}
            >
              {match.homeScore}
            </span>
            <span className={s.scoreDash} aria-hidden="true">
              –
            </span>
            <span
              className={clsx(
                s.scoreNumber,
                s.awayScore,
                awayWon && s.winningScore
              )}
            >
              {match.awayScore}
            </span>
          </>
        ) : (
          <span className={s.noScore} title="No score recorded">
            —
          </span>
        )}
      </div>

      <div className={clsx(s.team, s.awayTeam)}>
        {match.awayLogo && (
          <Image
            src={match.awayLogo}
            alt=""
            width={26}
            height={26}
            className={s.logo}
          />
        )}
        <span className={s.teamName}>{match.awayTeam}</span>
      </div>

      <div className={s.outcome}>
        {match.result ? (
          <span
            className={clsx(s.resultBadge, RESULT_CLASS[match.result])}
            title={RESULT_LABEL[match.result]}
          >
            <span aria-hidden="true">{match.result}</span>
            <span className={s.srOnly}>{RESULT_LABEL[match.result]}</span>
          </span>
        ) : (
          <span
            className={s.resultPending}
            title="No result recorded"
            aria-label="No result recorded"
          >
            –
          </span>
        )}
      </div>
    </li>
  )
}
