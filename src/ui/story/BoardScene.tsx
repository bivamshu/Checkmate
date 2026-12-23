import { useEffect, useMemo, useState } from 'react'
import { ChessMatch } from '../../core/chess/ChessMatch'
import type { MoveInput } from '../../core/chess/types'
import type { BoardBeat } from '../../core/story/types'
import { Board } from '../board/Board'
import { Prose } from './Prose'
import { PlayerBar } from '../board/PlayerBar'

const MOVE_DELAY_MS = 500

interface BoardSceneProps {
  beat: BoardBeat
  nameOf: (characterId: string) => string
  onDone: () => void
}

/** The position after every move up to `index`, including that step's own move if `moved`. */
function positionAt(beat: BoardBeat, index: number, moved: boolean): ChessMatch {
  const match = new ChessMatch(beat.fen)
  beat.steps.slice(0, index).forEach((s) => {
    const san = s.move ?? s.expect
    if (san) match.moveSan(san)
  })
  const own = beat.steps[index].move
  if (moved && own) match.moveSan(own)
  return match
}

/** A scripted game: some moves play themselves, others the player has to find. */
export function BoardScene({ beat, nameOf, onDone }: BoardSceneProps) {
  const [index, setIndex] = useState(0)
  const [moved, setMoved] = useState(false)
  const [wrong, setWrong] = useState(false)
  const step = beat.steps[index]
  const match = useMemo(() => positionAt(beat, index, moved), [beat, index, moved])
  const notes = beat.steps.slice(0, index + 1).flatMap((s) => s.note ?? [])

  // Let the player see the previous position before the scripted move lands.
  useEffect(() => {
    if (!step.move || moved) return
    const t = setTimeout(() => setMoved(true), MOVE_DELAY_MS)
    return () => clearTimeout(t)
  }, [step, moved])

  function next() {
    if (index === beat.steps.length - 1) return onDone()
    setIndex(index + 1)
    setMoved(false)
    setWrong(false)
  }

  function tryMove(mv: MoveInput) {
    const played = positionAt(beat, index, false).move(mv)
    if (played?.san === step.expect) next()
    else setWrong(true)
  }

  const pieces = beat.online ? 'flat' : 'classic'
  const bar = (color: 'w' | 'b') =>
    beat.players && <PlayerBar match={match} color={color} name={nameOf(beat.players[color])} pieces={pieces} />

  return (
    <div className="table">
      <div className="board-col">
        {bar('b')}
        <Board
          match={match}
          orientation="w"
          interactive={step.expect ? match.turn : 'none'}
          onMove={tryMove}
          pieces={pieces}
        />
        {bar('w')}
      </div>
      <aside className="panel">
        <p className="beat" aria-live="polite">
          {step.speaker && <strong className="speaker">{nameOf(step.speaker)}</strong>}
          <Prose text={step.text} />
        </p>
        {step.expect && (
          <p className="your-move" role="status">
            {wrong ? step.hint : 'Your move.'}
          </p>
        )}
        <div className="actions">
          {step.expect ? (
            <button onClick={next}>Show me</button>
          ) : (
            <button className="primary" autoFocus disabled={!!step.move && !moved} onClick={next}>
              Continue
            </button>
          )}
        </div>
        {notes.length > 0 && <Notes notes={notes} />}
      </aside>
    </div>
  )
}

export function Notes({ notes }: { notes: string[] }) {
  return (
    <section className="notes">
      <h3>What Gared taught you</h3>
      <ol>
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ol>
    </section>
  )
}
