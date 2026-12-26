import { describe, expect, it } from 'vitest'
import { startingPosition } from '../chess/ChessMatch'
import { matchFromPgn } from '../chess/ChessMatch'
import { reviewGame } from '../review/review'
import { DEFAULT_SETTINGS, levelFor, loadSettings, saveSettings } from '../settings/settings'
import { isAnswer } from '../training/training'
import { ideaOf } from './ideas'
import { parseCandidates } from './search'
import { pickByStyle, type Style } from './style'

const calm: Style = { attack: 0, safety: 0, trades: 0, tricks: 0, leeway: 50 }
const at = (moves: string) => startingPosition({ moves }).fen
const line = (n: number, score: string, pv: string) => `info depth 9 seldepth 12 multipv ${n} score ${score} nodes 10 pv ${pv}`

describe('parseCandidates', () => {
  it('keeps the deepest line for each move, best first, and skips bounds', () => {
    const c = parseCandidates([line(1, 'cp 10', 'a2a3'), line(2, 'cp -5', 'd2d4 d7d5'), line(1, 'cp 30', 'e2e4 e7e5'), line(1, 'cp 90 lowerbound', 'h2h4')])
    expect(c.map((x) => [x.move.to, x.score])).toEqual([['e4', 30], ['d4', -5]])
    const [mate] = parseCandidates([line(1, 'mate 2', 'e2e4')])
    expect(mate.mate).toBe(2)
    expect(mate.score).toBeGreaterThan(9000)
  })
})

describe('style', () => {
  const fen = at('e4 e5 Nf3 Nc6 Bc4 Nf6')
  const castle = line(1, 'cp 30', 'e1g1')
  const attack = line(2, 'cp 20', 'f3g5')
  const cs = parseCandidates([castle, attack])
  it('prefers what the character likes, within the leeway', () => {
    const pick = (s: Partial<Style>, chosen = cs[0].move) => pickByStyle(fen, chosen, cs, { ...calm, ...s }, () => 0).to
    expect(pick({ attack: 1 })).toBe('g5')
    expect(pick({ safety: 1 }, cs[1].move)).toBe('g1')
    expect(pick({ attack: 1, leeway: 5 })).toBe('g1')
  })
  it('never gives up a mate or steps outside the candidates', () => {
    const mates = parseCandidates([line(1, 'mate 1', 'e1g1'), attack])
    expect(pickByStyle(fen, mates[0].move, mates, { ...calm, attack: 1, leeway: 9999 }, () => 0).to).toBe('g1')
    expect(pickByStyle(fen, { from: 'a2', to: 'a3' }, cs, { ...calm, attack: 1 }, () => 0).to).toBe('a3')
  })
})

describe('ideas', () => {
  const idea = (moves: string, pv: string, score = 'cp 100') => ideaOf(at(moves), parseCandidates([line(1, score, pv)])[0])
  it('names what a move is for', () => {
    expect(idea('e4 e5 Bc4 Nc6 Qh5 Nf6', 'h5f7', 'mate 1')).toBe('mate')
    expect(idea('e4 e5 Nf3 Nc6 Bc4 Bc5', 'e1g1')).toBe('castle')
    expect(idea('e4 e5', 'g1f3')).toBe('develop')
  })
})

describe('puzzles', () => {
  it('takes any checkmate, and otherwise only the answer', () => {
    const p = { id: 'x', fen: '7k/5K2/8/6Q1/8/8/8/8 w - - 0 1', line: 'Qg7#' }
    expect(isAnswer(p, 0, { from: 'g5', to: 'h4' })).toBe(true)
    expect(isAnswer(p, 0, { from: 'g5', to: 'g4' })).toBe(false)
  })
})

describe('review', () => {
  it('points at the costliest move and says what was there', async () => {
    const m = startingPosition({ moves: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qe2' })
    const game = matchFromPgn(m.pgn({}))!
    const moments = await reviewGame(game, startingPosition({}).fen, 'w', async (fen) =>
      parseCandidates([fen === at('e4 e5 Bc4 Nc6 Qh5 Nf6') ? line(1, 'mate 1', 'h5f7') : line(1, 'cp 0', 'a2a3')]))
    expect(moments).toMatchObject([{ ply: 6, kind: 'missed', played: 'Qe2', better: 'Qxf7#' }])
  })
})

describe('settings', () => {
  function storage(first?: string) {
    const m = new Map(first ? [['checkmate.settings', first]] : [])
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
  }
  it('survive a reload, and ignore damage', () => {
    const s = storage()
    saveSettings(s, { ...DEFAULT_SETTINGS, difficulty: 'story' })
    expect(loadSettings(s).difficulty).toBe('story')
    expect(loadSettings(storage('{oops'))).toEqual(DEFAULT_SETTINGS)
    expect(loadSettings(storage('{"difficulty":"impossible","sounds":"yes"}'))).toEqual(DEFAULT_SETTINGS)
  })
  it('move opponents one level, and stop at the ends', () => {
    expect(levelFor('medium', 'story').id).toBe('easy')
    expect(levelFor('beginner', 'story').id).toBe('beginner')
    expect(levelFor('master', 'challenge').id).toBe('master')
  })
})
