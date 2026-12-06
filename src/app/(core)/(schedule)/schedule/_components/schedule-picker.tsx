"use client"

import { usePathname, useRouter } from "next/navigation"

import Checkbox from "@components/checkbox"
import Select from "@components/select"

import { toScheduleSlug, type ScheduleSurface } from "../schedule-params"
import s from "../styles.module.css"

type SchedulePickerProps = {
  /** Every surface that has at least one match. */
  surfaces: ScheduleSurface[]
  /** The selected league/division/season group. */
  league: string
  division: string
  seasonName: string
  /** The selected year(s) within that group — one or more. */
  selectedYears: number[]
}

type Group = {
  league: string
  division: string
  seasonName: string
}

/** The single-valued dropdowns. Year is multi-valued and handled separately. */
const GROUP_FIELDS = ["league", "division", "seasonName"] as const

/** Distinct values from a list, preserving first-seen order. */
function unique<T>(values: T[]): T[] {
  return [...new Set(values)]
}

/**
 * Dropdowns plus a year multi-select that drive the `/schedule` query string.
 * Picking a value rewrites the URL and the server page re-renders the matching
 * table(s). Options are constrained to combinations that actually exist, so any
 * pick from the UI is a configured schedule — a bad combination is only
 * reachable by editing the URL.
 */
export default function SchedulePicker({
  surfaces,
  league,
  division,
  seasonName,
  selectedYears,
}: SchedulePickerProps) {
  const router = useRouter()
  const pathname = usePathname()

  const leagues = unique(surfaces.map((x) => x.league))
  const divisions = unique(
    surfaces.filter((x) => x.league === league).map((x) => x.division)
  )
  const seasonNames = unique(
    surfaces
      .filter((x) => x.league === league && x.division === division)
      .map((x) => x.seasonName)
  )
  const years = unique(
    surfaces
      .filter(
        (x) =>
          x.league === league &&
          x.division === division &&
          x.seasonName === seasonName
      )
      .map((x) => x.seasonYear)
  ).sort((a, b) => b - a)

  /** The years that exist for a given league/division/season group, newest first. */
  const yearsInGroup = (group: Group) =>
    unique(
      surfaces
        .filter(
          (x) =>
            x.league === group.league &&
            x.division === group.division &&
            x.seasonName === group.seasonName
        )
        .map((x) => x.seasonYear)
    ).sort((a, b) => b - a)

  /** Navigates to a group with the given years, writing one `year` per year. */
  const navigate = (group: Group, nextYears: number[]) => {
    const params = new URLSearchParams({
      league: toScheduleSlug(group.league),
      division: toScheduleSlug(group.division),
      season: toScheduleSlug(group.seasonName),
    })
    for (const year of nextYears) params.append("year", String(year))
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  /**
   * Changes league/division/season, resolving to a real group and resetting the
   * years to that group's newest (the previously selected years may not exist).
   * @param patch - The single-valued field(s) the user changed.
   */
  const changeGroup = (patch: Partial<Group>) => {
    const merged = { league, division, seasonName, ...patch }
    let pool = surfaces
    for (const field of GROUP_FIELDS) {
      const narrowed = pool.filter((x) => x[field] === merged[field])
      if (narrowed.length === 0) break
      pool = narrowed
    }

    const next = pool[0] ?? surfaces[0]
    if (!next) return

    const group: Group = {
      league: next.league,
      division: next.division,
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
    navigate({ league, division, seasonName }, next.sort((a, b) => b - a))
  }

  return (
    <div className={s.picker}>
      <div className={s.field}>
        <label className={s.label} htmlFor="schedule-league">
          League
        </label>
        <Select.Root
          value={league}
          onValueChange={(value) => changeGroup({ league: value })}
        >
          <Select.Trigger id="schedule-league">
            <Select.Value />
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Content>
              <Select.Viewport>
                {leagues.map((option) => (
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

      <div className={s.field}>
        <label className={s.label} htmlFor="schedule-division">
          Division
        </label>
        <Select.Root
          value={division}
          onValueChange={(value) => changeGroup({ division: value })}
        >
          <Select.Trigger id="schedule-division">
            <Select.Value />
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Content>
              <Select.Viewport>
                {divisions.map((option) => (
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

      <div className={s.field}>
        <label className={s.label} htmlFor="schedule-season">
          Season
        </label>
        <Select.Root
          value={seasonName}
          onValueChange={(value) => changeGroup({ seasonName: value })}
        >
          <Select.Trigger id="schedule-season">
            <Select.Value />
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Content>
              <Select.Viewport>
                {seasonNames.map((option) => (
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
