import { useEffect, useMemo, useState } from 'react'
import { ChessMatch, matchFromPgn } from '../../core/chess/ChessMatch'
import type { Color } from '../../core/chess/types'
import { STOCKFISH_LEVELS, StockfishOpponent } from '../../core/engine/StockfishOpponent'
import { reviewGame, type Moment } from '../../core/review/review'
import type { GameRecord } from '../../core/save/schema'
import { Board } from '../board/Board'
import { PlayerBar } from '../board/PlayerBar'
import { useSettings } from '../settings/useSettings'

const KIND: Record<Moment['kind'], string> = { missed: 'Missed', slip: 'Slipped', found: 'Found' }

/** Goes back through a finished game, and asks the engine which moments mattered. */
export function Review({ game, color, onBack }: { game: GameRecord; color: Color; onBack: () => void }) {
  const { settings } = useSettings()
  const full = useMemo(() => matchFromPgn(game.pgn), [game])
  const startFen = useMemo(() => /\[FEN "([^"]+)"\]/.exec(game.pgn)?.[1] ?? new ChessMatch().fen, [game])
  const count = full?.history.length ?? 0
  const [ply, setPly] = useState(0)
  const [moments, setMoments] = useState<Moment[] | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [engine] = useState(() => new StockfishOpponent(STOCKFISH_LEVELS[STOCKFISH_LEVELS.length - 1]))
  useEffect(() => () => engine.dispose(), [engine])

  const match = useMemo(() => {
    const m = new ChessMatch(startFen)
    for (const r of full?.history.slice(0, ply) ?? []) m.move(r)
    return m
  }, [full, startFen, ply])

  if (!full) {
    return (
      <div className="screen">
        <p>He can’t read his own writing. This game was stored in a way that can’t be played back.</p>
        <button onClick={onBack}>Back</button>
      </div>
    )
  }

  async function look() {
    setProgress(0)
    setError(null)
    try {
      setMoments(await reviewGame(full!, startFen, color, (fen) => engine.analyse(fen, 2, 'depth 11'), (done, all) => setProgress(done / all)))
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setError((err as Error).message)
    }
    setProgress(null)
  }

  const moment = moments?.find((m) => m.ply === ply - 1)
  const bar = (c: Color) => <PlayerBar match={match} color={c} name={c === 'w' ? game.white : game.black} pieces={settings.pieces} />
  const number = (p: number) => {
    const first = startFen.split(' ')[1] === 'b' ? p + 1 : p
    return `${Math.floor(first / 2) + 1}${first % 2 ? '…' : '.'}`
  }
  return (
    <div className="table">
      <div className="board-col">
        {bar(color === 'w' ? 'b' : 'w')}
        <Board match={match} orientation={color} interactive="none" onMove={() => {}} pieces={settings.pieces} />
        {bar(color)}
        <div className="steps">
          <button onClick={() => setPly(0)} disabled={ply === 0} aria-label="First position">⏮</button>
          <button onClick={() => setPly(ply - 1)} disabled={ply === 0} aria-label="Back one move">◀</button>
          <span>{ply === 0 ? 'Start' : `${number(ply - 1)} ${full.history[ply - 1].san}`}</span>
          <button onClick={() => setPly(ply + 1)} disabled={ply === count} aria-label="Forward one move">▶</button>
          <button onClick={() => setPly(count)} disabled={ply === count} aria-label="Last position">⏭</button>
        </div>
      </div>
      <aside className="panel">
        <h3>
          {game.white} v {game.black}, {game.result}
        </h3>
        {!moments && (
          <>
            <p>Gared doesn’t start at the end. “The end’s only where the noise is.”</p>
            <button className="primary" disabled={progress !== null || count === 0} onClick={look}>
              {progress === null ? 'Go through it with Gared' : `He’s looking… ${Math.round(progress * 100)}%`}
            </button>
          </>
        )}
        {error && <p className="notice">{error}. Try again.</p>}
        {moments?.length === 0 && <p>“I haven’t got anything to say about that one,” said Gared. “I just liked it.”</p>}
        {moments && moments.length > 0 && (
          <ul className="moments">
            {moments.map((m) => (
              <li key={m.ply}>
                <button aria-current={m === moment} onClick={() => setPly(m.ply + 1)}>
                  <strong>{KIND[m.kind]}</strong> {number(m.ply)} {m.played}
                </button>
              </li>
            ))}
          </ul>
        )}
        {moment && (
          <div aria-live="polite">
            <p className="prose">{moment.comment}</p>
            {moment.better && (
              <details key={moment.ply}>
                <summary>What was there?</summary>
                <p>{moment.better}</p>
              </details>
            )}
            <button onClick={() => setPly(moment.ply)}>See it just before</button>
          </div>
        )}
        <button onClick={onBack}>Back to the book</button>
      </aside>
    </div>
  )
}
