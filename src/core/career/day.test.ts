import { describe, expect, it } from 'vitest'
import { ChessMatch } from '../chess/ChessMatch'
import { loadEvents, loadPeople } from '../content/loadContent'
import type { Candidate } from '../engine/search'
import type { TournamentState } from '../save/schema'
import { canDo, daring, drawish, foodGone, matchSituation, newsFrom, outlook, placed, playoffWith, prizes, rest, spend, stakes, tidy } from './day'
import { fieldFor, teamsFor } from './events'
import { behind, choice, glance, playOn, setOut, type LiveBoard } from './room'
import { askForBye, chance, finishRound, isFinished, performance, SAM, samsGame, standings, startTournament, teamScore } from './tournament'

const name = (id: string) => (id === SAM ? 'Sam' : id)
const field = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i === 0 ? SAM : `p${i}`, rating: 1000 + i * 50 }))
const game = (white: string, black: string | null, result: '1-0' | '0-1' | '1/2-1/2' | '*') => ({ white, black, result })
/** Three rounds done, Sam on 2, and the last round about to start. */
const lastRound = (): TournamentState => ({
  ...startTournament('x', field(4)),
  rounds: [
    [game(SAM, 'p1', '1-0'), game('p2', 'p3', '1-0')],
    [game(SAM, 'p3', '1-0'), game('p2', 'p1', '1-0')],
    [game('p2', SAM, '*'), game('p1', 'p3', '*')],
  ],
})

describe('chance', () => {
  it('gives the same answer to the same question, and spreads out', () => {
    expect(chance(5, 'a', 1)()).toBe(chance(5, 'a', 1)())
    const all = Array.from({ length: 2000 }, (_, i) => chance(i, 'x')())
    expect(all.reduce((a, b) => a + b) / all.length).toBeCloseTo(0.5, 1)
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...all)).toBeLessThan(1)
  })
})

describe('a round off', () => {
  it.each([1, 2, 4])('is worth half a point in round %i, and everybody else still plays', (round) => {
    let t = askForBye(startTournament('x', field(9)), round)
    for (let i = 1; i <= 5; i++) {
      expect(samsGame(t)!.black === null).toBe(i === round)
      t = finishRound(t, '0-1', 5, chance(i, 'r'))
    }
    expect(standings(t).reduce((n, r) => n + r.score, 0)).toBe(t.rounds.flat().length - 0.5)
    expect(isFinished(t, 5)).toBe(true)
  })

  it('can be changed back before the start', () => {
    const t = askForBye(askForBye(startTournament('x', field(8)), 1), null)
    expect(samsGame(t)!.black).not.toBeNull()
  })
})

describe('between rounds', () => {
  const t = () => rest(lastRound(), 35)
  it('spends minutes, once for each thing, and gives something for the next game', () => {
    const fed = spend(t(), 'eat')
    expect(fed).toMatchObject({ minutes: 25, ready: { guards: 1 } })
    expect(canDo(fed, 'eat')).toBe(false)
    expect(spend(t(), 'crowd', { well: true }).ready.hints).toBe(1)
    expect(spend(t(), 'crowd').ready.hints).toBe(0)
  })
  it('puts the pairings up near the end, and only then can he ask about anybody', () => {
    expect(canDo(t(), 'ask')).toBe(false)
    const later = spend(t(), 'blitz')
    expect(canDo(later, 'ask')).toBe(true)
    expect(spend(later, 'ask').ready.scouted).toBe('p2')
  })
  it('runs out of food', () => {
    const later = spend(spend(rest(lastRound(), 45), 'air'), 'crowd')
    expect(foodGone(later)).toBe(true)
    expect(spend(later, 'eat').ready.guards).toBe(0)
  })
})

describe('the last round', () => {
  it('knows what a result would mean', () => {
    const t = lastRound()
    expect(outlook(t, '0-1')).toMatchObject({ best: 1, worst: 1, shared: false })
    expect(outlook(t, '1/2-1/2')).toMatchObject({ best: 1, shared: true })
    expect(outlook(t, '1-0').best).toBe(2)
    expect(stakes(t, { rounds: 3 }, name)).toContain('Even a draw')
  })
  it('makes the leader want a draw', () => {
    const t = lastRound()
    t.rounds[0][0].result = '0-1'
    expect(drawish(t, { rounds: 3 }, 0)).toBeGreaterThan(drawish(t, { rounds: 4 }, 0))
  })
  it('needs a play-off when Sam is level at the top, and counts it', () => {
    const t = finishRound(lastRound(), '1/2-1/2', 3)
    expect(playoffWith(t, { rounds: 3, playoff: true })).toBe('p2')
    expect(playoffWith(t, { rounds: 3 })).toBeNull()
    expect(placed({ ...t, playoff: { opponent: 'p2', result: '1-0' } })[0].id).toBe(SAM)
    expect(placed({ ...t, playoff: { opponent: 'p2', result: '0-1' } }).slice(0, 2).map((r) => r.id)).toEqual(['p2', SAM])
  })
})

