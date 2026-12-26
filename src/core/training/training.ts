import { ChessMatch, startingPosition } from '../chess/ChessMatch'
import type { MoveInput } from '../chess/types'

export interface Puzzle {
  id: string
  fen?: string
  /** Moves already played before the puzzle starts. */
  start?: string
  /** Sam's move, the reply, Sam's move, and so on. */
  line: string
  /** Shown after a wrong try. */
  hint?: string
}

export interface PuzzleSet {
  id: string
  title: string
  /** Finished episodes after which it is there. */
  after: number
  text: string
  puzzles: Puzzle[]
}

/** The position after `done` half-moves of the answer. */
export function puzzleAt(p: Puzzle, done: number): ChessMatch {
  const m = startingPosition({ fen: p.fen, moves: p.start })
  for (const san of p.line.split(' ').slice(0, done)) m.moveSan(san)
  return m
}

export const lineLength = (p: Puzzle) => p.line.split(' ').length

/** Whether a move is the answer. Any checkmate is as good as the one in the book. */
export function isAnswer(p: Puzzle, done: number, move: MoveInput): boolean {
  const m = puzzleAt(p, done)
  const played = m.move(move)
  return !!played && (played.san === p.line.split(' ')[done] || m.outcome().status === 'checkmate')
}
