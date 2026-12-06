"use client"

import { usePathname, useRouter } from "next/navigation"

import Checkbox from "@components/checkbox"
import Select from "@components/select"

import {
  toStandingsSlug,
  type StandingsGroup,
  type StandingsSurface,
} from "../standings-params"
import s from "../styles.module.css"

type StandingsPickerProps = {
  /** Every standings surface that exists. */
  surfaces: StandingsSurface[]
  /** The selected league/division/season group (by stable slug/name). */
  leagueSlug: string
  divisionSlug: string
  seasonName: string
  /** The selected year(s) within that group — one or more. */
  selectedYears: number[]
}

/** The single-valued dropdowns. Year is multi-valued and handled separately. */
const GROUP_FIELDS = ["leagueSlug", "divisionSlug", "seasonName"] as const

/** Distinct values from a list, preserving first-seen order. */
function unique<T>(values: T[]): T[] {
  return [...new Set(values)]
}

/**
 * Dropdowns plus a year multi-select that drive the `/standings` query string.
 * Picking a value rewrites the URL and the server page re-renders the matching
 * table(s). Options are constrained to combinations that exist, so any pick from
 * the UI is a configured standings table.
 */
export default function StandingsPicker({
  surfaces,
  leagueSlug,
  divisionSlug,
  seasonName,
  selectedYears,
}: StandingsPickerProps) {
  const router = useRouter()
  const pathname = usePathname()

  // Display names are looked up from the (already-sorted) surfaces so the
  // dropdowns read "Midwest Men's Rugby" / "Division 1", not raw slugs.
  const leagueNameBySlug = new Map<string, string>()
  for (const surface of surfaces) {
    if (!leagueNameBySlug.has(surface.leagueSlug)) {
      leagueNameBySlug.set(surface.leagueSlug, surface.leagueName)
    }
  }

  const divisionNameBySlug = new Map<string, string>()
  for (const surface of surfaces) {
    if (
      surface.leagueSlug === leagueSlug &&
      !divisionNameBySlug.has(surface.divisionSlug)
    ) {
      divisionNameBySlug.set(surface.divisionSlug, surface.divisionName)
    }
  }

  const leagues = [...leagueNameBySlug.keys()]
  const divisions = [...divisionNameBySlug.keys()]
  const seasons = unique(
    surfaces
      .filter(
        (x) => x.leagueSlug === leagueSlug && x.divisionSlug === divisionSlug
      )
      .map((x) => x.seasonName)
  )
  const years = unique(
    surfaces
      .filter(
        (x) =>
          x.leagueSlug === leagueSlug &&
          x.divisionSlug === divisionSlug &&
          x.seasonName === seasonName
      )
      .map((x) => x.seasonYear)
  ).sort((a, b) => b - a)

  /** The years that exist for a given group, newest first. */
  const yearsInGroup = (group: StandingsGroup) =>
    unique(
      surfaces
        .filter(
          (x) =>
            x.leagueSlug === group.leagueSlug &&
            x.divisionSlug === group.divisionSlug &&
            x.seasonName === group.seasonName
        )
        .map((x) => x.seasonYear)
    ).sort((a, b) => b - a)

  /** Navigates to a group with the given years, writing one `year` per year. */
  const navigate = (group: StandingsGroup, nextYears: number[]) => {
    const params = new URLSearchParams({
      league: toStandingsSlug(group.leagueSlug),
      division: toStandingsSlug(group.divisionSlug),
      season: toStandingsSlug(group.seasonName),
    })
    for (const year of nextYears) params.append("year", String(year))
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  /**
   * Changes league/division/season, resolving to a real group and resetting the
   * years to that group's newest (the previously selected years may not exist).
   * @param patch - The single-valued field(s) the user changed.
   */
  const changeGroup = (patch: Partial<StandingsGroup>) => {
    const merged = { leagueSlug, divisionSlug, seasonName, ...patch }
    let pool = surfaces
    for (const field of GROUP_FIELDS) {
      const narrowed = pool.filter((x) => x[field] === merged[field])
      if (narrowed.length === 0) break
      pool = narrowed
    }

    const next = pool[0] ?? surfaces[0]
    if (!next) return

    const group: StandingsGroup = {
      leagueSlug: next.leagueSlug,
      divisionSlug: next.divisionSlug,
      seasonName: next.seasonName,
    }
    const available = yearsInGroup(group)
    navigate(group, available.length ? [available[0]] : [])
  }

  /**
   * Toggles one year, keeping at least one selected (an empty selection has no
   * table to show).
   * @param year - The year to add or remove.
   */
  const toggleYear = (year: number) => {
    const has = selectedYears.includes(year)
    const next = has
      ? selectedYears.filter((y) => y !== year)
      : [...selectedYears, year]
    if (next.length === 0) return
    navigate(
      { leagueSlug, divisionSlug, seasonName },
      next.sort((a, b) => b - a)
    )
  }

  return (
    <div className={s.picker}>
      <div className={`${s.field} ${s.leagueField}`}>
        <label className={s.label} htmlFor="standings-league">
          League
        </label>
        <Select.Root
          value={leagueSlug}
          onValueChange={(value) => changeGroup({ leagueSlug: value })}
        >
          <Select.Trigger id="standings-league">
            <Select.Value />
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Content>
              <Select.Viewport>
                {leagues.map((option) => (
                  <Select.Item key={option} value={option}>
                    <Select.ItemIndicator />
                    <Select.ItemText>
                      {leagueNameBySlug.get(option) ?? option}
                    </Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>

      <div className={s.field}>
        <label className={s.label} htmlFor="standings-division">
          Division
        </label>
        <Select.Root
          value={divisionSlug}
          onValueChange={(value) => changeGroup({ divisionSlug: value })}
        >
          <Select.Trigger id="standings-division">
            <Select.Value />
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Content>
              <Select.Viewport>
                {divisions.map((option) => (
                  <Select.Item key={option} value={option}>
                    <Select.ItemIndicator />
                    <Select.ItemText>
                      {divisionNameBySlug.get(option) ?? option}
                    </Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>

      <div className={s.field}>
        <label className={s.label} htmlFor="standings-season">
          Season
        </label>
        <Select.Root
          value={seasonName}
          onValueChange={(value) => changeGroup({ seasonName: value })}
        >
          <Select.Trigger id="standings-season">
            <Select.Value />
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Content>
              <Select.Viewport>
                {seasons.map((option) => (
                  <Select.Item key={option} value={option}>
                    <Select.ItemIndicator />
                    <Select.ItemText>{option}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>

      <div className={s.yearField}>
        <span className={s.label}>Year</span>
        <div className={s.yearGroup}>
          {years.map((year) => (
            <Checkbox.Label key={year} className={s.yearOption}>
              <Checkbox.Root
                checked={selectedYears.includes(year)}
                onCheckedChange={() => toggleYear(year)}
              >
                <Checkbox.Indicator />
              </Checkbox.Root>
              {year}
            </Checkbox.Label>
          ))}
        </div>
      </div>
    </div>
  )
}
