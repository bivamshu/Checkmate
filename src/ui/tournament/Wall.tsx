import { half } from '../../core/career/day'
import { SAM, type Standing } from '../../core/career/tournament'
import type { TournamentState } from '../../core/save/schema'

type Name = (id: string) => string

/** The wall chart: who has played whom, and how it went. */
export function Chart({ t, table, name }: { t: TournamentState; table: Standing[]; name: Name }) {
  const placeOf = new Map(table.map((r, i) => [r.id, i + 1]))
  const played = t.rounds.filter((r) => r.some((g) => g.result !== '*'))
  const cell = (id: string, round: TournamentState['rounds'][number]) => {
    const g = round.find((x) => x.white === id || x.black === id)
    if (!g || g.result === '*') return ['', 'Not finished']
    if (g.black === null) return [g.result === '1/2-1/2' ? '½' : '+', 'Sat out']
    const white = g.white === id
    const them = white ? g.black : g.white
    const mark = g.result === '1/2-1/2' ? '½' : (g.result === '1-0') === white ? '1' : '0'
    return [`${mark} v ${placeOf.get(them)}`, `Round against ${name(them)}`]
  }
  return (
    <div className="chart">
      <table className="standings">
        <thead>
          <tr>
            <th scope="col">
              <abbr title="Place">#</abbr>
            </th>
            <th scope="col">Name</th>
            <th scope="col">Rating</th>
            {played.map((_, i) => (
              <th key={i} scope="col">
                R{i + 1}
              </th>
            ))}
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {table.map((r, i) => (
            <tr key={r.id} className={r.id === SAM ? 'me' : ''}>
              <td>{i + 1}</td>
              <td>{name(r.id)}</td>
              <td>{r.rating}</td>
              {played.map((round, n) => {
                const [mark, title] = cell(r.id, round)
                return (
                  <td key={n} title={title}>
                    {mark}
                  </td>
                )
              })}
              <td>{half(r.score)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The sheet of paper everybody walks at without running. Top board first. */
export function Pairings({ t, name, slowly }: { t: TournamentState; name: Name; slowly?: boolean }) {
  return (
    <ol className={`sheet ${slowly ? 'slowly' : ''}`}>
      {t.rounds.at(-1)!.map((g, i) => (
        <li key={g.white} className={g.white === SAM || g.black === SAM ? 'me' : ''} style={{ animationDelay: `${i * 0.12}s` }}>
          <span>{g.black === null ? '–' : i + 1}</span>
          <span>{name(g.white)}</span>
          <span>{g.black === null ? (g.result === '1/2-1/2' ? 'half a point, by request' : 'a free point') : name(g.black)}</span>
        </li>
      ))}
    </ol>
  )
}
