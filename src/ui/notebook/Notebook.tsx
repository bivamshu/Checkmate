import { useMemo, useState } from 'react'
import { achievements, colorOf, resultOf, tallies, total } from '../../core/career/career'
import { half } from '../../core/career/day'
import { lessonsFrom, loadCatalog, loadEvents, loadPeople, loadRecaps, loadWorld } from '../../core/content/loadContent'
import { stepAt } from '../../core/content/ranges'
import { hasMet } from '../../core/people/people'
import type { GameRecord } from '../../core/save/schema'
import type { SaveStore } from '../../core/save/SaveStore'
import { readSave } from '../../core/save/updateSave'
import { clubRating } from '../../core/story/runtime'
import { periodOf } from '../../core/town/town'
import { Portrait } from '../art/Portrait'
import { Prose } from '../story/Prose'
import { KnownFacts } from './KnownFacts'
import { Review } from './Review'

const TABS = ['Lessons', 'People', 'Games', 'Career', 'Story so far'] as const
type Tab = (typeof TABS)[number]
const RESULT = { win: 'Won', draw: 'Drew', loss: 'Lost' }

export function Notebook({ store }: { store: SaveStore }) {
  const [save] = useState(() => readSave(store))
  const [tab, setTab] = useState<Tab>('Lessons')
  const [game, setGame] = useState<GameRecord | null>(null)
  const period = periodOf(save)
  const people = loadPeople()
  const { characters } = loadWorld()
  const names = useMemo(() => {
    const s = new Set(Object.values(characters))
    s.delete('Sam')
    return s
  }, [characters])

  if (game) return <Review game={game} color={colorOf(game, names)} onBack={() => setGame(null)} />

  return (
    <div className="screen">
      <h2>The red book</h2>
      <nav className="tabs" aria-label="Pages">
        {TABS.map((t) => (
          <button key={t} aria-current={t === tab ? 'page' : undefined} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>

      {tab === 'Lessons' && <Lessons lessons={lessonsFrom(save.story.completedEpisodes)} />}

      {tab === 'People' && (
        <div className="stack">
          {period === 0 && <p>He hasn’t met anybody yet.</p>}
          {Object.entries(people)
            .filter(([, p]) => hasMet(p, period, save.story.flags))
            .map(([id, p]) => (
              <section key={id} className="panel person">
                <header>
                  <Portrait look={p.look} period={period} />
                  <div>
                    <h3>{characters[id]}</h3>
                    <p className="dim">About {stepAt(p.rating, period)}</p>
                  </div>
                </header>
                {p.notes
                  .filter((n) => n.after <= period)
                  .slice(0, -1)
                  .map((n) => (
                    <p key={n.after}>
                      <Prose text={n.text} />
                    </p>
                  ))}
                <KnownFacts id={id} person={p} period={period} store={store} open />
              </section>
            ))}
        </div>
      )}

      {tab === 'Games' && (
        <>
          {save.career.games.length === 0 && <p>There aren’t any yet. Every game he finishes is written down here.</p>}
          <ul className="games">
            {[...save.career.games].reverse().map((g) => {
              const color = colorOf(g, names)
              return (
                <li key={g.id}>
                  <button onClick={() => setGame(g)}>
                    <strong>{RESULT[resultOf(g, color)]}</strong>
                    <span>against {color === 'w' ? g.black : g.white}</span>
                    <small>
                      {/\[Event "([^"]*)"\]/.exec(g.pgn)?.[1]}
                      {g.rating && `, rating ${g.rating.after}`}
                    </small>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {tab === 'Career' && <Career store={store} />}

      {tab === 'Story so far' && (
        <ol className="recaps">
          {period === 0 && <p>It hasn’t started.</p>}
          {loadCatalog().seasons.flatMap((s) =>
            s.episodes
              .filter((e) => save.story.completedEpisodes.includes(e.id))
              .map((e) => (
                <li key={e.id}>
                  <h3>
                    {e.number}. {e.title}
                  </h3>
                  <p>
                    <Prose text={loadRecaps().get(e.id)?.recap ?? e.synopsis ?? ''} />
                  </p>
                </li>
              )),
          )}
        </ol>
      )}
    </div>
  )
}

function Lessons({ lessons }: { lessons: string[] }) {
  if (lessons.length === 0) return <p>It’s empty. It says MATHS on the front.</p>
  return (
    <ol className="lessons">
      {lessons.map((l) => (
        <li key={l}>
          <Prose text={l} />
        </li>
      ))}
    </ol>
  )
}

function Career({ store }: { store: SaveStore }) {
  const [save] = useState(() => readSave(store))
  const { characters } = loadWorld()
  const club = clubRating(save.story)
  const online = save.story.flags['online.rating']
  const best = Math.max(0, ...save.career.games.flatMap((g) => (g.rating?.kind === 'club' ? [g.rating.after] : [])))
  const byOpponent = [...tallies(save.career.games, characters)].sort((a, b) => total(b[1]) - total(a[1]))
  const all = byOpponent.reduce((n, [, t]) => ({ win: n.win + t.win, draw: n.draw + t.draw, loss: n.loss + t.loss }), { win: 0, draw: 0, loss: 0 })
  const milestones = [...loadRecaps()].filter(([id, r]) => r.milestone && save.story.completedEpisodes.includes(id))
  const feats = achievements(save, characters)
  const shelf = [...save.career.results].reverse().flatMap((r) => r.prizes)
  return (
    <>
      <dl className="figures">
        <div>
          <dt>Tournament rating</dt>
          <dd>{club ?? 'None yet'}</dd>
          {best > 0 && club !== null && best > club && <dd className="dim">Best: {best}</dd>}
        </div>
        <div>
          <dt>Online</dt>
          <dd>{typeof online === 'number' ? online : 'None yet'}</dd>
        </div>
        <div>
          <dt>Games</dt>
          <dd>{total(all)}</dd>
          <dd className="dim">
            Won {all.win}, drew {all.draw}, lost {all.loss}
          </dd>
        </div>
      </dl>
      {milestones.length > 0 && (
        <section>
          <h3>Written in pen</h3>
          <ul>
            {milestones.map(([id, r]) => (
              <li key={id}>{r.milestone}</li>
            ))}
          </ul>
        </section>
      )}
      {save.career.results.length > 0 && (
        <section>
          <h3>Tournaments</h3>
          <ul>
            {[...save.career.results].reverse().map((r) => (
              <li key={r.playedAt}>
                {loadEvents().find((e) => e.id === r.eventId)?.title}: {' '}
                {r.team ? `${half(r.team[0])}–${half(r.team[1])}` : `place ${r.place} of ${r.of}, with ${half(r.score)}`}
                {r.performance !== undefined && <span className="dim"> He played like a {r.performance}.</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {shelf.length > 0 && (
        <section>
          <h3>On the shelf</h3>
          <ul className="shelf">
            {shelf.map((p, i) => (
              <li key={i}>
                <Prose text={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {byOpponent.length > 0 && (
        <section>
          <h3>Who he’s played</h3>
          <table className="standings">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Won</th>
                <th scope="col">Drew</th>
                <th scope="col">Lost</th>
              </tr>
            </thead>
            <tbody>
              {byOpponent.map(([id, t]) => (
                <tr key={id}>
                  <td>{characters[id] ?? id}</td>
                  <td>{t.win}</td>
                  <td>{t.draw}</td>
                  <td>{t.loss}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <section>
        <h3>Things he’s done</h3>
        <ul className="feats">
          {feats.map((f) => (
            <li key={f.id} className={f.earned ? 'earned' : ''}>
              <strong>
                {f.title}
                {f.earned && ' ✓'}
              </strong>
              <span>{f.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
