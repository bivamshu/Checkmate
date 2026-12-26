import { useState } from 'react'
import { finishRound, isFinished, SAM, samsGame, standings } from '../../core/career/tournament'
import { loadEvents, loadPeople, loadWorld } from '../../core/content/loadContent'
import type { SaveData } from '../../core/save/schema'
import type { SaveStore } from '../../core/save/SaveStore'
import { readSave, updateSave } from '../../core/save/updateSave'
import { clubRating, ratingAfter } from '../../core/story/runtime'
import { periodOf } from '../../core/town/town'
import { CharacterGame } from '../play/CharacterGame'

const half = (n: number) => `${Math.floor(n) || (n % 1 ? '' : 0)}${n % 1 ? '½' : ''}`

interface TournamentScreenProps {
  store: SaveStore
  /** Between rounds: come back later. */
  onLeave: () => void
  onDone: () => void
}

/** The club tournament in the save: standings, then Sam's next game, until the last round. */
export function TournamentScreen({ store, onLeave, onDone }: TournamentScreenProps) {
  const [save, setSave] = useState(() => readSave(store))
  const [playing, setPlaying] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const { characters } = loadWorld()
  const people = loadPeople()
  const [t, setT] = useState(save.career.tournament!)
  const event = loadEvents().find((e) => e.id === t.eventId)!
  const over = isFinished(t, event.rounds)
  const game = samsGame(t)
  const table = standings(t)
  const mine = table.find((r) => r.id === SAM)!
  const name = (id: string | null) => (id === null ? 'nobody' : characters[id])
  const club = clubRating(save.story)

  function finish(edit: (s: SaveData) => void) {
    const message = updateSave(store, edit)
    if (message) setNotice(message)
    const next = readSave(store)
    setSave(next)
    return message
  }

  /** Stores a finished round, and the final place after the last one. */
  function storeRound(s: SaveData, result: '1-0' | '0-1' | '1/2-1/2') {
    const next = finishRound(t, result, event.rounds)
    if (isFinished(next, event.rounds)) {
      const row = standings(next).find((r) => r.id === SAM)!
      s.career.tournament = null
      s.career.results.push({ eventId: event.id, playedAt: new Date().toISOString(), place: row.place, of: next.players.length, score: row.score })
    } else s.career.tournament = next
    setT(next)
  }

  if (playing && game?.black) {
    const human = game.white === SAM ? 'w' : 'b'
    const opponent = human === 'w' ? game.black : game.white
    const rating = t.players.find((p) => p.id === opponent)!.rating
    return (
      <CharacterGame
        id={opponent}
        name={characters[opponent]}
        person={people[opponent]}
        period={periodOf(save)}
        human={human}
        store={store}
        eventName={`${event.title}, round ${t.rounds.length}`}
        clock={{ player: event.minutes * 60, opponent: event.minutes * 60 }}
        serious
        onRecord={(g) =>
          finish((s) => {
            const result = g.result as '1-0' | '0-1' | '1/2-1/2'
            const mineNow = clubRating(s.story)
            const won = (result === '1-0') === (human === 'w')
            const after = mineNow === null ? null : ratingAfter(mineNow, rating, result === '1/2-1/2' ? 'draw' : won ? 'win' : 'loss')
            if (after !== null) s.story.flags['club.rating'] = after
            s.career.games.push({ ...g, tournamentId: event.id, rating: after === null ? undefined : { kind: 'club', after } })
            storeRound(s, result)
          })
        }
        afterGame={() => (
          <>
            {club !== null && <p className="rating-change">Rating: {club}</p>}
            <button className="primary" autoFocus onClick={() => setPlaying(false)}>
              Look at the wall
            </button>
          </>
        )}
      />
    )
  }

  return (
    <div className="screen">
      <h2>{event.title}</h2>
      <p className="subtitle">{over ? 'Finished' : `Round ${t.rounds.length} of ${event.rounds}`}</p>
      {notice && <p className="notice">{notice}</p>}
      <table className="standings">
        <thead>
          <tr>
            <th scope="col">Place</th>
            <th scope="col">Name</th>
            <th scope="col">Rating</th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {table.map((r) => (
            <tr key={r.id} className={r.id === SAM ? 'me' : ''}>
              <td>{r.place}</td>
              <td>{name(r.id)}</td>
              <td>{r.rating}</td>
              <td>{half(r.score)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {over ? (
        <>
          <p className="prose">
            {mine.place === 1
              ? 'Mr. Okoro rang the bell for him. He rang it twice.'
              : mine.place === t.players.length
                ? '“Somebody has to hold the wall up,” said Mr. Okoro, very kindly.'
                : 'People walked at the list without running.'}
          </p>
          <button className="primary" autoFocus onClick={onDone}>
            Go home
          </button>
        </>
      ) : (
        <>
          <h3>This round</h3>
          <ul className="pairings">
            {t.rounds.at(-1)!.map((g) => (
              <li key={g.white} className={g === game ? 'me' : ''}>
                {g.black === null ? `${name(g.white)} has a free point` : `${name(g.white)} v ${name(g.black)}`}
              </li>
            ))}
          </ul>
          <div className="choices">
            {game?.black ? (
              <button className="primary" autoFocus onClick={() => setPlaying(true)}>
                Sit down
              </button>
            ) : (
              <button className="primary" autoFocus onClick={() => finish((s) => storeRound(s, '1-0'))}>
                Have a biscuit, and wait
              </button>
            )}
            <button onClick={onLeave}>Come back later</button>
          </div>
        </>
      )}
    </div>
  )
}
