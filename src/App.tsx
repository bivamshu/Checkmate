import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChessMatch } from './core/chess/ChessMatch'
import { opposite, outcomeToPgnResult, type Color, type GameOutcome, type MoveInput } from './core/chess/types'
import { STOCKFISH_LEVELS, StockfishOpponent } from './core/engine/StockfishOpponent'
import { SaveStore } from './core/save/SaveStore'
import { newSave, type GameRecord } from './core/save/schema'
import { Board } from './ui/board/Board'
import './App.css'

const PLAYER_NAME = 'Sam'

function describeOutcome(o: GameOutcome, human: Color): string {
  const side = (c: Color) => (c === 'w' ? 'White' : 'Black')
  switch (o.status) {
    case 'ongoing':
      return ''
    case 'checkmate':
      return o.winner === human ? 'Checkmate. You win!' : 'Checkmate. You lost.'
    case 'resignation':
      return o.winner === human ? `${side(opposite(o.winner))} resigned.` : 'You resigned.'
    case 'timeout':
      return `${side(opposite(o.winner))} ran out of time.`
    case 'draw':
      return `Draw by ${o.reason.replace(/-/g, ' ')}.`
  }
}

/** Adds a finished game to the player's career. Returns a message if the player should know about a problem. */
function recordGame(store: SaveStore, game: GameRecord): string | null {
  try {
    const loaded = store.load()
    const save = loaded.status === 'ok' ? loaded.data : newSave()
    save.career.games.push(game)
    store.save(save)
    if (loaded.status === 'error') {
      console.warn('Unreadable save kept aside:', loaded.message)
      return 'Your previous save could not be read, so a new one was started. The old one has been kept.'
    }
    if (loaded.status === 'ok' && loaded.recoveredFromBackup) {
      return 'Your latest save could not be read, so your progress was restored from the backup.'
    }
    return null
  } catch (err) {
    console.error(err)
    return 'This game could not be saved: browser storage is full or unavailable.'
  }
}

export default function App() {
  const store = useMemo(() => new SaveStore(window.localStorage), [])
  const [level, setLevel] = useState(STOCKFISH_LEVELS[0])
  const opponent = useMemo(() => new StockfishOpponent(level), [level])
  const [engineError, setEngineError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const [human, setHuman] = useState<Color>('w')
  const [match, setMatch] = useState(() => new ChessMatch())
  const [, setVersion] = useState(0)
  const recorded = useRef(false)
  const rerender = useCallback(() => setVersion((v) => v + 1), [])

  const outcome = match.outcome()
  const over = outcome.status !== 'ongoing'
  const opponentToMove = !over && match.turn !== human
  const thinking = opponentToMove

  // Shut down the old engine when the level changes.
  useEffect(() => () => opponent.dispose(), [opponent])

  // Let the opponent move whenever it is its turn. Aborting covers undo / new game mid-think.
  useEffect(() => {
    if (!opponentToMove) return
    const ctrl = new AbortController()
    opponent
      .chooseMove(match.fen, ctrl.signal)
      .then((mv) => {
        if (ctrl.signal.aborted) return
        match.move(mv)
        rerender()
      })
      .catch((err) => {
        if (ctrl.signal.aborted || (err as Error).name === 'AbortError') return
        console.error(err)
        setEngineError((err as Error).message)
      })
    return () => ctrl.abort()
    // match.history.length changes on every move/undo, re-arming the effect.
  }, [opponentToMove, match, opponent, rerender, match.history.length, attempt])

  // Record each finished game once in the player's career.
  useEffect(() => {
    if (!over || recorded.current) return
    recorded.current = true
    const white = human === 'w' ? PLAYER_NAME : opponent.displayName
    const black = human === 'b' ? PLAYER_NAME : opponent.displayName
    const playedAt = new Date().toISOString()
    const notice = recordGame(store, {
      id: crypto.randomUUID(),
      playedAt,
      white,
      black,
      result: outcomeToPgnResult(outcome),
      pgn: match.pgn({ Event: 'Casual game', White: white, Black: black, Date: playedAt.slice(0, 10).replace(/-/g, '.') }),
    })
    // Runs once per finished game, reporting the result of the storage write.
    // oxlint-disable-next-line react/set-state-in-effect
    if (notice) setSaveNotice(notice)
  }, [over, outcome, match, human, opponent, store])

  function startNew(side: Color = human) {
    recorded.current = false
    setEngineError(null)
    setSaveNotice(null)
    setHuman(side)
    setMatch(new ChessMatch())
  }

  function changeLevel(id: string) {
    const next = STOCKFISH_LEVELS.find((l) => l.id === id)
    if (!next) return
    setLevel(next)
    startNew()
  }

  function retryEngine() {
    setEngineError(null)
    setAttempt((n) => n + 1)
  }

  function handleMove(mv: MoveInput) {
    if (match.move(mv)) rerender()
  }

  function undo() {
    // Take back the opponent's reply too, so it is the human's turn again.
    match.undo()
    if (match.turn !== human) match.undo()
    rerender()
  }

  function resign() {
    match.resign(human)
    rerender()
  }

  const history = match.history
  const rows: [string, string | undefined][] = []
  for (let i = 0; i < history.length; i += 2) rows.push([history[i].san, history[i + 1]?.san])
  const startsBlack = history[0]?.color === 'b'

  let status: string
  if (over) status = describeOutcome(outcome, human)
  else if (engineError) status = `${engineError}.`
  else if (thinking) status = `${opponent.displayName} is thinking…`
  else status = match.inCheck ? 'Your move. You are in check!' : 'Your move.'

  return (
    <main className="app">
      <header className="top">
        <h1>Checkmate</h1>
        <p className="subtitle">
          {PLAYER_NAME} vs {opponent.displayName}
        </p>
      </header>

      <div className="table">
        <Board match={match} orientation={human} interactive={over || thinking ? 'none' : human} onMove={handleMove} />

        <aside className="panel">
          <p className={`status ${over ? 'final' : ''}`} role="status" aria-live="polite">
            {status}
          </p>

          {saveNotice && (
            <p className="notice" role="status">
              {saveNotice}
            </p>
          )}

          {engineError && (
            <div className="actions">
              <button onClick={retryEngine}>Try again</button>
            </div>
          )}

          <label className="level">
            Difficulty (starts a new game)
            <select value={level.id} onChange={(e) => changeLevel(e.target.value)}>
              {STOCKFISH_LEVELS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>

          <ol className="moves" aria-label="Move list">
            {rows.map(([w, b], i) => (
              <li key={i}>
                <span className="num">{i + 1}.</span>
                <span>{i === 0 && startsBlack ? '…' : w}</span>
                <span>{i === 0 && startsBlack ? w : (b ?? '')}</span>
              </li>
            ))}
          </ol>

          <div className="actions">
            <button onClick={undo} disabled={over || history.length === 0 || thinking}>
              Undo
            </button>
            <button onClick={resign} disabled={over}>
              Resign
            </button>
            <button onClick={() => startNew()}>New game</button>
            <button onClick={() => startNew(opposite(human))}>Switch sides</button>
          </div>
        </aside>
      </div>
    </main>
  )
}
