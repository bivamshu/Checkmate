import { describe, expect, it } from 'vitest'
import { ChessMatch } from '../chess/ChessMatch'
import { lostPieces, materialLead } from '../chess/material'
import { bookMove } from './book'

describe('bookMove', () => {
  const lines = ['e4 e5 Nf3 Nc6', 'd4 d5']
  it('follows a matching line and stops when the game leaves it', () => {
    expect(bookMove(lines, ['e4'])).toBe('e5')
    expect(bookMove(lines, ['e4', 'e5', 'Nf3'])).toBe('Nc6')
    expect(bookMove(lines, ['e4', 'e5', 'Bc4'])).toBeNull()
    expect(bookMove(lines, ['d4', 'd5'])).toBeNull()
  })
})

describe('material', () => {
  it('lists captured pieces and the lead', () => {
    const m = new ChessMatch()
    expect(lostPieces(m, 'w')).toEqual([])
    for (const san of ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qxg2', 'Bxg2']) expect(m.moveSan(san)).not.toBeNull()
    expect(lostPieces(m, 'b')).toEqual(['q', 'p'])
    expect(lostPieces(m, 'w')).toEqual(['p', 'p'])
    expect(materialLead(m, 'w')).toBe(8)
    expect(materialLead(m, 'b')).toBe(-8)
  })

  it('does not count a promoted pawn as captured', () => {
    const m = new ChessMatch('4k3/8/8/8/8/8/PPPPPPP1/RNBQKBNR w KQ - 0 1')
    expect(lostPieces(m, 'w')).toEqual(['p'])
    expect(lostPieces(new ChessMatch('4k3/8/8/8/8/8/PPPPPPP1/RNBQKBNQ w Q - 0 1'), 'w')).toEqual(['r'])
  })
})
