import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { startingPosition } from '../../core/chess/ChessMatch'
import { opposite, outcomeToPgnResult, type Color, type GameOutcome, type MoveInput } from '../../core/chess/types'
import { StockfishOpponent, type StockfishLevel } from '../../core/engine/StockfishOpponent'
import type { GameRecord } from '../../core/save/schema'
import { bookMove } from '../../core/engine/book'
import { Board } from '../board/Board'
import { PlayerBar } from '../board/PlayerBar'

/** Online opponents take a believable amount of time over a move. */
const onlineThinkMs = () => 1200 + Math.random() * 2600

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
  playerName?: string
  /** Prepared opening lines the opponent follows while it can. */
  book?: readonly string[]
  /** Online look: ratings, clocks and flat pieces. */
  online?: { minutes: number; playerRating: number; opponentRating: number }
  /** Position to start from, with any moves already played. */
  start?: { fen?: string; moves?: string }
  /** Seconds on each clock, for games over a real board. */
  clock?: { player: number; opponent: number }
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
  const { level, human, opponentName, playerName = 'Sam', book, online, start, clock, eventName } = props
  const { allowUndo = true, onRecord, settings, actions, afterGame } = props
  const isOnline = !!online
  const opponent = useMemo(
    () => new StockfishOpponent(level, isOnline ? { minThinkMs: onlineThinkMs } : {}),
    [level, isOnline],
  )
  const [match] = useState(() => startingPosition(start ?? {}))
  const [openingMoves] = useState(match.history.length)
  const [, setVersion] = useState(0)
  const [engineError, setEngineError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const timed = !!online || !!clock
  const [startMs] = useState(() => {
    const mine = online ? online.minutes * 60_000 : (clock?.player ?? 0) * 1000
    const theirs = online ? mine : (clock?.opponent ?? 0) * 1000
    return human === 'w' ? { w: mine, b: theirs } : { w: theirs, b: mine }
  })
  const [clocks, setClocks] = useState(startMs)
  const remaining = useRef({ ...startMs })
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
    const prepared = book && bookMove(book, match.history.map((m) => m.san))
    const play = prepared
      ? new Promise((resolve) => setTimeout(resolve, 600)).then(() => () => match.moveSan(prepared))
      : opponent.chooseMove(match.fen, ctrl.signal).then((mv) => () => match.move(mv))
    play
      .then((makeMove) => {
        if (ctrl.signal.aborted) return
        makeMove()
        rerender()
      })
      .catch((err) => {
        if (ctrl.signal.aborted || (err as Error).name === 'AbortError') return
        console.error(err)
        setEngineError((err as Error).message)
      })
    return () => ctrl.abort()
    // match.history.length changes on every move/undo, re-arming the effect.
  }, [thinking, match, opponent, book, rerender, match.history.length, attempt])

  // Run the clock of whoever is to move, once both sides have made a move here.
  const clockRunning = timed && !over && !engineError && match.history.length >= openingMoves + 2
  const turn = match.turn
  useEffect(() => {
    if (!clockRunning) return
    const left = remaining.current
    let last = performance.now()
    const t = setInterval(() => {
      const now = performance.now()
      left[turn] = Math.max(0, left[turn] - (now - last))
      last = now
      if (left[turn] === 0) match.flagFall(turn)
      setClocks({ ...left })
    }, 200)
    return () => {
      clearInterval(t)
      left[turn] = Math.max(0, left[turn] - (performance.now() - last))
    }
  }, [clockRunning, turn, match])

  // Record the finished game once.
  useEffect(() => {
    if (!over || recorded.current) return
    recorded.current = true
    const white = human === 'w' ? playerName : opponentName
    const black = human === 'b' ? playerName : opponentName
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
  }, [over, outcome, match, human, playerName, opponentName, eventName, onRecord])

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

  const bar = (color: Color) => (
    <PlayerBar
      match={match}
      color={color}
      name={color === human ? playerName : opponentName}
      rating={color === human ? online?.playerRating : online?.opponentRating}
      clockMs={timed ? clocks[color] : undefined}
      pieces={isOnline ? 'flat' : 'classic'}
    />
  )

  return (
    <div className="table">
      <div className="board-col">
        {bar(opposite(human))}
        <Board
          match={match}
          orientation={human}
          interactive={over || thinking ? 'none' : human}
          onMove={handleMove}
          pieces={isOnline ? 'flat' : 'classic'}
        />
        {bar(human)}
      </div>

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
