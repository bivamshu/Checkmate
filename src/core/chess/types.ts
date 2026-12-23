// Domain types for the chess rules layer. Nothing here depends on React or on the engine.

export type Color = 'w' | 'b'
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
export type PromotionPiece = 'q' | 'r' | 'b' | 'n'

/** Algebraic square name, e.g. "e4". */
export type Square = `${'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h'}${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`

export interface Piece {
  type: PieceType
  color: Color
}

export interface MoveInput {
  from: Square
  to: Square
  promotion?: PromotionPiece
}

export interface MoveRecord {
  from: Square
  to: Square
  san: string
  color: Color
  piece: PieceType
  captured?: PieceType
  promotion?: PromotionPiece
  /** FEN after the move was played. */
  fenAfter: string
}

export type DrawReason =
  | 'stalemate'
  | 'insufficient-material'
  | 'threefold-repetition'
  | 'fifty-move-rule'
  | 'agreement'

export type GameOutcome =
  | { status: 'ongoing' }
  | { status: 'checkmate'; winner: Color }
  | { status: 'resignation'; winner: Color }
  | { status: 'timeout'; winner: Color }
  | { status: 'draw'; reason: DrawReason }

/** PGN result token. */
export type PgnResult = '1-0' | '0-1' | '1/2-1/2' | '*'

export function outcomeToPgnResult(outcome: GameOutcome): PgnResult {
  switch (outcome.status) {
    case 'ongoing':
      return '*'
    case 'draw':
      return '1/2-1/2'
    default:
      return outcome.winner === 'w' ? '1-0' : '0-1'
  }
}

export const opposite = (c: Color): Color => (c === 'w' ? 'b' : 'w')
