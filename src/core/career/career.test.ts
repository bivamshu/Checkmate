import { describe, expect, it } from 'vitest'
import { ChessMatch } from '../chess/ChessMatch'
import { newSave, type GameRecord } from '../save/schema'
import { achievements, tallies } from './career'
import { finishRound, isFinished, SAM, samsGame, standings, startTournament } from './tournament'

const field = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i === 0 ? SAM : `p${i}`, rating: 1000 + i * 50 }))
function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

describe('tournament', () => {
  it.each([6, 7, 8, 9, 10])('with %i players never repeats a game, balances colours and adds up', (n) => {
    for (let seed = 1; seed <= 20; seed++) {
      const rng = seeded(seed * 7919)
      let t = startTournament('x', field(n))
      const rounds = 4
      for (let i = 0; i < rounds; i++) {
        expect(isFinished(t, rounds)).toBe(false)
        const ids = t.rounds.at(-1)!.flatMap((g) => (g.black === null ? [g.white] : [g.white, g.black]))
        expect(ids.sort()).toEqual(field(n).map((p) => p.id).sort())
        expect(samsGame(t)?.black).not.toBeNull()
        t = finishRound(t, (['1-0', '0-1', '1/2-1/2'] as const)[Math.floor(rng() * 3)], rounds, rng)
      }
      expect(isFinished(t, rounds)).toBe(true)
      expect(t.rounds).toHaveLength(rounds)
      const games = t.rounds.flat().filter((g) => g.black !== null)
      const keys = games.map((g) => [g.white, g.black].sort().join())
      expect(new Set(keys).size).toBe(keys.length)
      for (const p of t.players) {
        const whites = games.filter((g) => g.white === p.id).length
        expect(Math.abs(whites - games.filter((g) => g.black === p.id).length)).toBeLessThanOrEqual(4)
      }
      const table = standings(t)
      expect(table.reduce((sum, r) => sum + r.score, 0)).toBe(t.rounds.flat().length)
      expect(table[0].place).toBe(1)
    }
  })
})

function record(moves: string, extra: Partial<GameRecord>): GameRecord {
  const m = new ChessMatch()
  for (const s of moves.split(' ')) m.moveSan(s)
  return { id: moves, playedAt: '', white: 'Sam', black: 'Mike', result: '1-0', reason: '', pgn: m.pgn({ White: 'Sam', Black: 'Mike' }), ...extra } as GameRecord
}

describe('career', () => {
  it('counts results by opponent, from old records without ids too', () => {
    const t = tallies([
      record('e4', { color: 'w', opponentId: 'mike' }),
      record('d4', { white: 'Mike', black: 'Sam' }),
      record('c4', { white: 'sam_from_upstairs', black: 'Mike', result: '1/2-1/2' }),
    ], { sam: 'Sam', mike: 'Mike' })
    expect(t.get('mike')).toEqual({ win: 1, loss: 1, draw: 1 })
  })

  it('earns achievements from the games', () => {
    const save = newSave()
    const earned = () => achievements(save, { sam: 'Sam', mike: 'Mike' }).filter((a) => a.earned).map((a) => a.id)
    expect(earned()).toEqual([])
    save.career.games.push(record('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', { color: 'w' }))
    expect(earned()).toEqual(['first', 'mate'])
  })
})
