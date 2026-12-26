import { useMemo, useState } from 'react'
import type { MoveInput } from '../../core/chess/types'
import { loadPuzzles } from '../../core/content/loadContent'
import type { SaveStore } from '../../core/save/SaveStore'
import { readSave, updateSave } from '../../core/save/updateSave'
import { periodOf } from '../../core/town/town'
import { isAnswer, lineLength, puzzleAt, type Puzzle } from '../../core/training/training'
import { Board } from '../board/Board'
import { useSettings } from '../settings/useSettings'
import { playSound } from '../sound/audio'
import { Prose } from '../story/Prose'

export function Training({ store }: { store: SaveStore }) {
  const [save, setSave] = useState(() => readSave(store))
  const period = periodOf(save)
  const sets = loadPuzzles().filter((s) => s.after <= period)
  const [open, setOpen] = useState<{ set: number; puzzle: number } | null>(null)
  const { solved } = save.training

  function finish(p: Puzzle, mistakes: number) {
    updateSave(store, (s) => {
      const before = s.training.solved[p.id]
      s.training.solved[p.id] = { at: new Date().toISOString(), mistakes: Math.min(mistakes, before?.mistakes ?? Infinity) }
    })
    setSave(readSave(store))
  }

  if (open) {
    const set = sets[open.set]
    const puzzle = set.puzzles[open.puzzle]
    const next = open.puzzle + 1 < set.puzzles.length ? { set: open.set, puzzle: open.puzzle + 1 } : null
    return (
      <PuzzleView
        key={puzzle.id}
        puzzle={puzzle}
        title={`${set.title}, ${open.puzzle + 1} of ${set.puzzles.length}`}
        onSolved={(mistakes) => finish(puzzle, mistakes)}
        onNext={next && (() => setOpen(next))}
        onBack={() => setOpen(null)}
      />
    )
  }

  return (
    <div className="screen">
      <h2>Practice</h2>
      <p className="subtitle">Bits of paper that people have given him. There are more as the story goes on.</p>
      {sets.length === 0 && <p>There’s nothing here yet. Play the first two episodes.</p>}
      <div className="stack">
        {sets.map((set, i) => {
          const done = set.puzzles.filter((p) => solved[p.id]).length
          return (
            <section key={set.id} className="panel">
              <h3>{set.title}</h3>
              <p>
                <Prose text={set.text} />
              </p>
              <div className="dots">
                {set.puzzles.map((p, j) => (
                  <button
                    key={p.id}
                    className={solved[p.id] ? 'done' : ''}
                    onClick={() => setOpen({ set: i, puzzle: j })}
                    aria-label={`Puzzle ${j + 1}${solved[p.id] ? ', finished' : ''}`}
                  >
                    {solved[p.id] ? '✓' : j + 1}
                  </button>
                ))}
              </div>
              <p className="dim">
                {done} of {set.puzzles.length} finished
              </p>
            </section>
          )
        })}
      </div>
    </div>
  )
}

interface PuzzleViewProps {
  puzzle: Puzzle
  title: string
  onSolved: (mistakes: number) => void
  onNext: (() => void) | null
  onBack: () => void
  backLabel?: string
}

export function PuzzleView({ puzzle, title, onSolved, onNext, onBack, backLabel = 'Back to the list' }: PuzzleViewProps) {
  const { settings } = useSettings()
  const [done, setDone] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [mate, setMate] = useState<MoveInput | null>(null)
  const human = useMemo(() => puzzleAt(puzzle, 0).turn, [puzzle])
  const match = useMemo(() => {
    const m = puzzleAt(puzzle, done)
    if (mate) m.move(mate)
    return m
  }, [puzzle, done, mate])
  const length = lineLength(puzzle)
  const finished = done >= length || !!mate

  function finish() {
    playSound('right')
    onSolved(mistakes)
  }

  function tryMove(mv: MoveInput) {
    if (!isAnswer(puzzle, done, mv)) {
      playSound('wrong')
      setMistakes((n) => n + 1)
      setWrong(true)
      return
    }
    setWrong(false)
    const booked = puzzleAt(puzzle, done + 1).lastMove
    if (booked?.from !== mv.from || booked.to !== mv.to) {
      setMate(mv)
      return finish()
    }
    if (done + 1 >= length) {
      setDone(done + 1)
      return finish()
    }
    playSound('move')
    setDone(done + 1)
    setTimeout(() => {
      playSound('move')
      setDone(done + 2)
    }, 500)
  }

  const sams = done % 2 === 0
  return (
    <div className="table">
      <Board match={match} orientation={human} interactive={finished || !sams ? 'none' : human} onMove={tryMove} pieces={settings.pieces} />
      <aside className="panel">
        <h3>{title}</h3>
        <p className="your-move" role="status">
          {finished ? 'That’s it.' : wrong ? <Prose text={puzzle.hint ?? 'Not that one.'} /> : `You’re ${human === 'w' ? 'White' : 'Black'}. Your move.`}
        </p>
        {finished && mistakes === 0 && <p className="dim">First go.</p>}
        <div className="actions">
          {finished && onNext && (
            <button className="primary" autoFocus onClick={onNext}>
              Next one
            </button>
          )}
          {!finished && !wrong && puzzle.hint && <button onClick={() => { setWrong(true); setMistakes((n) => n + 1) }}>Hint</button>}
          <button onClick={onBack}>{backLabel}</button>
        </div>
      </aside>
    </div>
  )
}
