import { Trophy } from 'lucide-react'
import { REGULAR_SEASON_WEEKS } from './matchupLogic'

export default function StandingsPage({ teams, standings, seasonPoints, pointsError, userTeamId }) {
  const weeksPlayed = Math.max(0, ...standings.map((r) => r.played))
  const teamById = (id) => teams.find((t) => t.id === id)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">Standings</h2>
        <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-gray-100 text-gray-600 border-gray-200">
          {weeksPlayed} of {REGULAR_SEASON_WEEKS} weeks final
        </span>
      </div>

      {pointsError && !seasonPoints && (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Scores could not be loaded right now, so records may be out of date.
        </p>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <table data-testid="standings-table" className="w-full text-sm">
          <thead>
            <tr className="text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100 bg-gray-50/60">
              <th className="py-3 pl-4 pr-2 text-left w-10">#</th>
              <th className="py-3 px-2 text-left">Team</th>
              <th className="py-3 px-2 text-center">Record</th>
              <th className="py-3 px-2 text-right">Win %</th>
              <th className="py-3 px-2 text-right">PF</th>
              <th className="py-3 px-2 text-right">PA</th>
              <th className="py-3 px-2 text-right">Diff</th>
              <th className="py-3 pl-2 pr-4 text-right">Streak</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {standings.map((r) => {
              const team = teamById(r.teamId)
              const diff = r.pointsFor - r.pointsAgainst
              return (
                <tr key={r.teamId} className={r.teamId === userTeamId ? 'bg-amber-50/60' : ''}>
                  <td className="py-3 pl-4 pr-2 font-black text-gray-400 tabular-nums">
                    {r.rank === 1 && r.played > 0 ? <Trophy size={16} className="text-amber-500" /> : r.rank}
                  </td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2 min-w-[180px]">
                      <div className={`p-1.5 rounded-full ${team.bg} ${team.color}`}>
                        <team.icon size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-gray-900 leading-tight truncate">{team.name}</div>
                        <div className="text-xs text-gray-500 truncate">{team.owner}</div>
                      </div>
                      {r.teamId === userTeamId && (
                        <span className="px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-amber-500 text-white">You</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center font-bold text-gray-900 tabular-nums whitespace-nowrap">
                    {r.wins}-{r.losses}{r.ties > 0 ? `-${r.ties}` : ''}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-gray-700">{r.played ? r.pct.toFixed(3).replace(/^0/, '') : '-'}</td>
                  <td className="py-3 px-2 text-right tabular-nums text-gray-700">{r.pointsFor.toFixed(2)}</td>
                  <td className="py-3 px-2 text-right tabular-nums text-gray-700">{r.pointsAgainst.toFixed(2)}</td>
                  <td className={`py-3 px-2 text-right tabular-nums font-medium ${diff > 0 ? 'text-green-700' : diff < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                    {diff > 0 ? '+' : ''}{diff.toFixed(2)}
                  </td>
                  <td className={`py-3 pl-2 pr-4 text-right font-bold tabular-nums ${r.streak.startsWith('W') ? 'text-green-700' : r.streak.startsWith('L') ? 'text-red-600' : 'text-gray-400'}`}>
                    {r.streak}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-500">Ranked by record, then points for. Only finished weeks count.</p>
    </div>
  )
}
