import { describe, expect, it } from 'vitest'
import { ChessMatch } from './ChessMatch'

const play = (m: ChessMatch, ...sans: string[]) => {
  for (const s of sans) expect(m.moveSan(s), `move ${s}`).not.toBeNull()
}

describe('ChessMatch rules', () => {
  it('starts with 20 legal moves, white to move', () => {
    const m = new ChessMatch()
    expect(m.turn).toBe('w')
    expect(m.legalMoves()).toHaveLength(20)
  })

  it('rejects illegal moves without changing state', () => {
    const m = new ChessMatch()
    const before = m.fen
    expect(m.move({ from: 'e2', to: 'e5' })).toBeNull()
    expect(m.fen).toBe(before)
  })

  it("detects fool's mate", () => {
    const m = new ChessMatch()
    play(m, 'f3', 'e5', 'g4', 'Qh4#')
    expect(m.outcome()).toEqual({ status: 'checkmate', winner: 'b' })
    expect(m.legalMoves()).toHaveLength(0)
    expect(m.move({ from: 'a2', to: 'a3' })).toBeNull()
  })

  it('supports castling', () => {
    const m = new ChessMatch('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
    expect(m.legalTargets('e1')).toEqual(expect.arrayContaining(['g1', 'c1']))
    play(m, 'O-O')
    expect(m.pieceAt('g1')).toEqual({ type: 'k', color: 'w' })
    expect(m.pieceAt('f1')).toEqual({ type: 'r', color: 'w' })
  })

  it('supports en passant', () => {
    const m = new ChessMatch()
    play(m, 'e4', 'a6', 'e5', 'd5')
    const rec = m.move({ from: 'e5', to: 'd6' })
    expect(rec?.captured).toBe('p')
    expect(m.pieceAt('d5')).toBeNull()
  })

  it('requires and applies promotion', () => {
    const m = new ChessMatch('8/P7/8/8/8/8/8/k6K w - - 0 1')
    expect(m.isPromotion('a7', 'a8')).toBe(true)
    expect(m.legalTargets('a7')).toEqual(['a8'])
    m.move({ from: 'a7', to: 'a8', promotion: 'n' })
    expect(m.pieceAt('a8')).toEqual({ type: 'n', color: 'w' })
  })

  it('detects stalemate', () => {
    const m = new ChessMatch('k7/8/1Q6/8/8/8/8/7K w - - 0 1')
    play(m, 'Qc7')
    expect(m.outcome()).toEqual({ status: 'draw', reason: 'stalemate' })
  })

  it('detects insufficient material', () => {
    const m = new ChessMatch('k7/8/8/8/8/8/1r6/K7 w - - 0 1')
    play(m, 'Kxb2')
    expect(m.outcome()).toEqual({ status: 'draw', reason: 'insufficient-material' })
  })

  it('detects threefold repetition', () => {
    const m = new ChessMatch()
    play(m, 'Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8')
    expect(m.outcome()).toEqual({ status: 'draw', reason: 'threefold-repetition' })
  })

  it('handles resignation and blocks further moves', () => {
    const m = new ChessMatch()
    play(m, 'e4')
    m.resign('b')
    expect(m.outcome()).toEqual({ status: 'resignation', winner: 'w' })
    expect(m.moveSan('e5')).toBeNull()
  })

  it('undoes moves', () => {
    const m = new ChessMatch()
    const start = m.fen
    play(m, 'e4', 'e5')
    m.undo()
    m.undo()
    expect(m.fen).toBe(start)
    expect(m.history).toHaveLength(0)
  })

  it('exports PGN with headers and result', () => {
    const m = new ChessMatch()
    play(m, 'f3', 'e5', 'g4', 'Qh4#')
    const pgn = m.pgn({ White: 'Sam', Black: 'Mike', Event: 'Casual game' })
    expect(pgn).toContain('[White "Sam"]')
    expect(pgn).toContain('[Result "0-1"]')
    expect(pgn).toContain('2. g4 Qh4# 0-1')
  })
})
