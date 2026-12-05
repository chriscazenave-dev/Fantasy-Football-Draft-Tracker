import { describe, it, expect } from 'vitest'
import { generateSchedule, scoreLineup, computeStandings, buildMissingResults, getTeamWeek, resultsForSeason } from './matchupLogic'

const IDS = [1, 2, 3, 4, 5, 6, 7, 8]

describe('generateSchedule', () => {
  const schedule = generateSchedule(IDS)

  it('has 16 weeks with every team playing exactly once per week', () => {
    expect(schedule).toHaveLength(16)
    for (const { games } of schedule) {
      expect(games).toHaveLength(4)
      expect(games.flatMap((g) => [g.home, g.away]).sort()).toEqual(IDS)
    }
  })

  it('has every pair meet at least twice and at most three times', () => {
    const counts = {}
    for (const { games } of schedule) {
      for (const g of games) {
        const key = [g.home, g.away].sort().join('-')
        counts[key] = (counts[key] || 0) + 1
      }
    }
    expect(Object.keys(counts)).toHaveLength(28)
    for (const c of Object.values(counts)) {
      expect(c).toBeGreaterThanOrEqual(2)
      expect(c).toBeLessThanOrEqual(3)
    }
  })
})

describe('scoring and standings', () => {
  const lineups = { 1: { starters: { QB: 'A', RB1: 'B' }, ir: [] }, 2: { starters: { QB: 'C' }, ir: [] } }
  const rosters = { 1: [{ name: 'A', position: 'QB', nflTeam: 'KC' }], 2: [] }

  it('sums starter points and leaves totals null without stats', () => {
    expect(scoreLineup(lineups[1], rosters[1], { A: 20.5, B: 10.25, C: 99 }).total).toBe(30.75)
    expect(scoreLineup(lineups[1], rosters[1], null).total).toBeNull()
  })

  it('snapshots finished weeks only, and stored results override live scoring', () => {
    const seasonPoints = { currentWeek: 2, weeks: { 1: { A: 10, C: 5 }, 2: { A: 1, C: 50 } } }
    const added = buildMissingResults({ teamIds: [1, 2], results: {}, lineups, rosters, seasonPoints })
    expect(Object.keys(added)).toEqual(['1'])
    expect(added[1][1].total).toBe(10)
    const changed = { ...lineups, 1: { starters: {}, ir: [] } }
    expect(getTeamWeek({ week: 1, teamId: 1, results: added, lineups: changed, rosters, seasonPoints }).total).toBe(10)
    expect(buildMissingResults({ teamIds: [1, 2], results: added, lineups, rosters, seasonPoints })).toBeNull()
  })

  it('keeps stored results separate per season', () => {
    const all = { 2026: { 1: { 1: { total: 10 } } } }
    expect(resultsForSeason(all, 2026)[1][1].total).toBe(10)
    expect(resultsForSeason(all, 2027)).toEqual({})
    expect(resultsForSeason(all, undefined)[1][1].total).toBe(10)
    expect(resultsForSeason({}, undefined)).toEqual({})
  })

  it('ranks by record, then points for, counting only final weeks', () => {
    const schedule = generateSchedule([1, 2, 3, 4], 3)
    const scores = { 1: 100, 2: 90, 3: 80, 4: 70 }
    const standings = computeStandings([1, 2, 3, 4], schedule, (_w, id) => scores[id], (w) => w <= 2)
    expect(standings.map((r) => r.teamId)).toEqual([1, 2, 3, 4])
    expect(standings[0]).toMatchObject({ wins: 2, losses: 0, streak: 'W2', pointsFor: 200, rank: 1 })
    expect(standings.reduce((s, r) => s + r.wins, 0)).toBe(4)
  })
})
