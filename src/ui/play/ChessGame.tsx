import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { startingPosition } from '../../core/chess/ChessMatch'
import { opposite, outcomeToPgnResult, type Color, type GameOutcome, type MoveInput } from '../../core/chess/types'
import { StockfishOpponent, type StockfishLevel } from '../../core/engine/StockfishOpponent'
import type { GameRecord } from '../../core/save/schema'
import { bookMove } from '../../core/engine/book'
import { hintFor, ideaOf } from '../../core/engine/ideas'
import type { Style } from '../../core/engine/style'
import { playSound } from '../sound/audio'
import { useSettings } from '../settings/useSettings'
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
  /** Whose playing style and lines to use. */
  opponentId?: string
  style?: Style
  /** Moves that may be taken back; no limit if omitted. */
  takebacks?: number
  hints?: number
  /** A friendly game: the opponent may resign, and draws can be offered. */
  casual?: boolean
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
  const { opponentId, style, takebacks = Infinity, hints = 0, casual, onRecord, settings, actions, afterGame } = props
  const { settings: look } = useSettings()
  const isOnline = !!online
  const opponent = useMemo(
    () => new StockfishOpponent(level, { style, ...(isOnline && { minThinkMs: onlineThinkMs }) }),
    [level, isOnline, style],
  )
  const [match] = useState(() => startingPosition(start ?? {}))
  const [openingMoves] = useState(match.history.length)
  const [, setVersion] = useState(0)
  const [engineError, setEngineError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [undone, setUndone] = useState(0)
  const [hint, setHint] = useState<{ text: string; ply: number } | null>(null)
  const [hintsUsed, setHintsUsed] = useState(0)
  const [asking, setAsking] = useState<'hint' | 'draw' | null>(null)
  const [refusedAt, setRefusedAt] = useState<number | null>(null)
  /** How many turns running the opponent has thought it was lost. */
  const hopeless = useRef(0)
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
    const engineMove = async () => {
      if (casual && level.skill >= 7 && match.history.length >= 20) {
        const [best] = await opponent.analyse(match.fen, 1, 'depth 10', ctrl.signal)
        hopeless.current = best && best.score <= -900 ? hopeless.current + 1 : 0
        if (hopeless.current >= 3) return () => match.resign(opposite(human))
      }
      const mv = await opponent.chooseMove(match.fen, ctrl.signal)
      return () => void match.move(mv)
    }
    const play = prepared
      ? new Promise((resolve) => setTimeout(resolve, 600)).then(() => () => void match.moveSan(prepared))
      : engineMove()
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
  }, [thinking, match, opponent, book, rerender, match.history.length, attempt, casual, level, human])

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

  const plies = match.history.length
  const seen = useRef(plies)
  useEffect(() => {
    if (plies > seen.current) playSound(match.inCheck ? 'check' : match.lastMove?.captured ? 'capture' : 'move')
    seen.current = plies
  }, [plies, match])
  useEffect(() => {
    if (over) playSound('end')
  }, [over])
  const lowSeconds = timed && turn === human ? Math.ceil(clocks[human] / 1000) : Infinity
  useEffect(() => {
    if (clockRunning && lowSeconds <= 20) playSound('tick')
  }, [clockRunning, lowSeconds])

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
      color: human,
      opponentId,
      result: outcomeToPgnResult(outcome),
      pgn: match.pgn({ Event: eventName, White: white, Black: black, Date: playedAt.slice(0, 10).replace(/-/g, '.') }),
    })
    // Runs once per finished game, reporting the result of the storage write.
    // oxlint-disable-next-line react/set-state-in-effect
    if (notice) setSaveNotice(notice)
  }, [over, outcome, match, human, playerName, opponentName, eventName, onRecord, opponentId])

  function handleMove(mv: MoveInput) {
    if (match.move(mv)) rerender()
  }

  function undo() {
    // Take back the opponent's reply too, so it is the human's turn again.
    match.undo()
    if (match.turn !== human) match.undo()
    setUndone(undone + 1)
    rerender()
  }

  function resign() {
    match.resign(human)
    rerender()
  }

  async function askHint() {
    const { fen } = match
    const ply = match.history.length
    setAsking('hint')
    try {
      const [best] = await opponent.analyse(fen, 1, 'depth 14')
      if (best && match.fen === fen) {
        setHint({ text: hintFor(ideaOf(fen, best)), ply })
        setHintsUsed((n) => n + 1)
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setEngineError((err as Error).message)
    }
    setAsking(null)
  }

  async function offerDraw() {
    const { fen } = match
    setAsking('draw')
    try {
      // From Sam's side of the board: they agree unless they think they are better.
      const [best] = await opponent.analyse(fen, 1, 'depth 12')
      if (match.fen === fen && !match.isOver()) {
        if (best && match.history.length >= 40 && best.score >= -20) match.agreeDraw()
        else setRefusedAt(match.history.length)
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setEngineError((err as Error).message)
    }
    setAsking(null)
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
      pieces={isOnline ? 'flat' : look.pieces}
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
          pieces={isOnline ? 'flat' : look.pieces}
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

        {hint && !over && hint.ply === history.length && (
          <p className="hint" role="status">
            {hint.text}
          </p>
        )}
        {refusedAt === history.length && !over && (
          <p className="notice" role="status">
            {opponentName} would rather play on.
          </p>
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
          {takebacks > 0 && (
            <button onClick={undo} disabled={over || history.length <= openingMoves + 1 || thinking || undone >= takebacks}>
              Take back{takebacks < Infinity && ` (${takebacks - undone})`}
            </button>
          )}
          {hints > 0 && (
            <button onClick={askHint} disabled={over || thinking || !!asking || hintsUsed >= hints || hint?.ply === history.length}>
              {asking === 'hint' ? 'Thinking…' : 'What would Gared say?'}
              {hints < Infinity && ` (${hints - hintsUsed})`}
            </button>
          )}
          {casual && (
            <button onClick={offerDraw} disabled={over || thinking || !!asking || refusedAt === history.length}>
              Offer a draw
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
