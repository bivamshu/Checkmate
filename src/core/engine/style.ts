import { ChessMatch } from '../chess/ChessMatch'
import type { MoveInput, PieceType, Square } from '../chess/types'
import type { Candidate } from './search'

/** How a character likes to play. All weights run from 0 to 1. */
export interface Style {
  /** Checks, captures and pieces near the enemy king. */
  attack: number
  /** Castling, pieces near home, nothing loose. */
  safety: number
  /** Swapping pieces off, towards an ending. */
  trades: number
  /** Second-best moves that ask a question. */
  tricks: number
  /** How much worse than the engine's choice a move may be, in centipawns, to suit the character. */
  leeway: number
}

const VALUE: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const file = (s: Square) => s.charCodeAt(0) - 97
const rank = (s: Square) => Number(s[1])
const distance = (a: Square, b: Square) => Math.max(Math.abs(file(a) - file(b)), Math.abs(rank(a) - rank(b)))

/** What a move is worth to this character on top of its engine score, in centipawns. */
export function appeal(fen: string, move: MoveInput, style: Style): number {
  const match = new ChessMatch(fen)
  const us = match.turn
  const theirKing = match.kingSquare(us === 'w' ? 'b' : 'w')
  const before = theirKing ? distance(move.from, theirKing) : 0
  const m = match.move(move)
  if (!m) return -Infinity
  const forward = (rank(m.to) - rank(m.from)) * (us === 'w' ? 1 : -1)
  const beyondHalf = us === 'w' ? rank(m.to) > 4 : rank(m.to) < 5
  const swap = m.captured !== undefined && m.piece !== 'p' && VALUE[m.captured] === VALUE[m.piece]
  let n = 0
  if (match.inCheck) n += 40 * style.attack + 20 * style.tricks
  if (m.captured && !swap) n += 20 * style.attack
  if (theirKing && m.piece !== 'p' && m.piece !== 'k') n += 8 * style.attack * (before - distance(m.to, theirKing))
  if (m.piece === 'p' && forward === 2 && beyondHalf) n += 15 * style.attack
  if (m.san.startsWith('O-O')) n += 60 * style.safety
  if (!beyondHalf && m.piece !== 'k') n += 18 * style.safety
  if (m.piece !== 'p' && forward < 0) n += 12 * style.safety - 15 * style.attack
  if (swap) n += 60 * style.trades - 30 * style.attack
  if (m.piece === 'q' || m.piece === 'n') n += 14 * style.tricks
  return n
}

/**
 * Picks the move that suits the character best among those no more than `leeway` worse than `chosen`,
 * the move the engine settled on at the character's level. So style never makes a character much weaker,
 * and a move the level overlooked can only be found if it is not a different class of move.
 */
export function pickByStyle(fen: string, chosen: MoveInput, candidates: readonly Candidate[], style: Style, rng: () => number): MoveInput {
  const same = (c: Candidate) => c.move.from === chosen.from && c.move.to === chosen.to && c.move.promotion === chosen.promotion
  const base = candidates.find(same)
  if (!base || base.mate !== undefined) return chosen
  let best = chosen
  let bestValue = appeal(fen, chosen, style) + rng() * 10
  for (const c of candidates) {
    if (same(c) || c.mate !== undefined || Math.abs(c.score - base.score) > style.leeway) continue
    const value = appeal(fen, c.move, style) + (c.score < base.score ? 15 * style.tricks : 0) + rng() * 10
    if (value > bestValue) {
      best = c.move
      bestValue = value
    }
  }
  return best
}
