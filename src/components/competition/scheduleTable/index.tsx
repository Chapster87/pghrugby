import Image from "next/image"
import clsx from "clsx"

import {
  filterMatchesByLeagueDivisionSeason,
  getAllMatches,
  sortMatchesByDate,
} from "@/lib/forgecms/competition.query"
import s from "./styles.module.css"

interface FormattedMatch {
  id: string
  eventDateTime: string
  homeTeam: string
  awayTeam: string
  homeTeamScore: number
  awayTeamScore: number
  homeTeamLogo: string
  awayTeamLogo: string
  isPlayoff: boolean
  playoffRound: string | null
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

/** Turns a `playoff_round` value into its label, falling back to the raw value. */
function playoffRoundLabel(round: string | null): string {
  if (!round) return "Playoff"
  return PLAYOFF_ROUND_LABELS[round] ?? round
}

interface ScheduleTableProps {
  league: string
  division: string
  seasonYear: number
  seasonName: string
}

export default async function ScheduleTable({
  league,
  division,
  seasonYear,
  seasonName,
}: ScheduleTableProps) {
  const matches = await getAllMatches()

  const formattedSchedule: FormattedMatch[] = sortMatchesByDate(
    filterMatchesByLeagueDivisionSeason(matches, {
      league,
      division,
      seasonYear,
      seasonName,
    })
  ).map((match) => {
    const homeScore =
      typeof match.home_team_score === "number" ? match.home_team_score : 0
    const awayScore =
      typeof match.away_team_score === "number" ? match.away_team_score : 0

    return {
      id: match.id,
      eventDateTime: match.match_date_time,
      homeTeam: match.home_team?.team_name || "TBD",
      awayTeam: match.away_team?.team_name || "TBD",
      homeTeamScore: homeScore,
      awayTeamScore: awayScore,
      homeTeamLogo: match.home_team?.team_logo?.url ?? "",
      awayTeamLogo: match.away_team?.team_logo?.url ?? "",
      isPlayoff: match.is_playoff === true,
      playoffRound: match.playoff_round ?? null,
    }
  })

  return (
    <div>
      <table className={s.scheduleTable}>
        <thead>
          <tr>
            <th colSpan={4} className={`${s.primaryHeader}`}>
              {`${league} ${division} - ${seasonName} ${seasonYear}`}
            </th>
          </tr>
          <tr>
            <th className={s.alignCenter}>Date</th>
            <th className={s.alignRight}>Home</th>
            <th className={clsx(s.resultsColumn, s.alignCenter)}>Result</th>
            <th>Away</th>
          </tr>
        </thead>
        <tbody>
          {formattedSchedule.map((match) => {
            // The club's ForgeCMS team names are side-specific ("Pittsburgh
            // Forge D3 Men", "Pittsburgh Forge Women D1", …), so match the
            // prefix rather than an exact "Pittsburgh Forge" string. Without
            // this, every name that wasn't the bare string fell through to a
            // mislabelled, unstyled "Draw".
            const forgeIsHome = match.homeTeam.startsWith("Pittsburgh Forge")
            const forgeIsAway = match.awayTeam.startsWith("Pittsburgh Forge")
            const hasScore =
              match.homeTeamScore !== 0 || match.awayTeamScore !== 0
            const forgeScore = forgeIsHome
              ? match.homeTeamScore
              : forgeIsAway
              ? match.awayTeamScore
              : null
            const oppositionScore = forgeIsHome
              ? match.awayTeamScore
              : forgeIsAway
              ? match.homeTeamScore
              : null
            const result =
              !hasScore || forgeScore === null || oppositionScore === null
                ? null
                : forgeScore > oppositionScore
                ? "Win"
                : forgeScore < oppositionScore
                ? "Loss"
                : "Draw"

            return (
              <tr
                key={match.id}
                data-playoff={match.isPlayoff ? "true" : undefined}
                data-playoff-round={match.playoffRound ?? undefined}
                className={clsx({ [s.playoffRow]: match.isPlayoff })}
              >
                <td className={clsx(s.date, s.alignCenter)}>
                  {match.isPlayoff && (
                    <span className={s.playoffBadge}>
                      {playoffRoundLabel(match.playoffRound)}
                    </span>
                  )}
                  {new Date(match.eventDateTime).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </td>
                <td className={clsx(s.homeTeam, s.alignRight)}>
                  <div className={s.homeTeamContent}>
                    {match.homeTeam}

                    {match.homeTeamLogo && (
                      <Image
                        src={match.homeTeamLogo}
                        alt={`${match.homeTeam} logo`}
                        width={26}
                        height={26}
                        style={{
                          width: 26,
                          height: 26,
                          objectFit: "contain",
                          marginRight: "8px",
                        }}
                      />
                    )}
                  </div>
                </td>
                <td className={clsx(s.results, s.alignCenter)}>
                  {result ? (
                    <span
                      className={clsx({
                        [s.win]: result === "Win",
                        [s.loss]: result === "Loss",
                        [s.draw]: result === "Draw",
                      })}
                    >
                      {result}
                    </span>
                  ) : null}
                  {hasScore
                    ? `${match.homeTeamScore} - ${match.awayTeamScore}`
                    : "-"}
                </td>
                <td className={`${s.awayTeam}`}>
                  <div className={`${s.awayTeamContent}`}>
                    {match.awayTeamLogo && (
                      <Image
                        src={match.awayTeamLogo}
                        alt={`${match.awayTeam} logo`}
                        width={26}
                        height={26}
                        style={{
                          width: 26,
                          height: 26,
                          objectFit: "contain",
                          marginRight: "8px",
                        }}
                      />
                    )}
                    {match.awayTeam}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
