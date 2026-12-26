import { Chess } from 'chess.js'
import {
  outcomeToPgnResult,
  type Color,
  type GameOutcome,
  type MoveInput,
  type MoveRecord,
  type Piece,
  type PromotionPiece,
  type Square,
} from './types'

export interface PgnHeaders {
  Event?: string
  Site?: string
  Date?: string
  Round?: string
  White?: string
  Black?: string
  [key: string]: string | undefined
}

/**
 * One game of chess under full FIDE rules (castling, en passant, promotion,
 * checkmate, stalemate, threefold repetition, fifty-move rule, insufficient material).
 *
 * Thin wrapper over chess.js so the rest of the game depends on our own types,
 * and so match-level outcomes (resignation, timeout, agreed draw) live alongside rule outcomes.
 */
export class ChessMatch {
  private readonly chess: Chess
  private readonly startFen: string
  private records: MoveRecord[] = []
  private forcedOutcome: GameOutcome | null = null

  constructor(fen?: string) {
    this.chess = fen ? new Chess(fen) : new Chess()
    this.startFen = this.chess.fen()
  }

  get fen(): string {
    return this.chess.fen()
  }

  get turn(): Color {
    return this.chess.turn()
  }

  get history(): readonly MoveRecord[] {
    return this.records
  }

  get lastMove(): MoveRecord | undefined {
    return this.records[this.records.length - 1]
  }

  get inCheck(): boolean {
    return this.chess.inCheck()
  }

  pieceAt(square: Square): Piece | null {
    const p = this.chess.get(square)
    return p ? { type: p.type, color: p.color } : null
  }

  /** Rank 8 first, file a first (row 0 = a8..h8). */
  board(): (Piece | null)[][] {
    return this.chess.board().map((row) => row.map((p) => (p ? { type: p.type, color: p.color } : null)))
  }

  kingSquare(color: Color): Square | null {
    for (const row of this.chess.board()) {
      for (const p of row) {
        if (p && p.type === 'k' && p.color === color) return p.square as Square
      }
    }
    return null
  }

  pieces(color: Color): { square: Square; piece: Piece }[] {
    return this.chess.board().flatMap((row) =>
      row.flatMap((p) => (p?.color === color ? [{ square: p.square as Square, piece: { type: p.type, color } }] : [])),
    )
  }

  /** Squares of `by`'s pieces that attack `square`, or defend it if the piece there is their own. */
  attackers(square: Square, by: Color): Square[] {
    return this.chess.attackers(square, by) as Square[]
  }

  legalMoves(): MoveInput[] {
    if (this.isOver()) return []
    return this.chess.moves({ verbose: true }).map((m) => ({
      from: m.from as Square,
      to: m.to as Square,
      promotion: m.promotion as PromotionPiece | undefined,
    }))
  }

  /** Distinct destination squares for the piece on `from` (promotion variants collapsed). */
  legalTargets(from: Square): Square[] {
    if (this.isOver()) return []
    const targets = this.chess.moves({ square: from, verbose: true }).map((m) => m.to as Square)
    return [...new Set(targets)]
  }

  isPromotion(from: Square, to: Square): boolean {
    return this.chess.moves({ square: from, verbose: true }).some((m) => m.to === to && !!m.promotion)
  }

  /** Plays a move. Returns the record, or null if the move is illegal or the game is over. */
  move(input: MoveInput): MoveRecord | null {
    if (this.isOver()) return null
    let m
    try {
      m = this.chess.move({ from: input.from, to: input.to, promotion: input.promotion })
    } catch {
      return null
    }
    const record: MoveRecord = {
      from: m.from as Square,
      to: m.to as Square,
      san: m.san,
      color: m.color,
      piece: m.piece,
      captured: m.captured,
      promotion: m.promotion as PromotionPiece | undefined,
      fenAfter: m.after,
    }
    this.records.push(record)
    return record
  }

  /** Plays a move given in SAN ("Nf3", "exd5", "O-O", "e8=Q"). */
  moveSan(san: string): MoveRecord | null {
    if (this.isOver()) return null
    const match = this.chess.moves({ verbose: true }).find((m) => m.san === san || m.lan === san)
    return match
      ? this.move({ from: match.from as Square, to: match.to as Square, promotion: match.promotion as PromotionPiece })
      : null
  }

  undo(): MoveRecord | null {
    if (this.forcedOutcome) return null
    const m = this.chess.undo()
    if (!m) return null
    return this.records.pop() ?? null
  }

  resign(color: Color): void {
    if (!this.isOver()) this.forcedOutcome = { status: 'resignation', winner: color === 'w' ? 'b' : 'w' }
  }

  flagFall(color: Color): void {
    if (!this.isOver()) this.forcedOutcome = { status: 'timeout', winner: color === 'w' ? 'b' : 'w' }
  }

  agreeDraw(): void {
    if (!this.isOver()) this.forcedOutcome = { status: 'draw', reason: 'agreement' }
  }

  outcome(): GameOutcome {
    if (this.forcedOutcome) return this.forcedOutcome
    const c = this.chess
    if (c.isCheckmate()) return { status: 'checkmate', winner: c.turn() === 'w' ? 'b' : 'w' }
    if (c.isStalemate()) return { status: 'draw', reason: 'stalemate' }
    if (c.isInsufficientMaterial()) return { status: 'draw', reason: 'insufficient-material' }
    if (c.isThreefoldRepetition()) return { status: 'draw', reason: 'threefold-repetition' }
    if (c.isDrawByFiftyMoves()) return { status: 'draw', reason: 'fifty-move-rule' }
    return { status: 'ongoing' }
  }

  isOver(): boolean {
    return this.outcome().status !== 'ongoing'
  }

  pgn(headers: PgnHeaders = {}): string {
    // Replay onto a fresh instance so headers never leak between calls.
    const out = new Chess(this.startFen)
    for (const [k, v] of Object.entries(headers)) if (v !== undefined) out.setHeader(k, v)
    if (this.startFen !== new Chess().fen()) {
      out.setHeader('SetUp', '1')
      out.setHeader('FEN', this.startFen)
    }
    for (const r of this.records) out.move({ from: r.from, to: r.to, promotion: r.promotion })
    out.setHeader('Result', outcomeToPgnResult(this.outcome()))
    return out.pgn()
  }
}

/** A game from a set position with some moves already played. */
export function startingPosition({ fen, moves }: { fen?: string; moves?: string }): ChessMatch {
  const match = new ChessMatch(fen)
  for (const san of moves?.split(' ') ?? []) match.moveSan(san)
  return match
}

/** Reads a stored game back, with every move played. Null if the text is not a game. */
export function matchFromPgn(pgn: string): ChessMatch | null {
  try {
    const c = new Chess()
    c.loadPgn(pgn)
    const fen = c.getHeaders().FEN
    const match = new ChessMatch(fen || undefined)
    for (const m of c.history()) if (!match.moveSan(m)) return null
    return match
  } catch {
    return null
  }
}
