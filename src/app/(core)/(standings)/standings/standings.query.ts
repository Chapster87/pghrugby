import { executeQuery } from "@/lib/forgecms/execute-query"

/**
 * Enumerates every standings record so the selector page can offer the surfaces
 * that actually exist. One record is one standings table (league + division +
 * season), so the node list is also the surface list.
 */
export const standingsSurfacesQuery = `
  query StandingsSurfacesQuery {
    standingsCollection {
      edges {
        node {
          league {
            name
            slug
          }
          division {
            name
            slug
          }
          season {
            year
            season
            display_name
          }
        }
      }
    }
  }
`

/** The relation fields the surface enumeration reads from a standings record. */
export type StandingsSurfaceNode = {
  league?: { name: string; slug: string } | null
  division?: { name: string; slug: string } | null
  season?: { year: number; season: string; display_name: string } | null
}

/**
 * Fetches every standings record's league/division/season relations. Cached under
 * the shared `cms-content` tag, like the rest of the CDA reads.
 * @returns The standings relations, unordered as returned by the API.
 */
export async function getStandingsSurfaceNodes(): Promise<
  StandingsSurfaceNode[]
> {
  const data = await executeQuery<{
    standingsCollection: { edges: Array<{ node: StandingsSurfaceNode }> }
  }>(standingsSurfacesQuery)

  return (data.standingsCollection?.edges ?? []).map((edge) => edge.node)
}
