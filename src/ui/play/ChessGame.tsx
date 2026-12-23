import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ChessMatch } from '../../core/chess/ChessMatch'
import { opposite, outcomeToPgnResult, type Color, type GameOutcome, type MoveInput } from '../../core/chess/types'
import { StockfishOpponent, type StockfishLevel } from '../../core/engine/StockfishOpponent'
import type { GameRecord } from '../../core/save/schema'
import { Board } from '../board/Board'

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

interface ChessGameProps {
  level: StockfishLevel
  human: Color
  opponentName: string
  eventName: string
  allowUndo?: boolean
  /** Called once when the game ends. May return a message to show the player. */
  onRecord?: (game: GameRecord) => string | null
  settings?: ReactNode
  /** Extra buttons next to Undo and Resign. */
  actions?: ReactNode
  /** Shown once the game is over. */
  afterGame?: (outcome: GameOutcome) => ReactNode
}

/** One game against Stockfish. Give it a new `key` to start another. */
export function ChessGame(props: ChessGameProps) {
  const { level, human, opponentName, eventName, allowUndo = true, onRecord, settings, actions, afterGame } = props
  const opponent = useMemo(() => new StockfishOpponent(level), [level])
  const [match] = useState(() => new ChessMatch())
  const [, setVersion] = useState(0)
  const [engineError, setEngineError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const recorded = useRef(false)
  const rerender = useCallback(() => setVersion((v) => v + 1), [])

  const outcome = match.outcome()
  const over = outcome.status !== 'ongoing'
  const thinking = !over && match.turn !== human

  // Shut down the engine when the game goes away.
  useEffect(() => () => opponent.dispose(), [opponent])

  // Let the opponent move whenever it is its turn. Aborting covers undo / leaving mid-think.
  useEffect(() => {
    if (!thinking) return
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
  }, [thinking, match, opponent, rerender, match.history.length, attempt])

  // Record the finished game once.
  useEffect(() => {
    if (!over || recorded.current) return
    recorded.current = true
    const white = human === 'w' ? PLAYER_NAME : opponentName
    const black = human === 'b' ? PLAYER_NAME : opponentName
    const playedAt = new Date().toISOString()
    const notice = onRecord?.({
      id: crypto.randomUUID(),
      playedAt,
      white,
      black,
      result: outcomeToPgnResult(outcome),
      pgn: match.pgn({ Event: eventName, White: white, Black: black, Date: playedAt.slice(0, 10).replace(/-/g, '.') }),
    })
    // Runs once per finished game, reporting the result of the storage write.
    // oxlint-disable-next-line react/set-state-in-effect
    if (notice) setSaveNotice(notice)
  }, [over, outcome, match, human, opponentName, eventName, onRecord])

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

  function retryEngine() {
    setEngineError(null)
    setAttempt((n) => n + 1)
  }

  const history = match.history
  const rows: [string, string | undefined][] = []
  for (let i = 0; i < history.length; i += 2) rows.push([history[i].san, history[i + 1]?.san])

  let status: string
  if (over) status = describeOutcome(outcome, human)
  else if (engineError) status = `${engineError}.`
  else if (thinking) status = `${opponentName} is thinking…`
  else status = match.inCheck ? 'Your move. You are in check!' : 'Your move.'

  return (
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

        {over && afterGame?.(outcome)}

        {engineError && (
          <div className="actions">
            <button onClick={retryEngine}>Try again</button>
          </div>
        )}

        {settings}

        <ol className="moves" aria-label="Move list">
          {rows.map(([w, b], i) => (
            <li key={i}>
              <span className="num">{i + 1}.</span>
              <span>{w}</span>
              <span>{b ?? ''}</span>
            </li>
          ))}
        </ol>

        <div className="actions">
          {allowUndo && (
            <button onClick={undo} disabled={over || history.length === 0 || thinking}>
              Undo
            </button>
          )}
          <button onClick={resign} disabled={over}>
            Resign
          </button>
          {actions}
        </div>
      </aside>
    </div>
  )
}
