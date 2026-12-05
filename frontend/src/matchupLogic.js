import { STARTER_SLOTS, SLOT_LABELS } from './lineupData'

export const REGULAR_SEASON_WEEKS = 16

// Round-robin (circle method). Every team plays every other team once per cycle;
// cycles repeat with home/away flipped until `weeks` is filled.
export function generateSchedule(teamIds, weeks = REGULAR_SEASON_WEEKS) {
  const ids = [...teamIds]
  if (ids.length % 2 === 1) ids.push(null) // bye
  const n = ids.length
  const rounds = []
  const rotating = ids.slice(1)
  for (let r = 0; r < n - 1; r++) {
    const order = [ids[0], ...rotating]
    const games = []
    for (let i = 0; i < n / 2; i++) {
      const a = order[i]
      const b = order[n - 1 - i]
      if (a == null || b == null) continue
      games.push(r % 2 === 0 ? { home: a, away: b } : { home: b, away: a })
    }
    rounds.push(games)
    rotating.unshift(rotating.pop())
  }
  return Array.from({ length: weeks }, (_, w) => {
    const cycle = Math.floor(w / rounds.length)
    const games = rounds[w % rounds.length]
    return {
      week: w + 1,
      games: cycle % 2 === 0 ? games : games.map((g) => ({ home: g.away, away: g.home })),
    }
  })
}

const round2 = (n) => Math.round(n * 100) / 100

// Score a team's starting lineup against one week's points map ({ playerName: pts }).
export function scoreLineup(lineup, roster, points) {
  const starters = STARTER_SLOTS.map((slot) => {
    const name = lineup?.starters?.[slot] ?? null
    const player = name ? (roster || []).find((p) => p.name === name) : null
    const pts = name && points && typeof points[name] === 'number' ? points[name] : null
    return {
      slot,
      name,
      position: player?.position ?? (name ? SLOT_LABELS[slot] : null),
      nflTeam: player?.nflTeam ?? null,
      pts,
    }
  })
  const total = points ? round2(starters.reduce((sum, s) => sum + (s.pts ?? 0), 0)) : null
  return { total, starters }
}

export function weekStatus(week, currentWeek) {
  if (currentWeek == null) return 'upcoming'
  if (week < currentWeek) return 'final'
  if (week === currentWeek) return 'live'
  return 'upcoming'
}

// Stored results are keyed by season ({ [season]: { [week]: { [teamId]: teamWeek } } }) so a new
// season starts clean. Before the season is known, fall back to the latest stored one.
export function resultsForSeason(allResults, season) {
  const key = season ?? Math.max(...Object.keys(allResults || {}).map(Number).filter(Number.isFinite))
  return allResults?.[key] ?? {}
}

// Stored results win (they freeze the lineup that was played); otherwise score the current lineup.
export function getTeamWeek({ week, teamId, results, lineups, rosters, seasonPoints }) {
  const stored = results?.[week]?.[teamId]
  if (stored) return stored
  const lineup = lineups?.[teamId]
  const roster = rosters?.[teamId]
  return scoreLineup(lineup, roster, seasonPoints?.weeks?.[week] ?? null)
}

// Snapshot every finished week that has stats but no stored result yet. Returns null if nothing to add.
export function buildMissingResults({ teamIds, results, lineups, rosters, seasonPoints }) {
  if (!seasonPoints?.weeks) return null
  const added = {}
  for (let week = 1; week <= REGULAR_SEASON_WEEKS; week++) {
    if (weekStatus(week, seasonPoints.currentWeek) !== 'final' || results?.[week]) continue
    const points = seasonPoints.weeks[week]
    if (!points || !Object.values(points).some((v) => typeof v === 'number')) continue
    added[week] = {}
    for (const id of teamIds) {
      added[week][id] = scoreLineup(lineups?.[id], rosters?.[id], points)
    }
  }
  return Object.keys(added).length > 0 ? added : null
}

export function gameOutcome(homeTotal, awayTotal) {
  if (homeTotal == null || awayTotal == null) return null
  if (homeTotal > awayTotal) return 'home'
  if (awayTotal > homeTotal) return 'away'
  return 'tie'
}

// scoreFor(week, teamId) -> number | null. Only weeks where isFinal(week) is true count.
export function computeStandings(teamIds, schedule, scoreFor, isFinal) {
  const rows = new Map(
    teamIds.map((id) => [id, { teamId: id, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0, games: [] }]),
  )
  for (const { week, games } of schedule) {
    if (!isFinal(week)) continue
    for (const { home, away } of games) {
      const h = scoreFor(week, home)
      const a = scoreFor(week, away)
      const outcome = gameOutcome(h, a)
      if (!outcome) continue
      const hr = rows.get(home)
      const ar = rows.get(away)
      hr.pointsFor += h
      hr.pointsAgainst += a
      ar.pointsFor += a
      ar.pointsAgainst += h
      if (outcome === 'tie') {
        hr.ties++
        ar.ties++
        hr.games.push('T')
        ar.games.push('T')
      } else {
        const [w, l] = outcome === 'home' ? [hr, ar] : [ar, hr]
        w.wins++
        l.losses++
        w.games.push('W')
        l.games.push('L')
      }
    }
  }
  return [...rows.values()]
    .map((r) => {
      const played = r.wins + r.losses + r.ties
      const last = r.games[r.games.length - 1]
      let run = 0
      for (let i = r.games.length - 1; i >= 0 && r.games[i] === last; i--) run++
      return {
        teamId: r.teamId,
        wins: r.wins,
        losses: r.losses,
        ties: r.ties,
        played,
        pct: played ? (r.wins + r.ties / 2) / played : 0,
        pointsFor: round2(r.pointsFor),
        pointsAgainst: round2(r.pointsAgainst),
        streak: last ? `${last}${run}` : '-',
      }
    })
    .sort((x, y) => y.pct - x.pct || y.wins - x.wins || y.pointsFor - x.pointsFor || x.teamId - y.teamId)
    .map((r, i) => ({ ...r, rank: i + 1 }))
}
