import { useEffect, useMemo, useState } from 'react'
import { startingPosition, type ChessMatch } from '../../core/chess/ChessMatch'
import { opposite, type Color, type MoveInput } from '../../core/chess/types'
import type { BoardBeat, ChoiceBeat } from '../../core/story/types'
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
  const match = startingPosition(beat)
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
  /** What to say about the last wrong try. */
  const [wrong, setWrong] = useState<string | null>(null)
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
    setWrong(null)
  }

  function tryMove(mv: MoveInput) {
    const played = positionAt(beat, index, false).move(mv)
    if (played?.san === step.expect) next()
    else setWrong((played && step.replies?.[played.san]) ?? step.hint ?? null)
  }

  const pieces = beat.online ? 'flat' : 'classic'
  const bar = (color: 'w' | 'b') =>
    beat.players && <PlayerBar match={match} color={color} name={nameOf(beat.players[color])} pieces={pieces} />

  return (
    <div className="table">
      <div className="board-col">
        {bar(beat.players?.b === 'sam' ? 'w' : 'b')}
        <Board
          match={match}
          orientation={beat.players?.b === 'sam' ? 'b' : 'w'}
          interactive={step.expect ? match.turn : 'none'}
          onMove={tryMove}
          pieces={pieces}
        />
        {bar(beat.players?.b === 'sam' ? 'b' : 'w')}
      </div>
      <aside className="panel">
        <p className="beat" aria-live="polite">
          {step.speaker && <strong className="speaker">{nameOf(step.speaker)}</strong>}
          <Prose text={step.text} />
        </p>
        {step.expect && (
          <p className="your-move" role="status">
            <Prose text={wrong ?? 'Your move.'} />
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

interface BoardChoiceProps {
  beat: ChoiceBeat
  nameOf: (characterId: string) => string
  onChoose: (index: number) => void
}

/** A choice made by playing one of the offered moves. */
export function BoardChoice({ beat, nameOf, onChoose }: BoardChoiceProps) {
  const [wrong, setWrong] = useState(false)
  const match = useMemo(() => startingPosition(beat), [beat])
  const near = match.turn
  const bar = (color: Color) => beat.players && <PlayerBar match={match} color={color} name={nameOf(beat.players[color])} pieces="classic" />

  function tryMove(mv: MoveInput) {
    const san = startingPosition(beat).move(mv)?.san
    const index = beat.options.findIndex((o) => o.move === san)
    if (index >= 0) onChoose(index)
    else setWrong(true)
  }

  return (
    <div className="table">
      <div className="board-col">
        {bar(opposite(near))}
        <Board match={match} orientation={near} interactive={near} onMove={tryMove} />
        {bar(near)}
      </div>
      <aside className="panel">
        <p className="your-move" role="status">
          {wrong ? 'Not that one. Sam was looking at these:' : 'Your move. Play it on the board, or pick it here.'}
        </p>
        <div className="story-actions">
          {beat.options.map((o, i) => (
            <button key={o.text} className="option" onClick={() => onChoose(i)}>
              <Prose text={o.text} />
            </button>
          ))}
        </div>
      </aside>
    </div>
  )
}

export function Notes({ notes }: { notes: string[] }) {
  return (
    <section className="notes">
      <h3>What Sam has learned</h3>
      <ol>
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ol>
    </section>
  )
}
