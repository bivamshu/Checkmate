// A small Swiss tournament: everyone plays every round against someone on the same score.
import type { PgnResult } from '../chess/types'
import type { TournamentPlayer, TournamentState, TournamentStateV3 } from '../save/schema'

export const SAM = 'sam'

export interface Standing {
  id: string
  rating: number
  score: number
  /** Sum of opponents' scores, to separate players on the same score. */
  tieBreak: number
  place: number
}

const points = (r: PgnResult, white: boolean) => (r === '1/2-1/2' ? 0.5 : r === (white ? '1-0' : '0-1') ? 1 : 0)

export function standings(t: Pick<TournamentStateV3, 'players' | 'rounds'>): Standing[] {
  const score = new Map(t.players.map((p) => [p.id, 0]))
  const met = new Map<string, string[]>(t.players.map((p) => [p.id, []]))
  const add = (id: string, n: number) => score.set(id, score.get(id)! + n)
  for (const g of t.rounds.flat()) {
    if (g.black === null) {
      add(g.white, g.result === '1/2-1/2' ? 0.5 : 1)
      continue
    }
    if (g.result === '*') continue
    add(g.white, points(g.result, true))
    add(g.black, points(g.result, false))
    met.get(g.white)!.push(g.black)
    met.get(g.black)!.push(g.white)
  }
  const rows = t.players
    .map((p) => ({ ...p, score: score.get(p.id)!, tieBreak: met.get(p.id)!.reduce((n, o) => n + score.get(o)!, 0), place: 0 }))
    .sort((a, b) => b.score - a.score || b.tieBreak - a.tieBreak || b.rating - a.rating)
  rows.forEach((r, i) => {
    const above = rows[i - 1]
    r.place = above && above.score === r.score && above.tieBreak === r.tieBreak ? above.place : i + 1
  })
  return rows
}

/** Pairs the next round: same scores together, the top half of each score against the bottom half, no rematches if they can be avoided, colours balanced. */
export function pair(t: TournamentState): { white: string; black: string | null; result: PgnResult }[] {
  const games = t.rounds.flat()
  const played = (a: string, b: string) => games.some((g) => (g.white === a && g.black === b) || (g.white === b && g.black === a))
  const whites = (id: string) => games.filter((g) => g.white === id && g.black).length - games.filter((g) => g.black === id).length
  const table = standings(t)
  const scoreOf = new Map(table.map((s) => [s.id, s.score]))
  let order = table.map((s) => s.id)
  const out: { white: string; black: string | null; result: PgnResult }[] = []
  if (t.bye === t.rounds.length + 1) {
    order = order.filter((id) => id !== SAM)
    out.push({ white: SAM, black: null, result: '1/2-1/2' })
  }
  if (order.length % 2 === 1) {
    // The lowest player who has not had a free point yet sits out; Sam only if there is no one else.
    const free = [...order].reverse().filter((id) => !games.some((g) => g.white === id && g.black === null))
    const bye = free.find((id) => id !== SAM) ?? free[0] ?? order[order.length - 1]
    order = order.filter((id) => id !== bye)
    out.push({ white: bye, black: null, result: '1-0' })
  }
  // In a small field, don't use up the games that would make the next round possible.
  const leavesARound = (pairs: Pairs) => {
    const now = new Set(pairs.flatMap(([a, b]) => [`${a} ${b}`, `${b} ${a}`]))
    return match(order, (a, b) => played(a, b) || now.has(`${a} ${b}`), scoreOf) !== null
  }
  const pairs = (order.length <= 8 ? match(order, played, scoreOf, leavesARound) : null) ?? match(order, played, scoreOf) ?? match(order, () => false, scoreOf)!
  for (const [a, b] of pairs) {
    const aWhite = whites(a) === whites(b) ? (t.rounds.length + order.indexOf(a)) % 2 === 0 : whites(a) < whites(b)
    out.push({ white: aWhite ? a : b, black: aWhite ? b : a, result: '*' })
  }
  // Top board first, and anyone sitting out at the bottom.
  return [...out.filter((g) => g.black !== null), ...out.filter((g) => g.black === null)]
}

type Pairs = [string, string][]

/** Pairs everybody without breaking `barred`, taking the first way that `suits`. */
function match(
  ids: string[],
  barred: (a: string, b: string) => boolean,
  scoreOf: ReadonlyMap<string, number>,
  suits: (pairs: Pairs) => boolean = () => true,
  soFar: Pairs = [],
): Pairs | null {
  if (ids.length === 0) return suits(soFar) ? soFar : null
  const [first, ...rest] = ids
  const same = rest.filter((id) => scoreOf.get(id) === scoreOf.get(first))
  // From the middle of the group down, then back up, then whoever is next.
  const from = Math.max(0, Math.ceil((same.length + 1) / 2) - 1)
  for (const other of [...same.slice(from), ...same.slice(0, from).reverse(), ...rest.slice(same.length)]) {
    if (barred(first, other)) continue
    const all = match(rest.filter((id) => id !== other), barred, scoreOf, suits, [...soFar, [first, other]])
    if (all) return all
  }
  return null
}

