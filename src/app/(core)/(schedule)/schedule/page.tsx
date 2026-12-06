import type { Metadata, ResolvingMetadata } from "next"

import ScheduleTable from "@/components/competition/scheduleTable"
import Heading from "@components/typography/heading"
import {
  type ForgeCmsMatch,
  getAllMatches,
} from "@/lib/forgecms/competition.query"
import contentStyles from "@/styles/content.module.css"

import SchedulePicker from "./_components/schedule-picker"
import {
  matchesScheduleSlug,
  toScheduleSlug,
  type ScheduleGroup,
  type ScheduleSurface,
} from "./schedule-params"
import s from "./styles.module.css"

/**
 * Query params that address the schedule tables. Values are lower-case slugs
 * (`mens`, `d1`, `fall`). `year` may appear once, several times
 * (`?year=2025&year=2024`), or comma-joined.
 */
type ScheduleSearchParams = {
  league?: string
  division?: string
  year?: string | string[]
  season?: string
}

type SchedulePageProps = {
  searchParams: Promise<ScheduleSearchParams>
}

/**
 * Collapses the full match list into the distinct league/division/season
 * surfaces that actually have at least one match — both the options the picker
 * offers and the set a requested combination is validated against.
 * @param matches - The full match list.
 * @returns The configured surfaces, sorted for a stable, newest-first default.
 */
function toSurfaces(matches: ForgeCmsMatch[]): ScheduleSurface[] {
  const seen = new Map<string, ScheduleSurface>()

  for (const match of matches) {
    const league = match.league?.short_name
    const division = match.division?.short_name
    const season = match.season
    if (!league || !division || !season) continue

    const surface: ScheduleSurface = {
      league,
      division,
      seasonName: season.season,
      seasonYear: season.year,
    }
    const key = `${surface.league}|${surface.division}|${surface.seasonName}|${surface.seasonYear}`
    if (!seen.has(key)) seen.set(key, surface)
  }

  return [...seen.values()].sort(
    (a, b) =>
      a.league.localeCompare(b.league) ||
      a.division.localeCompare(b.division) ||
      a.seasonName.localeCompare(b.seasonName) ||
      b.seasonYear - a.seasonYear
  )
}

/**
 * Normalizes the `year` param — single value, repeated param, or
 * comma-joined list — into a de-duplicated list of integer years.
 * @param value - The raw `year` param.
 * @returns The valid integer years, in the order given.
 */
function parseYears(value: string | string[] | undefined): number[] {
  if (value === undefined) return []

  const parts = Array.isArray(value) ? value : [value]
  const years = parts
    .flatMap((part) => part.split(","))
    .map((part) => Number(part.trim()))
    .filter((year) => Number.isInteger(year))

  return [...new Set(years)]
}

/** Whether a surface belongs to the given league/division/season group. */
function inGroup(surface: ScheduleSurface, group: ScheduleGroup): boolean {
  return (
    surface.league === group.league &&
    surface.division === group.division &&
    surface.seasonName === group.seasonName
  )
}

/**
 * The surfaces the page should render, one per selected year.
 *
 * Supplied group params narrow the candidates by slug; any omitted field is
 * filled from the first remaining surface, so `?league=womens` alone defaults
 * division/season/year rather than failing. Years are then intersected with what
 * exists. An unknown combination or no valid years renders nothing (the "not
 * configured" message); a bare `/schedule` defaults to the newest surface.
 *
 * @param surfaces - The configured surfaces.
 * @param params - The raw query params.
 * @returns The surfaces to render, newest year first; empty shows the fallback.
 */
function resolveShownSurfaces(
  surfaces: ScheduleSurface[],
  params: ScheduleSearchParams
): ScheduleSurface[] {
  const { league, division, season } = params
  const hasGroupParams = Boolean(league || division || season)
  if (!hasGroupParams) {
    return surfaces[0] ? [surfaces[0]] : []
  }

  let pool = surfaces
  if (league) {
    pool = pool.filter((surface) => matchesScheduleSlug(surface.league, league))
  }
  if (division) {
    pool = pool.filter((surface) =>
      matchesScheduleSlug(surface.division, division)
    )
  }
  if (season) {
    pool = pool.filter((surface) =>
      matchesScheduleSlug(surface.seasonName, season)
    )
  }
  if (pool.length === 0) return []

  // pool[0] resolves any omitted group fields to the first available value.
  const resolved = pool[0]
  const groupSurfaces = surfaces.filter((surface) =>
    inGroup(surface, {
      league: resolved.league,
      division: resolved.division,
      seasonName: resolved.seasonName,
    })
  )

  const availableYears = [...new Set(groupSurfaces.map((s) => s.seasonYear))]
  const requestedYears = parseYears(params.year)
  const yearsToShow =
    requestedYears.length === 0
      ? [Math.max(...availableYears)]
      : requestedYears.filter((year) => availableYears.includes(year))

  if (yearsToShow.length === 0) return []

  return [...new Set(yearsToShow)]
    .sort((a, b) => b - a)
    .map((year) => groupSurfaces.find((s) => s.seasonYear === year))
    .filter((surface): surface is ScheduleSurface => Boolean(surface))
}

