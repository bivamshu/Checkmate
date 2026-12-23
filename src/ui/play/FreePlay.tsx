import { useCallback, useState } from 'react'
import { opposite, type Color } from '../../core/chess/types'
import { STOCKFISH_LEVELS } from '../../core/engine/StockfishOpponent'
import type { GameRecord } from '../../core/save/schema'
import type { SaveStore } from '../../core/save/SaveStore'
import { updateSave } from '../../core/save/updateSave'
import { ChessGame } from './ChessGame'

export function FreePlay({ store }: { store: SaveStore }) {
  const [game, setGame] = useState({ number: 0, level: STOCKFISH_LEVELS[0], human: 'w' as Color })
  const start = (change: Partial<typeof game> = {}) => setGame((g) => ({ ...g, ...change, number: g.number + 1 }))
  const record = useCallback((g: GameRecord) => updateSave(store, (s) => void s.career.games.push(g)), [store])
  const opponentName = `Stockfish (${game.level.label})`

  return (
    <>
      <p className="subtitle">Sam vs {opponentName}</p>
      <ChessGame
        key={game.number}
        level={game.level}
        human={game.human}
        opponentName={opponentName}
        eventName="Casual game"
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
        actions={
          <>
            <button onClick={() => start()}>New game</button>
            <button onClick={() => start({ human: opposite(game.human) })}>Switch sides</button>
          </>
        }
      />
    </>
  )
}