describe('prizes', () => {
  it('gives nobody two, and only gives what is on the table', () => {
    for (const event of loadEvents().filter((e) => !e.against)) {
      for (let seed = 1; seed < 15; seed++) {
        let t = startTournament(event.id, fieldFor(event, loadPeople(), 22, {}, 1100), { seed })
        for (let i = 0; i < event.rounds; i++) t = finishRound(t, '1-0', event.rounds, chance(seed, i))
        const list = prizes(t, event, name)
        expect(new Set(list.map((p) => p.who)).size).toBe(list.length)
        expect(list[0]).toMatchObject({ id: 'first', who: standings(t)[0].id })
        for (const p of list) expect(p.what).toBe(event.prizes[p.id])
      }
    }
  })
  it('likes a win from behind', () => {
    const legal = 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#'.split(' ')
    // Too short to be anybody's best game.
    expect(daring({ round: 1, white: 'a', black: 'b', moves: legal, result: '1-0' })).toBe(0)
    expect(daring({ round: 1, white: 'a', black: 'b', moves: legal, result: '1/2-1/2' })).toBe(0)
  })
  it('works out how well he played', () => {
    expect(performance(startTournament('x', field(4)))).toBeNull()
    expect(performance(finishRound(lastRound(), '0-1', 3))).toBe(1100 + 400)
  })
})

describe('the other boards', () => {
  const t = () => startTournament('x', field(8), { seed: 3 })
  const first = (fen: string): Promise<Candidate[]> => Promise.resolve([{ move: new ChessMatch(fen).legalMoves()[0], score: 0 } as Candidate])
  const player = () => ({ rating: 1200 })

  it('leaves Sam’s own board out', () => {
    const boards = setOut(t())
    expect(boards).toHaveLength(3)
    expect(boards.flatMap((b) => [b.white, b.black])).not.toContain(SAM)
  })
  it('plays every game to an end, legally, and stops there', async () => {
    const rng = chance(9, 'room')
    let b = setOut(t(), false)[0]
    let n = 0
    while (b.result === '*' && n++ < 400) b = await playOn(b, player, first, rng)
    expect(b.result).not.toBe('*')
    const m = new ChessMatch()
    for (const san of b.moves) expect(m.moveSan(san)).toBeTruthy()
    expect(m.fen).toBe(b.fen)
    expect(await playOn(b, player, first, rng)).toBe(b)
    expect(glance(b, name)).toMatch(/won|Half/)
  })
  it('ends a game when a phone goes', async () => {
    const b: LiveBoard = { ...setOut(t(), false)[0], phone: { who: 'w', ply: 0 } }
    const after = await playOn(b, player, first)
    expect(after).toMatchObject({ result: '0-1', how: 'phone' })
    expect(newsFrom(b, after, [b], () => 1000, name, 1)).toContain('phone')
  })
  it('keeps up with Sam, and no more', () => {
    const boards = setOut(t()).map((b) => ({ ...b, pace: 1 }))
    expect(behind(boards, 0)).toBe(-1)
    expect(behind(boards, 1)).toBe(0)
  })
  it('makes a weak player miss more than a strong one', () => {
    const legal = new ChessMatch().legalMoves()
    const list = [0, -80, -160].map((score, i) => ({ move: legal[i], score }) as Candidate)
    const best = (rating: number) => Array.from({ length: 500 }, (_, i) => choice(list, legal, rating, chance(i, 'c'))).filter((m) => m === legal[0]).length
    expect(best(2200)).toBeGreaterThan(best(1400))
    expect(best(1400)).toBeGreaterThan(best(700))
  })
  it('counts the results that were played', () => {
    const start = t()
    const boards = setOut(start)
    const done = finishRound(start, '1-0', 1, () => 0, new Map(boards.map((b) => [b.white, '1/2-1/2' as const])))
    for (const b of boards) expect(done.rounds[0].find((g) => g.white === b.white)!.result).toBe('1/2-1/2')
  })
})

describe('a team match', () => {
  const event = loadEvents().find((e) => e.against)!
  const start = (seed: number) => startTournament(event.id, fieldFor(event, loadPeople(), 6, {}, 1000), { seed, teams: teamsFor(event, 6) })
  it('is one game each, and gives Sam both colours in time', () => {
    expect(start(1).rounds[0]).toHaveLength(4)
    expect(new Set([1, 2].map((s) => samsGame(start(s))!.white === SAM)).size).toBe(2)
    expect(isFinished(finishRound(start(1), '1-0', event.rounds), event.rounds)).toBe(true)
  })
  it('adds up, and says what is needed', () => {
    const t = start(2)
    const boards = setOut(t, false)
    const ours = new Set(t.teams![0])
    const win = (b: LiveBoard, us: boolean): LiveBoard => ({ ...b, result: ours.has(b.white) === us ? '1-0' : '0-1' })
    expect(matchSituation(t, [win(boards[0], true), win(boards[1], true), win(boards[2], false)])).toContain('Half a point would win it')
    expect(matchSituation(t, [win(boards[0], true), win(boards[1], false), win(boards[2], false)])).toContain('got to win')
    expect(matchSituation(t, boards)).toContain('4 still going')
    const [us, them] = teamScore(finishRound(t, '1-0', 1))
    expect(us + them).toBe(4)
  })
})

it('gives people without names a small letter in the middle of a sentence', () => {
  expect(tidy('Somebody beat The vicar. The dentist saw.')).toBe('Somebody beat the vicar. The dentist saw.')
})