/** A likely result between two characters, from their ratings. */
export function simulate(white: number, black: number, rng: () => number = Math.random): PgnResult {
  const expected = 1 / (1 + 10 ** ((black - white - 30) / 400))
  const draw = 0.22 * (1 - Math.abs(expected - 0.5) * 2)
  const r = rng()
  if (r < expected - draw / 2) return '1-0'
  return r < expected + draw / 2 ? '1/2-1/2' : '0-1'
}

/** The same numbers every time for the same tournament and the same question. */
export function chance(seed: number, ...about: (string | number)[]): () => number {
  let h = seed ^ 0x9e3779b9
  for (const c of about.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let x = Math.imul(h ^ (h >>> 15), 1 | h)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

interface StartOptions {
  bye?: number | null
  seed?: number
  teams?: [string[], string[]]
}

/** The day before the first bell. In a team match there is one round, board against board. */
export function startTournament(eventId: string, players: TournamentPlayer[], { bye = null, seed = 1, teams }: StartOptions = {}): TournamentState {
  const t: TournamentState = {
    id: `${eventId}-${seed}`, eventId, players, rounds: [], stage: 'arrive', seed, bye, minutes: 0, done: [],
    ready: { guards: 0, hints: 0, scouted: null }, games: [], playoff: null, ...(teams && { teams }),
  }
  t.rounds.push(teams ? teams[0].map((id, i) => ((i + seed) % 2 ? { white: teams[1][i], black: id, result: '*' as const } : { white: id, black: teams[1][i], result: '*' as const })) : pair(t))
  return t
}

/** Sam can still ask to sit a round out, once, for half a point. Never the last one. */
export function askForBye(t: TournamentState, round: number | null): TournamentState {
  const next = { ...t, bye: round }
  return round === 1 || t.bye === 1 ? { ...next, rounds: [pair({ ...next, rounds: [] })] } : next
}

export function samsGame(t: TournamentState) {
  return t.rounds.at(-1)?.find((g) => g.white === SAM || g.black === SAM) ?? null
}

/**
 * Enters Sam's result and the other boards', and pairs the next round if there is one.
 * Boards without a result are decided from the ratings.
 */
export function finishRound(
  t: TournamentState,
  sams: PgnResult,
  totalRounds: number,
  rng: () => number = Math.random,
  others: ReadonlyMap<string, PgnResult> = new Map(),
): TournamentState {
  const rating = (id: string) => t.players.find((p) => p.id === id)!.rating
  const last = t.rounds.at(-1)!.map((g) => {
    if (g.black === null || g.result !== '*') return g
    if (g.white === SAM || g.black === SAM) return { ...g, result: sams }
    const played = others.get(g.white)
    return { ...g, result: played && played !== '*' ? played : simulate(rating(g.white), rating(g.black), rng) }
  })
  const next = { ...t, rounds: [...t.rounds.slice(0, -1), last] }
  if (next.rounds.length < totalRounds) next.rounds.push(pair(next))
  return next
}

export const isFinished = (t: TournamentState, totalRounds: number) =>
  t.rounds.length >= totalRounds && t.rounds.at(-1)!.every((g) => g.result !== '*')

/** Points for each side of a team match so far. */
export function teamScore(t: TournamentState): [number, number] {
  const ours = new Set(t.teams?.[0])
  return t.rounds.flat().reduce<[number, number]>(
    ([a, b], g) => {
      if (g.result === '*' || g.black === null) return [a, b]
      const n = points(g.result, ours.has(g.white))
      return [a + n, b + 1 - n]
    },
    [0, 0],
  )
}

/** How strong Sam's results were, as a rating. Null until he has played somebody. */
export function performance(t: TournamentState, id = SAM): number | null {
  const games = t.rounds.flat().filter((g) => g.black !== null && g.result !== '*' && (g.white === id || g.black === id))
  if (games.length === 0) return null
  const rating = (p: string) => t.players.find((x) => x.id === p)!.rating
  const average = games.reduce((n, g) => n + rating(g.white === id ? g.black! : g.white), 0) / games.length
  const score = games.reduce((n, g) => n + points(g.result, g.white === id), 0)
  return Math.round(average + (400 * (2 * score - games.length)) / games.length)
}

export { points }
