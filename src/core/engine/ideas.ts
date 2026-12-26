import { ChessMatch } from '../chess/ChessMatch'
import type { Color, MoveInput, PieceType, Square } from '../chess/types'
import type { Candidate } from './search'

/** What a move is about, for hints and reviews. */
export type Idea =
  | 'mate'
  | 'fork'
  | 'free-piece'
  | 'win-exchange'
  | 'save-piece'
  | 'check'
  | 'castle'
  | 'develop'
  | 'promote'
  | 'push'
  | 'king-walk'
  | 'swap'
  | 'improve'

const VALUE: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 50 }
const other = (c: Color): Color => (c === 'w' ? 'b' : 'w')

/** Pieces of `color` that the other side attacks with something cheaper, or that nobody defends. */
export function loosePieces(match: ChessMatch, color: Color): Square[] {
  const out: Square[] = []
  for (const { square, piece } of match.pieces(color)) {
    if (piece.type === 'k') continue
    const attackers = match.attackers(square, other(color))
    if (attackers.length === 0) continue
    const cheapest = Math.min(...attackers.map((s) => VALUE[match.pieceAt(s)!.type]))
    if (match.attackers(square, color).length === 0 || cheapest < VALUE[piece.type]) out.push(square)
  }
  return out
}

export function ideaOf(fen: string, best: Candidate): Idea {
  if (best.mate !== undefined && best.mate > 0) return 'mate'
  const before = new ChessMatch(fen)
  const us = before.turn
  const loose = loosePieces(before, us)
  const wasTargets = new Set(loosePieces(before, other(us)))
  const after = new ChessMatch(fen)
  const m = after.move(best.move)
  if (!m) return 'improve'
  if (m.promotion) return 'promote'
  if (m.san.startsWith('O-O')) return 'castle'
  const targets = [...new Set([...loosePieces(after, other(us)), ...(after.inCheck ? [after.kingSquare(other(us))!] : [])])]
    .filter((s) => after.attackers(s, us).includes(m.to) && after.pieceAt(s)!.type !== 'p')
  if (targets.length > 1) return 'fork'
  if (m.captured) {
    if (wasTargets.has(m.to) && VALUE[m.captured] >= 3) return VALUE[m.captured] > VALUE[m.piece] ? 'win-exchange' : 'free-piece'
    if (m.piece !== 'p' && VALUE[m.captured] === VALUE[m.piece]) return 'swap'
  }
  if (loose.some((s) => VALUE[before.pieceAt(s)!.type] >= 3) && !loosePieces(after, us).some((s) => VALUE[after.pieceAt(s)!.type] >= 3)) return 'save-piece'
  if (after.inCheck) return 'check'
  const count = before.pieces('w').length + before.pieces('b').length
  if (m.piece === 'k') return 'king-walk'
  if (m.piece === 'p' && count <= 14) return 'push'
  const home = us === 'w' ? '1' : '8'
  if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === home) return 'develop'
  return 'improve'
}

/** What Gared would say. He never names the move. */
const HINTS: Record<Idea, string[]> = {
  mate: ['“Have a look at their king,” Gared would say. “Then look again.”', '“I’d stop collecting things. I’d look at the king.”'],
  fork: ['“Is there somewhere that one of yours could talk to two people at once?”', '“One move can do two things.”'],
  'free-piece': ['“Somebody’s left something out,” Gared would say.', '“Has everything of theirs got somebody looking after it?”'],
  'win-exchange': ['“That’s a big piece, over there, for such a small one of yours to be looking at.”'],
  'save-piece': ['“One of yours is in trouble. Have you said hello to it lately?”', '“What does he want?” It usually turned out to be something of yours.'],
  check: ['“You could knock,” Gared would say, “and see who comes to the door.”'],
  castle: ['“Your king’s still standing in the road.”'],
  develop: ['“There’s always one piece that’s unhappy.” It might not have been out of the house yet.'],
  promote: ['“That little one’s nearly there.”'],
  push: ['“They can’t go back, pawns. But they do like to go forwards.”'],
  'king-walk': ['“In an ending the king’s a fighting piece. Walk him somewhere useful.”'],
  swap: ['“Are you ahead? Then I’d swap things off. It’s quieter.”', '“You might not mind a swap, here.”'],
  improve: ['“There’s always one piece that’s unhappy,” Gared would say. “See if it would like to be somewhere else.”', '“Nothing’s on fire. Which of yours is doing the least?”'],
}

export function hintFor(idea: Idea, rng: () => number = Math.random): string {
  const lines = HINTS[idea]
  return lines[Math.floor(rng() * lines.length)]
}

export function toSan(fen: string, move: MoveInput): string {
  return new ChessMatch(fen).move(move)?.san ?? ''
}
