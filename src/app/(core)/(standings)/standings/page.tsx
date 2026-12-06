import type { Metadata, ResolvingMetadata } from "next"

import { StandingsTable } from "@/components/competition/standingsTable"
import Heading from "@components/typography/heading"
import contentStyles from "@/styles/content.module.css"

import StandingsPicker from "./_components/standings-picker"
import {
  matchesStandingsSlug,
  toStandingsSlug,
  type StandingsGroup,
  type StandingsSurface,
} from "./standings-params"
import {
  getStandingsSurfaceNodes,
  type StandingsSurfaceNode,
} from "./standings.query"
import s from "./styles.module.css"

/**
 * Query params that address the standings tables. Values are lower-case slugs
 * (`midwest-mens-rugby`, `div-1`, `fall`). `year` may appear once, several times
 * (`?year=2025&year=2024`), or comma-joined.
 */
type StandingsSearchParams = {
  league?: string
  division?: string
  year?: string | string[]
  season?: string
}

type StandingsPageProps = {
  searchParams: Promise<StandingsSearchParams>
}

/**
 * Orders Premiership (Div 1) ahead of the other divisions, so it is the first
 * option in the dropdown and the default pick when a league is chosen.
 * @param name - The division's display name.
 * @returns A rank; lower sorts first.
 */
function divisionRank(name: string): number {
  return name.toLowerCase().startsWith("premiership") ? 0 : 1
}

/**
 * Collapses the standings records into the distinct league/division/season
 * surfaces that exist — the options the picker offers and the set a requested
 * combination is validated against.
 * @param nodes - The league/division/season relations of every standings record.
 * @returns The configured surfaces, sorted for a stable, newest-first default.
 */
function toSurfaces(nodes: StandingsSurfaceNode[]): StandingsSurface[] {
  const seen = new Map<string, StandingsSurface>()

  for (const node of nodes) {
    const { league, division, season } = node
    if (!league || !division || !season) continue

    const surface: StandingsSurface = {
      leagueSlug: league.slug,
      leagueName: league.name,
      divisionSlug: division.slug,
      divisionName: division.name,
      seasonName: season.season,
      seasonDisplay: season.display_name,
      seasonYear: season.year,
    }
    const key = `${surface.leagueSlug}|${surface.divisionSlug}|${surface.seasonName}|${surface.seasonYear}`
    if (!seen.has(key)) seen.set(key, surface)
  }

  return [...seen.values()].sort(
    (a, b) =>
      a.leagueName.localeCompare(b.leagueName) ||
      divisionRank(a.divisionName) - divisionRank(b.divisionName) ||
      a.divisionName.localeCompare(b.divisionName) ||
      a.seasonName.localeCompare(b.seasonName) ||
      b.seasonYear - a.seasonYear
  )
}

/**
 * Normalizes the `year` param — single value, repeated param, or comma-joined
 * list — into a de-duplicated list of integer years.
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
function inGroup(surface: StandingsSurface, group: StandingsGroup): boolean {
  return (
    surface.leagueSlug === group.leagueSlug &&
    surface.divisionSlug === group.divisionSlug &&
    surface.seasonName === group.seasonName
  )
}

/**
 * The surfaces the page should render, one per selected year.
 *
 * Supplied group params narrow the candidates by slug; any omitted field is
 * filled from the first remaining surface, so `?league=midwest-womens-rugby`
 * alone defaults division/season/year rather than failing. Years are then
 * intersected with what exists. An unknown combination or no valid years renders
 * nothing (the "not configured" message); a bare `/standings` defaults to the
 * first surface.
 *
 * @param surfaces - The configured surfaces.
 * @param params - The raw query params.
 * @returns The surfaces to render, newest year first; empty shows the fallback.
 */
