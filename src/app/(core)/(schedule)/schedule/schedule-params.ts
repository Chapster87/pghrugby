import { matchesSlug, toSlug } from "@/lib/routing/slug"

/** One configured schedule surface: league + division + season. */
export type ScheduleSurface = {
  league: string
  division: string
  seasonName: string
  seasonYear: number
}

/** The single-valued part of the address: league + division + season. */
export type ScheduleGroup = {
  league: string
  division: string
  seasonName: string
}

/** URL-friendly, lower-case form of a league/division/season value. */
export const toScheduleSlug = toSlug

/** Whether a CMS value matches a query-string param (tolerant of either form). */
export const matchesScheduleSlug = matchesSlug
