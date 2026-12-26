import { useEffect, useMemo, useState } from 'react'
import { startingPosition } from '../../core/chess/ChessMatch'
import type { MoveInput } from '../../core/chess/types'
import { hintFor, ideaOf } from '../../core/engine/ideas'
import { STOCKFISH_LEVELS, StockfishOpponent } from '../../core/engine/StockfishOpponent'
import { reviewGame, type Moment } from '../../core/review/review'
import type { TournamentGame } from '../../core/save/schema'
import { SAM } from '../../core/career/tournament'
import { Board } from '../board/Board'
import { useSettings } from '../settings/useSettings'
import { playSound } from '../sound/audio'

interface PostmortemProps {
  game: TournamentGame
  opponent: string
  /** Called when Sam gets up, with whether he found it. */
  onDone: (well: boolean) => void
}

/** Sam and the person he has just played go back to where it was decided, and look for something better. */
export function Postmortem({ game, opponent, onDone }: PostmortemProps) {
  const { settings } = useSettings()
  const human = game.white === SAM ? 'w' : 'b'
  const [engine] = useState(() => new StockfishOpponent(STOCKFISH_LEVELS[0]))
  const [moment, setMoment] = useState<Moment | null | 'looking'>('looking')
  const [tries, setTries] = useState<string[]>([])
  const [found, setFound] = useState<string | null>(null)
  const [help, setHelp] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let gone = false
    const match = startingPosition({ moves: game.moves.join(' ') })
    reviewGame(match, startingPosition({}).fen, human, (fen) => engine.analyse(fen, 2, 'depth 8'))
      .then((all) => !gone && setMoment(all.find((m) => m.better) ?? null))
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') console.warn('Could not look at the game', err)
        if (!gone) setMoment(null)
      })
    return () => {
      gone = true
      engine.dispose()
    }
  }, [engine, game, human])

  const ply = moment && moment !== 'looking' ? moment.ply : game.moves.length
  const shown = useMemo(() => {
    const m = startingPosition({ moves: game.moves.slice(0, ply).join(' ') || undefined })
    if (found) m.moveSan(found)
    return m
  }, [game, ply, found])

  if (moment === 'looking') {
    return (
      <div className="screen">
        <h2>Going through it</h2>
        <p className="prose">They set the pieces up again, from the beginning, both of them talking at once. It’s much quicker the second time.</p>
      </div>
    )
  }

  const over = !moment || !!found || tries.length >= 3

  async function attempt(mv: MoveInput) {
    if (busy || !moment || moment === 'looking') return
    const fen = shown.fen
    const after = startingPosition({ fen })
    const played = after.move(mv)
    if (!played) return
    setBusy(true)
    let good = played.san === moment.better || after.outcome().status === 'checkmate'
    try {
      const [best] = await engine.analyse(fen, 1, 'depth 10')
      if (!good && best && !after.isOver()) {
        const [reply] = await engine.analyse(after.fen, 1, 'depth 10')
        good = !!reply && best.score + reply.score <= 45
      }
      if (!good && best) setHelp(hintFor(ideaOf(fen, best)))
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
      console.warn('Could not check the move', err)
    }
    playSound(good ? 'right' : 'wrong')
    if (good) setFound(played.san)
    else setTries((all) => [...all, played.san])
    setBusy(false)
  }

  return (
    <div className="table">
      <Board match={shown} orientation={human} interactive={over || busy ? 'none' : human} onMove={attempt} pieces={settings.pieces} />
      <aside className="panel">
        <h3>Going through it with {opponent.replace(/^The /, 'the ')}</h3>
        {!moment && <p className="prose">They went through all of it, and neither of them could find where it had gone wrong. “I think we were just good,” said Sam. They shook hands again.</p>}
        {moment && (
          <p className="prose">
            They’d stopped at move {Math.floor(moment.ply / 2) + 1}. “You played {moment.played} here,” said {opponent.replace(/^The /, 'the ')}. “I was hoping you would. What was I scared of?”
          </p>
        )}
        <p className="your-move" role="status">
          {found ? `“Yes,” said ${opponent.replace(/^The /, 'the ')}. “${found}. That.”` : moment && over ? `It was ${moment.better}. They both looked at it for a while. It had been there the whole time.` : tries.length > 0 ? `Not ${tries.at(-1)}. ${help ?? ''}` : moment ? 'Find something better.' : ''}
        </p>
        {found && <p className="dim">He’ll remember it. That’s one more hint in the next game.</p>}
        <div className="actions">
          <button className={over ? 'primary' : ''} onClick={() => onDone(!!found || !moment)}>
            {over ? 'Put the pieces back' : 'Leave it there'}
          </button>
        </div>
      </aside>
    </div>
  )
}
