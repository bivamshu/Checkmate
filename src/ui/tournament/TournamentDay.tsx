import { useEffect, useMemo, useState } from 'react'
import { half, opponentOf, playoffWith, rest, stakes, tidy } from '../../core/career/day'
import type { LiveBoard } from '../../core/career/room'
import { tallies, total } from '../../core/career/career'
import { askForBye, chance, finishRound, isFinished, SAM, samsGame, standings } from '../../core/career/tournament'
import { matchFromPgn } from '../../core/chess/ChessMatch'
import { loadEvents, loadPeople, loadWorld } from '../../core/content/loadContent'
import { current, stepAt } from '../../core/content/ranges'
import type { SaveStore } from '../../core/save/SaveStore'
import type { GameRecord, SaveData, TournamentState } from '../../core/save/schema'
import { readSave, updateSave } from '../../core/save/updateSave'
import { clubRating, ratingAfter } from '../../core/story/runtime'
import { periodOf } from '../../core/town/town'
import { Portrait } from '../art/Portrait'
import { moodOf } from '../art/places'
import { Scenery } from '../art/Scenery'
import { CharacterGame } from '../play/CharacterGame'
import { playSound, setMood } from '../sound/audio'
import { Prose } from '../story/Prose'
import { Break } from './Break'
import { PrizeGiving } from './PrizeGiving'
import { gameKey } from './gameKey'
import { Round } from './Round'
import { Chart, Pairings } from './Wall'
import './tournament.css'

interface TournamentDayProps {
  store: SaveStore
  /** The day is over. The change ends the tournament in the save. */
  onDone: (story: string, edit: (s: SaveData) => void) => void
}

