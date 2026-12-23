import type { ChessMatch } from './ChessMatch'
import type { Color, Piece } from './types'

type PieceType = Piece['type']

const START: [PieceType, number, number][] = [
  // type, count at the start, value
  ['q', 1, 9],
  ['r', 2, 5],
  ['b', 2, 3],
  ['n', 2, 3],
  ['p', 8, 1],
]

/** Pieces `color` has lost, strongest first. Promoted pawns are not counted as lost. */
export function lostPieces(match: ChessMatch, color: Color): PieceType[] {
  const left: Partial<Record<PieceType, number>> = {}
  for (const p of match.board().flat()) if (p?.color === color) left[p.type] = (left[p.type] ?? 0) + 1
  const promoted = START.reduce((n, [t, count]) => (t === 'p' ? n : n + Math.max(0, (left[t] ?? 0) - count)), 0)
  return START.flatMap(([type, count]) => {
    const missing = count - (left[type] ?? 0) - (type === 'p' ? promoted : 0)
    return Array<PieceType>(Math.max(0, missing)).fill(type)
  })
}

/** How many points of material `color` is ahead; negative if behind. */
export function materialLead(match: ChessMatch, color: Color): number {
  let lead = 0
  for (const p of match.board().flat()) {
    if (!p) continue
    const value = START.find(([t]) => t === p.type)?.[2] ?? 0
    lead += p.color === color ? value : -value
  }
  return lead
}
