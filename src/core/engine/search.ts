import type { MoveInput } from '../chess/types'
import { parseUciMove } from './StockfishOpponent'

/** One line the engine considered. Scores are centipawns for the side to move; mates count as very large scores. */
export interface Candidate {
  move: MoveInput
  score: number
  /** Moves to mate; negative when the side to move is being mated. */
  mate?: number
  /** Expected continuation in UCI, starting with `move`. */
  line: string[]
}

export const MATE_SCORE = 100_000

/** Reads "info ... multipv n score cp|mate x ... pv ..." lines, keeping the deepest one for each n, best first. */
export function parseCandidates(lines: readonly string[]): Candidate[] {
  const best = new Map<number, Candidate>()
  for (const l of lines) {
    const m = /^info .*?multipv (\d+) score (cp|mate) (-?\d+) .*?\bpv (.+)$/.exec(l)
    if (!m || / (lower|upper)bound /.test(l)) continue
    const n = Number(m[3])
    const mate = m[2] === 'mate' ? n : undefined
    const line = m[4].trim().split(/\s+/)
    best.set(Number(m[1]), {
      move: parseUciMove(line[0]),
      score: mate === undefined ? n : mate > 0 ? MATE_SCORE - mate : -MATE_SCORE - mate,
      mate,
      line,
    })
  }
  return [...best.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c)
}
