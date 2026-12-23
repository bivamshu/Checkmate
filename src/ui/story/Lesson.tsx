import { useState } from 'react'
import { ChessMatch } from '../../core/chess/ChessMatch'
import type { MoveInput } from '../../core/chess/types'
import type { LessonBeat } from '../../core/story/types'
import { Board } from '../board/Board'

interface LessonProps {
  beat: LessonBeat
  speakerName: string
  onDone: () => void
}

export function Lesson({ beat, speakerName, onDone }: LessonProps) {
  const [match] = useState(() => new ChessMatch(beat.fen))
  const [phase, setPhase] = useState<'ask' | 'wrong' | 'solved'>('ask')
  const human = useState(match.turn)[0]

  function tryMove(mv: MoveInput) {
    const played = match.move(mv)
    if (!played) return
    if (beat.accept.includes(played.san)) setPhase('solved')
    else {
      match.undo()
      setPhase('wrong')
    }
  }

  function show() {
    match.moveSan(beat.accept[0])
    setPhase('solved')
  }

  return (
    <div className="table">
      <Board match={match} orientation={human} interactive={phase === 'solved' ? 'none' : human} onMove={tryMove} />
      <aside className="panel">
        <p className="beat">
          <strong className="speaker">{speakerName}</strong>
          {beat.text}
        </p>
        <p className="beat" role="status">
          {phase === 'wrong' && beat.hint}
          {phase === 'solved' && beat.success}
        </p>
        <div className="actions">
          {phase === 'solved' ? (
            <button className="primary" autoFocus onClick={onDone}>
              Continue
            </button>
          ) : (
            <button onClick={show}>Show me</button>
          )}
        </div>
      </aside>
    </div>
  )
}
