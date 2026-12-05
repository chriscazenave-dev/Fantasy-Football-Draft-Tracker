import { useState } from 'react'
import { SLOT_LABELS } from './lineupData'
import { REGULAR_SEASON_WEEKS, weekStatus, gameOutcome } from './matchupLogic'

const STATUS_STYLES = {
  final: 'bg-gray-100 text-gray-600 border-gray-200',
  live: 'bg-green-50 text-green-700 border-green-200',
  upcoming: 'bg-blue-50 text-blue-700 border-blue-200',
}
const STATUS_LABELS = { final: 'Final', live: 'In progress', upcoming: 'Upcoming' }

const fmt = (n) => (typeof n === 'number' ? n.toFixed(2) : '-')

export default function MatchupsPage({ teams, schedule, seasonPoints, pointsError, teamWeek, userTeamId }) {
  const currentWeek = seasonPoints?.currentWeek ?? null
  const [week, setWeek] = useState(null)
  const [selected, setSelected] = useState(null) // home team id of the open matchup

  const defaultWeek = currentWeek == null ? 1 : Math.min(Math.max(currentWeek, 1), REGULAR_SEASON_WEEKS)
  const activeWeek = week ?? defaultWeek
  const games = schedule.find((w) => w.week === activeWeek)?.games ?? []
  const status = weekStatus(activeWeek, currentWeek)
  const teamById = (id) => teams.find((t) => t.id === id)

  const userGame = games.find((g) => g.home === userTeamId || g.away === userTeamId)
  const game = games.find((g) => g.home === selected) ?? userGame ?? games[0]

  const TeamLine = ({ team, total, won, lost, isUser }) => (
    <div className={`flex items-center gap-2 ${lost ? 'opacity-50' : ''}`}>
      <div className={`p-1.5 rounded-full ${team.bg} ${team.color}`}>
        <team.icon size={14} />
      </div>
      <span className={`flex-1 min-w-0 truncate text-sm ${won ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
        {team.name}
      </span>
      {isUser && <span className="px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-amber-500 text-white">You</span>}
      {won && <span className="px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-green-600 text-white">W</span>}
      <span className={`w-16 text-right text-sm tabular-nums ${won ? 'font-bold text-gray-900' : 'text-gray-600'}`}>{fmt(total)}</span>
    </div>
  )

  const renderDetail = () => {
    if (!game) return null
    const home = teamById(game.home)
    const away = teamById(game.away)
    const h = teamWeek(activeWeek, game.home)
    const a = teamWeek(activeWeek, game.away)
    const outcome = status === 'final' ? gameOutcome(h.total, a.total) : null
    const Header = ({ team, total, won, align }) => (
      <div className={`flex-1 min-w-0 flex flex-col ${align === 'right' ? 'items-end text-right' : 'items-start'}`}>
        <div className={`flex items-center gap-2 max-w-full ${align === 'right' ? 'flex-row-reverse' : ''}`}>
          <div className={`p-2 rounded-full flex-shrink-0 ${team.bg} ${team.color}`}>
            <team.icon size={18} />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-gray-900 leading-tight truncate">{team.name}</div>
            <div className="text-xs text-gray-500 truncate">{team.owner}</div>
          </div>
        </div>
        <div className={`mt-2 text-3xl font-black tabular-nums ${won ? 'text-green-700' : 'text-gray-900'}`}>{fmt(total)}</div>
        {won && <span className="text-[10px] font-black uppercase tracking-wider text-green-700">Winner</span>}
      </div>
    )
    const Player = ({ s, align }) => (
      <div className={`flex-1 min-w-0 flex items-center gap-2 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
        <div className="flex-1 min-w-0">
          {s.name ? (
            <>
              <div className="text-sm font-medium text-gray-900 truncate">{s.name}</div>
              <div className="text-xs text-gray-500">{[s.position, s.nflTeam].filter(Boolean).join(' · ')}</div>
            </>
          ) : (
            <div className="text-sm italic text-gray-400">Empty</div>
          )}
        </div>
        <span className={`text-sm font-semibold tabular-nums ${s.pts != null ? 'text-gray-800' : 'text-gray-300'}`}>
          {s.pts != null ? s.pts.toFixed(2) : '-'}
        </span>
      </div>
    )
    return (
      <div data-testid="matchup-detail" className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 md:p-5 border-b border-gray-100 bg-gray-50/60 flex items-start gap-3">
          <Header team={home} total={h.total} won={outcome === 'home'} />
          <div className="pt-3 text-xs font-black uppercase tracking-wider text-gray-400">vs</div>
          <Header team={away} total={a.total} won={outcome === 'away'} align="right" />
        </div>
        <div className="p-3 md:p-4 divide-y divide-gray-50">
          {h.starters.map((s, i) => (
            <div key={s.slot} className="flex items-center gap-2 md:gap-3 py-2">
              <Player s={s} />
              <span className="w-12 flex-shrink-0 text-center text-[10px] font-black uppercase tracking-wide text-gray-400">
                {SLOT_LABELS[s.slot]}
              </span>
              <Player s={a.starters[i]} align="right" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">Matchups</h2>
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${STATUS_STYLES[status]}`}>
          Week {activeWeek} · {STATUS_LABELS[status]}
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {schedule.map(({ week: w }) => (
          <button
            key={w}
            onClick={() => {
              setWeek(w)
              setSelected(null)
            }}
            className={`flex-shrink-0 px-3.5 py-2 rounded-xl border text-sm font-medium transition-all ${
              activeWeek === w
                ? 'bg-black text-white border-black shadow-md'
                : w === currentWeek
                  ? 'bg-green-50 text-green-700 border-green-200 hover:border-green-400'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
            }`}
          >
            Wk {w}
          </button>
        ))}
      </div>

      {pointsError && !seasonPoints && (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Scores could not be loaded right now. The schedule and lineups are still shown.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {games.map((g) => {
          const h = teamWeek(activeWeek, g.home)
          const a = teamWeek(activeWeek, g.away)
          const outcome = status === 'final' ? gameOutcome(h.total, a.total) : null
          const isOpen = game === g
          return (
            <button
              key={g.home}
              data-testid="matchup-card"
              onClick={() => setSelected(g.home)}
              className={`text-left p-3 rounded-2xl border bg-white space-y-2 transition-all ${
                isOpen ? 'border-black shadow-md' : 'border-gray-200 hover:border-gray-400'
              }`}
            >
              <TeamLine team={teamById(g.home)} total={h.total} won={outcome === 'home'} lost={outcome === 'away'} isUser={g.home === userTeamId} />
              <TeamLine team={teamById(g.away)} total={a.total} won={outcome === 'away'} lost={outcome === 'home'} isUser={g.away === userTeamId} />
            </button>
          )
        })}
      </div>

      {renderDetail()}

      {status !== 'final' && (
        <p className="text-xs text-gray-500">
          {status === 'live'
            ? 'Scores update every minute and use the lineups set on the Rosters tab. The result locks when the week ends.'
            : 'Lineups shown are the ones currently set on the Rosters tab.'}
        </p>
      )}
    </div>
  )
}