function resolveShownSurfaces(
  surfaces: StandingsSurface[],
  params: StandingsSearchParams
): StandingsSurface[] {
  const { league, division, season } = params
  const hasGroupParams = Boolean(league || division || season)
  if (!hasGroupParams) {
    return surfaces[0] ? [surfaces[0]] : []
  }

  let pool = surfaces
  if (league) {
    pool = pool.filter((surface) =>
      matchesStandingsSlug(surface.leagueSlug, league)
    )
  }
  if (division) {
    pool = pool.filter((surface) =>
      matchesStandingsSlug(surface.divisionSlug, division)
    )
  }
  if (season) {
    pool = pool.filter((surface) =>
      matchesStandingsSlug(surface.seasonName, season)
    )
  }
  if (pool.length === 0) return []

  // pool[0] resolves any omitted group fields to the first available value.
  const resolved = pool[0]
  const groupSurfaces = surfaces.filter((surface) =>
    inGroup(surface, {
      leagueSlug: resolved.leagueSlug,
      divisionSlug: resolved.divisionSlug,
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
    .filter((surface): surface is StandingsSurface => Boolean(surface))
}

/** A human-readable label for the rendered surfaces. */
function standingsLabel(surfaces: StandingsSurface[]): string {
  const { leagueName, divisionName, seasonName } = surfaces[0]
  const years = surfaces.map((s) => s.seasonYear).sort((a, b) => b - a)
  return `${leagueName} ${divisionName} - ${seasonName} ${years.join(", ")}`
}

/**
 * Generate metadata for the page. The canonical URL uses slugged params and
 * includes every selected year, so each view is its own indexable page.
 */
export async function generateMetadata(
  { searchParams }: StandingsPageProps,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const params = await searchParams
  const surfaces = toSurfaces(await getStandingsSurfaceNodes())
  const shown = resolveShownSurfaces(surfaces, params)

  const url = new URL((await parent).metadataBase || "https://pghrugby.com")
  url.pathname = "/standings"
  if (shown.length > 0) {
    url.searchParams.set("league", toStandingsSlug(shown[0].leagueSlug))
    url.searchParams.set("division", toStandingsSlug(shown[0].divisionSlug))
    url.searchParams.set("season", toStandingsSlug(shown[0].seasonName))
    for (const surface of shown) {
      url.searchParams.append("year", String(surface.seasonYear))
    }
  }

  const title =
    shown.length > 0
      ? `${standingsLabel(shown)} Standings | Pittsburgh Forge Rugby Club`
      : "Rugby Season Standings | Pittsburgh Forge Rugby Club"

  const description =
    shown.length > 0
      ? `The ${standingsLabel(shown)} standings for the Pittsburgh Forge Rugby Club.`
      : "Browse individual Pittsburgh Forge Rugby Club season standings by league, division and season."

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
 * `/standings` — a selector page for individual standings tables. Dropdowns
 * choose the league/division/season, and the year checkboxes choose one or more
 * seasons to show at once. Params are lower-case slugs; any omitted group field
 * defaults to the first available. Each selected year renders its own
 * `<StandingsTable>`; an unknown combination renders a "not configured" message.
 */
export default async function StandingsPage({
  searchParams,
}: StandingsPageProps) {
  const params = await searchParams
  const surfaces = toSurfaces(await getStandingsSurfaceNodes())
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
      <div className={`${contentStyles.contentBlock} ${s.standingsMain}`}>
        <Heading level="h1">Rugby Season Standings</Heading>

        {pickerBase && (
          <StandingsPicker
            surfaces={surfaces}
            leagueSlug={pickerBase.leagueSlug}
            divisionSlug={pickerBase.divisionSlug}
            seasonName={pickerBase.seasonName}
            selectedYears={selectedYears}
          />
        )}

        {shown.length > 0 ? (
          shown.map((surface) => (
            <StandingsTable
              key={`${surface.leagueSlug}|${surface.divisionSlug}|${surface.seasonName}|${surface.seasonYear}`}
              leagueSlug={surface.leagueSlug}
              divisionSlug={surface.divisionSlug}
              seasonYear={surface.seasonYear}
              seasonName={surface.seasonName}
            />
          ))
        ) : (
          <p className={s.empty}>
            Standings have not been configured for this season/league
            combination.
          </p>
        )}
      </div>
    </div>
  )
}