/** A human-readable label for the rendered surfaces, e.g. "Men's D3 - Fall 2025, 2024". */
function scheduleLabel(surfaces: ScheduleSurface[]): string {
  const { league, division, seasonName } = surfaces[0]
  const years = surfaces.map((s) => s.seasonYear).sort((a, b) => b - a)
  return `${league} ${division} - ${seasonName} ${years.join(", ")}`
}

/**
 * Generate metadata for the page. The canonical URL uses slugged params and
 * includes every selected year, so each view is its own indexable page.
 */
export async function generateMetadata(
  { searchParams }: SchedulePageProps,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const params = await searchParams
  const surfaces = toSurfaces(await getAllMatches())
  const shown = resolveShownSurfaces(surfaces, params)

  const url = new URL((await parent).metadataBase || "https://pghrugby.com")
  url.pathname = "/schedule"
  if (shown.length > 0) {
    url.searchParams.set("league", toScheduleSlug(shown[0].league))
    url.searchParams.set("division", toScheduleSlug(shown[0].division))
    url.searchParams.set("season", toScheduleSlug(shown[0].seasonName))
    for (const surface of shown) {
      url.searchParams.append("year", String(surface.seasonYear))
    }
  }

  const title =
    shown.length > 0
      ? `${scheduleLabel(shown)} Schedule | Pittsburgh Forge Rugby Club`
      : "Rugby Season Schedules | Pittsburgh Forge Rugby Club"

  const description =
    shown.length > 0
      ? `The ${scheduleLabel(shown)} schedule for the Pittsburgh Forge Rugby Club.`
      : "Browse individual Pittsburgh Forge Rugby Club season schedules by league, division and season."

  return {
    title,
    description,
    alternates: {
      canonical: url.toString(),
    },
    openGraph: {
      title,
      description,
      url: url.toString(),
    },
  } satisfies Metadata
}

/**
 * `/schedule` — a selector page for individual schedule tables. Dropdowns choose
 * the league/division/season, and the year checkboxes choose one or more seasons
 * to show at once. Params are lower-case slugs; any omitted group field defaults
 * to the first available. Each selected year renders its own `<ScheduleTable>`;
 * an unknown combination renders a "not configured" message.
 */
export default async function SchedulePage({
  searchParams,
}: SchedulePageProps) {
  const params = await searchParams
  const surfaces = toSurfaces(await getAllMatches())
  const shown = resolveShownSurfaces(surfaces, params)

  // The picker always shows a real group, even when the URL is invalid, so the
  // controls stay usable while the message explains the miss.
  const pickerBase = shown[0] ?? surfaces[0] ?? null
  const selectedYears =
    shown.length > 0
      ? shown.map((surface) => surface.seasonYear)
      : pickerBase
      ? [pickerBase.seasonYear]
      : []

  return (
    <div className={contentStyles.main}>
      <div className={`${contentStyles.contentBlock} ${s.scheduleMain}`}>
        <Heading level="h1">Rugby Season Schedules</Heading>

        {pickerBase && (
          <SchedulePicker
            surfaces={surfaces}
            league={pickerBase.league}
            division={pickerBase.division}
            seasonName={pickerBase.seasonName}
            selectedYears={selectedYears}
          />
        )}

        {shown.length > 0 ? (
          shown.map((surface) => (
            <ScheduleTable
              key={`${surface.league}|${surface.division}|${surface.seasonName}|${surface.seasonYear}`}
              league={surface.league}
              division={surface.division}
              seasonYear={surface.seasonYear}
              seasonName={surface.seasonName}
            />
          ))
        ) : (
          <p className={s.empty}>
            A schedule has not been configured for this season/league
            combination.
          </p>
        )}
      </div>
    </div>
  )
}
