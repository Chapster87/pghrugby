import { matchesSlug, toSlug } from "@/lib/routing/slug"

/** One configured standings surface: league + division + season. */
export type StandingsSurface = {
  leagueSlug: string
  leagueName: string
  divisionSlug: string
  divisionName: string
  seasonName: string
  seasonDisplay: string
  seasonYear: number
}

/** The single-valued part of the address: league + division + season. */
export type StandingsGroup = {
  leagueSlug: string
  divisionSlug: string
  seasonName: string
}

/** URL-friendly, lower-case form of a league/division/season value. */
export const toStandingsSlug = toSlug

/** Whether a CMS value matches a query-string param (tolerant of either form). */
export const matchesStandingsSlug = matchesSlug