/** A whole tournament, from the form at the door to the prizes. Everything is in the save, so it can be left at any time. */
export function TournamentDay({ store, onDone }: TournamentDayProps) {
  const [save, setSave] = useState(() => readSave(store))
  const [t, setT] = useState(save.career.tournament!)
  const [notice, setNotice] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  const people = loadPeople()
  const { characters, locations } = loadWorld()
  const event = loadEvents().find((e) => e.id === t.eventId)!
  const period = periodOf(save)
  const venue = event.venue ?? event.place
  const own = samsGame(t)
  const opponent = opponentOf(t)
  const round = t.rounds.length
  const [name] = useState(() => (id: string) => characters[id])
  // Once he has finished his game, there's only the room to go back to.
  const [atBoard, setAtBoard] = useState(() => t.stage === 'wall' && !!own?.black && own.result !== '*')
  const record = useMemo(() => (opponent ? tallies(save.career.games, characters).get(opponent) : undefined), [save, opponent, characters])

  useEffect(() => {
    setMood(moodOf(venue))
    return () => setMood('none')
  }, [venue])

  function change(next: TournamentState, edit?: (s: SaveData) => void): string | null {
    const message = updateSave(store, (s) => {
      edit?.(s)
      s.career.tournament = next
    })
    setNotice(message)
    setT(next)
    setSave(readSave(store))
    return message
  }

  const moves = (g: GameRecord) => matchFromPgn(g.pgn)?.history.map((m) => m.san) ?? []
  /** Having played somebody is as good as an introduction. */
  const meet = (s: SaveData, id: string) => {
    const by = people[id].metBy
    if (by?.startsWith('met.')) s.story.flags[by] = true
  }

  function recordRound(g: GameRecord) {
    const result = g.result as '1-0' | '0-1' | '1/2-1/2'
    const them = opponent!
    const rounds = [...t.rounds.slice(0, -1), t.rounds.at(-1)!.map((x) => (x === own ? { ...x, result } : x))]
    const games = [...t.games, { round, white: own!.white, black: own!.black!, moves: moves(g), result }]
    return change({ ...t, rounds, games }, (s) => {
      const mine = clubRating(s.story)
      const won = (result === '1-0') === (own!.white === SAM)
      const theirs = t.players.find((p) => p.id === them)!.rating
      const after = event.rated && mine !== null ? ratingAfter(mine, theirs, result === '1/2-1/2' ? 'draw' : won ? 'win' : 'loss') : null
      if (after !== null) s.story.flags['club.rating'] = after
      s.career.games.push({ ...g, tournamentId: event.id, rating: after === null ? undefined : { kind: 'club', after } })
      meet(s, them)
    })
  }

  function recordFriendly(g: GameRecord) {
    return change(t, (s) => {
      s.career.games.push({ ...g, tournamentId: event.id })
      if (g.opponentId) meet(s, g.opponentId)
    })
  }

  function closeRound(boards: LiveBoard[]) {
    const results = new Map(boards.map((b) => [b.white, b.result]))
    const games = boards.filter((b) => b.result !== '*').map((b) => ({ round, white: b.white, black: b.black, moves: b.moves, result: b.result, how: b.how }))
    const next = { ...finishRound(t, own?.result ?? '1/2-1/2', event.rounds, chance(t.seed, 'rest', round), results), games: [...t.games, ...games] }
    setAtBoard(false)
    if (!isFinished(next, event.rounds)) change(rest(next, event.interval))
    else change({ ...next, stage: playoffWith(next, event) ? 'playoff' : 'prizes' })
  }

  const noticeLine = notice && <p className="notice">{notice}</p>

  if (t.stage === 'arrive') {
    const late = event.rounds >= 5 && event.minutes >= 10
    return (
      <div className="screen">
        <Scenery location={venue} />
        <h2>{event.title}</h2>
        <p className="subtitle">
          {locations[venue]}. {event.rounds === 1 ? 'One game' : `${event.rounds} rounds`}, {event.minutes} minutes each.
        </p>
        {noticeLine}
        <p className="prose">
          <Prose text={current(event.arrive, period)?.text ?? event.text} />
        </p>
        {t.teams ? (
          <section>
            <h3>The teams</h3>
            <ol className="sheet">
              {t.teams[0].map((id, i) => (
                <li key={id} className={id === SAM ? 'me' : ''}>
                  <span>{i + 1}</span>
                  <span>{name(id)}</span>
                  <span>{name(t.teams![1][i])}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : (
          <>
            <section>
              <h3>Who’s here</h3>
              <ul className="crowd">
                {t.players.filter((p) => p.id !== SAM).map((p) => (
                  <li key={p.id}>
                    <Portrait look={people[p.id].look} period={period} size={44} />
                    <span>
                      {name(p.id)} <small>{p.rating}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
            <details>
              <summary>What’s on the prize table</summary>
              <ul className="shelf">
                {Object.entries(event.prizes).map(([id, what]) => (
                  <li key={id}>
                    <Prose text={what} />
                  </li>
                ))}
              </ul>
            </details>
          </>
        )}
        {late && (
          <label className="bye">
            “Do you want a round off?” said Mr. Okoro. “It’s half a point, and you have to say now.”{' '}
            <select value={t.bye ?? ''} onChange={(e) => change(askForBye(t, e.target.value ? Number(e.target.value) : null))}>
              <option value="">No, thank you</option>
              {Array.from({ length: event.rounds - 1 }, (_, i) => (
                <option key={i} value={i + 1}>
                  Round {i + 1}
                </option>
              ))}
            </select>
          </label>
        )}
        <button className="primary" autoFocus onClick={() => change({ ...t, stage: 'wall' })}>
          {t.teams ? 'Find his board' : 'Sign the form, and find a pencil'}
        </button>
      </div>
    )
  }

  if (t.stage === 'prizes' || (t.playoff && !atBoard)) {
    return (
      <PrizeGiving
        t={t}
        event={event}
        name={name}
        onHome={(result, story) =>
          onDone(t.teams ? event.end[result.team![0] > result.team![1] ? 'won' : result.team![0] === result.team![1] ? 'placed' : 'last'] : story, (s) => {
            s.career.tournament = null
            s.career.results.push({ ...result, eventId: event.id, playedAt: new Date().toISOString() })
          })
        }
      />
    )
  }

  if (t.stage === 'playoff') {
    const them = playoffWith(t, event) ?? t.playoff!.opponent
    const human = chance(t.seed, 'playoff')() < 0.5 ? 'w' : 'b'
    if (!atBoard) {
      return (
        <div className="screen">
          <h2>One more</h2>
          <div className="speaks">
            <Portrait look={people[them].look} period={period} size={72} />
            <p className="prose">
              Sam and {name(them).replace(/^The /, 'the ')} have both got {half(standings(t)[0].score)}. There’s only one cup. Mr. Okoro found a clock, and a table, and put the table in the middle.
            </p>
          </div>
          <p className="prose">
            Sam’s got {human === 'w' ? 'White, and four minutes. He has to win. If it’s a draw, Black’s won' : 'Black, and three minutes. A draw’s enough'}. Everybody’s watching. Nobody’s got their coat on.
          </p>
          <button className="primary" autoFocus onClick={() => (playSound('bell'), setAtBoard(true))}>
            Sit down
          </button>
        </div>
      )
    }
    return (
      <CharacterGame
        id={them}
        name={name(them)}
        person={people[them]}
        period={period}
        human={human}
        store={store}
        eventName={`${event.title}, play-off`}
        clock={human === 'w' ? { player: 240, opponent: 180 } : { player: 180, opponent: 240 }}
        serious
        keepAs={`event:${t.id}:playoff`}
        onRecord={(g) => {
          const won = g.result === '1/2-1/2' ? human === 'b' : (g.result === '1-0') === (human === 'w')
          return change({ ...t, playoff: { opponent: them, result: won ? '1-0' : '0-1' } }, (s) => void s.career.games.push({ ...g, tournamentId: event.id }))
        }}
        afterGame={() => (
          <button className="primary" autoFocus onClick={() => change({ ...t, stage: 'prizes' })}>
            Stand up
          </button>
        )}
      />
    )
  }

  if (t.stage === 'break') return <Break t={t} event={event} store={store} people={people} period={period} name={name} onChange={change} onRecord={recordFriendly} />

  if (atBoard) {
    return (
      <Round
        key={round}
        t={t}
        event={event}
        store={store}
        people={people}
        period={period}
        name={name}
        rating={event.rated ? clubRating(save.story) : null}
        onRecord={recordRound}
        onOver={closeRound}
      />
    )
  }

  const started = !!store.games.get(gameKey(t))
  const board = t.rounds.at(-1)!.indexOf(own!) + 1
  return (
    <div className="screen">
      <h2>{event.title}</h2>
      <p className="subtitle">{t.teams ? `Board ${board}` : `Round ${round} of ${event.rounds}`}</p>
      {noticeLine}
      {round === 1 && !t.teams && <p className="prose">The list went up. People walked at it without running. You could tell who’d been before, because they started at the top and worked down, and didn’t breathe in between.</p>}
      <Pairings t={t} name={name} slowly />
      {opponent && (
        <article className="visitor">
          <Portrait look={people[opponent].look} period={period} size={72} />
          <div>
            <strong>
              Board {board}: {name(opponent)}, {stepAt(people[opponent].rating, period)}
            </strong>
            <p className="dim">
              Sam’s got {own!.white === SAM ? 'White' : 'Black'}. {record && total(record) > 0 ? `He’s won ${record.win}, drawn ${record.draw} and lost ${record.loss} against them.` : 'They’ve never played.'}
            </p>
            <p className="prose">
              <Prose text={people[opponent].notes.findLast((n) => n.after <= period)?.text ?? ''} />
            </p>
          </div>
        </article>
      )}
      {!t.teams && (
        <p className="prose">
          <Prose text={tidy(stakes(t, event, name))} />
        </p>
      )}
      {(t.ready.guards > 0 || t.ready.hints > 0 || t.ready.scouted) && (
        <ul className="dim">
          {t.ready.guards > 0 && <li>He’s eaten. His hand will stop once, before a bad mistake.</li>}
          {t.ready.hints > 0 && <li>{t.ready.hints === 1 ? 'He’s got one more hint than usual.' : `He’s got ${t.ready.hints} more hints than usual.`}</li>}
          {t.ready.scouted && <li>He’s asked about them.</li>}
        </ul>
      )}
      <div className="choices">
        <button className="primary" autoFocus onClick={() => setAtBoard(true)}>
          {started ? 'Go back to his board' : opponent ? 'Sit down' : 'Go for a walk round the room'}
        </button>
        {!started && !leaving && <button onClick={() => setLeaving(true)}>Go home early</button>}
      </div>
      {leaving && (
        <div className="offer">
          <p>“You can,” said Mr. Okoro. “People do. I’d have to cross you out, in pencil.” It won’t go in the red book, and the games he’s played still count.</p>
          <div className="choices">
            <button
              onClick={() =>
                onDone('He went home early. It was still light. He wondered who was winning.', (s) => {
                  s.career.tournament = null
                })
              }
            >
              Go home
            </button>
            <button onClick={() => setLeaving(false)}>Stay</button>
          </div>
        </div>
      )}
      {round > 1 && <Chart t={t} table={standings(t)} name={name} />}
    </div>
  )
}
