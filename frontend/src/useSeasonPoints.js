import { useEffect, useState } from 'react'
import { fetchSeasonPoints } from './leagueState'
import { REGULAR_SEASON_WEEKS } from './matchupLogic'

const WEEKS = Array.from({ length: REGULAR_SEASON_WEEKS }, (_, i) => i + 1)
const REFRESH_MS = 60 * 1000

// Loads PPR points for every regular-season week while `enabled`, refreshing each minute.
export function useSeasonPoints({ enabled, rosters, lineups }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)

  const playersKey = (() => {
    const seen = new Map()
    for (const roster of Object.values(rosters || {})) {
      for (const p of roster || []) if (p?.name && !seen.has(p.name)) seen.set(p.name, p.position)
    }
    for (const lu of Object.values(lineups || {})) {
      const dst = lu?.starters?.['D/ST']
      if (dst && !seen.has(dst)) seen.set(dst, 'D/ST')
    }
    return JSON.stringify([...seen.entries()])
  })()

  useEffect(() => {
    if (!enabled) return
    const players = JSON.parse(playersKey).map(([name, position]) => ({ name, position }))
    if (players.length === 0) return
    let cancelled = false
    const load = () =>
      fetchSeasonPoints(players, WEEKS)
        .then((d) => {
          if (cancelled) return
          setData(d)
          setError(false)
        })
        .catch(() => {
          if (!cancelled) setError(true)
        })
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [enabled, playersKey])

  return { seasonPoints: data, error }
}
