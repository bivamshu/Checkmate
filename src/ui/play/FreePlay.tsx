import { useCallback, useState } from 'react'
import { opposite, type Color } from '../../core/chess/types'
import { loadPeople, loadWorld } from '../../core/content/loadContent'
import { stepAt } from '../../core/content/ranges'
import { STOCKFISH_LEVELS } from '../../core/engine/StockfishOpponent'
import { hasMet } from '../../core/people/people'
import type { GameRecord } from '../../core/save/schema'
import type { SaveStore } from '../../core/save/SaveStore'
import { readSave, updateSave } from '../../core/save/updateSave'
import { periodOf } from '../../core/town/town'
import { Portrait } from '../art/Portrait'
import { CharacterGame } from './CharacterGame'
import { ChessGame } from './ChessGame'

const ENGINE = 'engine'

export function FreePlay({ store }: { store: SaveStore }) {
  const [{ period, flags }] = useState(() => {
    const save = readSave(store)
    return { period: periodOf(save), flags: save.story.flags }
  })
  const people = loadPeople()
  const { characters } = loadWorld()
  const met = Object.keys(people).filter((id) => hasMet(people[id], period, flags))
  const [who, setWho] = useState<string | null>(null)
  const [game, setGame] = useState({ number: 0, level: STOCKFISH_LEVELS[0], human: 'w' as Color })
  const start = (change: Partial<typeof game> = {}) => setGame((g) => ({ ...g, ...change, number: g.number + 1 }))
  const record = useCallback((g: GameRecord) => updateSave(store, (s) => void s.career.games.push(g)), [store])

  if (!who) {
    return (
      <div className="screen">
        <h2>Play somebody</h2>
        <p className="subtitle">Games here are only for fun. People turn up as you meet them in the story.</p>
        <ul className="cards">
          {met.map((id) => (
            <li key={id}>
              <button className="card" onClick={() => setWho(id)}>
                <Portrait look={people[id].look} period={period} />
                <span>
                  <strong>{characters[id]}</strong>
                  <small>About {stepAt(people[id].rating, period)}</small>
                </span>
              </button>
            </li>
          ))}
          <li>
            <button className="card" onClick={() => setWho(ENGINE)}>
              <span className="chip" aria-hidden="true">♚</span>
              <span>
                <strong>The computer</strong>
                <small>Beginner to master</small>
              </span>
            </button>
          </li>
        </ul>
      </div>
    )
  }

  const actions = (
    <>
      <button onClick={() => start()}>New game</button>
      <button onClick={() => start({ human: opposite(game.human) })}>Switch sides</button>
      <button onClick={() => setWho(null)}>Somebody else</button>
    </>
  )
  if (who !== ENGINE) {
    return (
      <CharacterGame
        key={game.number}
        id={who}
        name={characters[who]}
        person={people[who]}
        period={period}
        human={game.human}
        store={store}
        eventName="Friendly game"
        onRecord={record}
        actions={actions}
      />
    )
  }
  const opponentName = `Stockfish (${game.level.label})`
  return (
    <ChessGame
      key={game.number}
      level={game.level}
      human={game.human}
      opponentName={opponentName}
      eventName="Casual game"
      hints={Infinity}
      casual
      onRecord={record}
      settings={
        <label className="level">
          Difficulty (starts a new game)
          <select
            value={game.level.id}
            onChange={(e) => {
              const level = STOCKFISH_LEVELS.find((l) => l.id === e.target.value)
              if (level) start({ level })
            }}
          >
            {STOCKFISH_LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      }
      actions={actions}
    />
  )
}
