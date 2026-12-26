// A small Swiss tournament: everyone plays every round against someone on the same score.
import type { PgnResult } from '../chess/types'
import type { TournamentPlayer, TournamentState } from '../save/schema'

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

export function standings(t: TournamentState): Standing[] {
  const score = new Map(t.players.map((p) => [p.id, 0]))
  const met = new Map<string, string[]>(t.players.map((p) => [p.id, []]))
  const add = (id: string, n: number) => score.set(id, score.get(id)! + n)
  for (const g of t.rounds.flat()) {
    if (g.black === null) {
      add(g.white, 1)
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

/** Pairs the next round: same scores together, no rematches if they can be avoided, colours balanced. */
export function pair(t: TournamentState): { white: string; black: string | null; result: PgnResult }[] {
  const games = t.rounds.flat()
  const played = (a: string, b: string) => games.some((g) => (g.white === a && g.black === b) || (g.white === b && g.black === a))
  const whites = (id: string) => games.filter((g) => g.white === id && g.black).length - games.filter((g) => g.black === id).length
  let order = standings(t).map((s) => s.id)
  const out: { white: string; black: string | null; result: PgnResult }[] = []
  if (order.length % 2 === 1) {
    // The lowest player who has not had a free point yet sits out; Sam only if there is no one else.
    const free = [...order].reverse().filter((id) => !games.some((g) => g.white === id && g.black === null))
    const bye = free.find((id) => id !== SAM) ?? free[0] ?? order[order.length - 1]
    order = order.filter((id) => id !== bye)
    out.push({ white: bye, black: null, result: '1-0' })
  }
  const pairs = match(order, played) ?? match(order, () => false)!
  for (const [a, b] of pairs) {
    const aWhite = whites(a) === whites(b) ? (t.rounds.length + order.indexOf(a)) % 2 === 0 : whites(a) < whites(b)
    out.push({ white: aWhite ? a : b, black: aWhite ? b : a, result: '*' })
  }
  return out
}

function match(ids: string[], barred: (a: string, b: string) => boolean): [string, string][] | null {
  if (ids.length === 0) return []
  const [first, ...rest] = ids
  for (const other of rest) {
    if (barred(first, other)) continue
    const tail = match(rest.filter((id) => id !== other), barred)
    if (tail) return [[first, other], ...tail]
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

export function startTournament(eventId: string, players: TournamentPlayer[]): TournamentState {
  const t: TournamentState = { eventId, players, rounds: [] }
  t.rounds.push(pair(t))
  return t
}

export function samsGame(t: TournamentState) {
  return t.rounds.at(-1)?.find((g) => g.white === SAM || g.black === SAM) ?? null
}

/** Enters Sam's result, plays out the other boards, and pairs the next round if there is one. */
export function finishRound(t: TournamentState, sams: PgnResult, totalRounds: number, rng: () => number = Math.random): TournamentState {
  const rating = (id: string) => t.players.find((p) => p.id === id)!.rating
  const last = t.rounds.at(-1)!.map((g) => {
    if (g.black === null || g.result !== '*') return g
    if (g.white === SAM || g.black === SAM) return { ...g, result: sams }
    return { ...g, result: simulate(rating(g.white), rating(g.black), rng) }
  })
  const next = { ...t, rounds: [...t.rounds.slice(0, -1), last] }
  if (next.rounds.length < totalRounds) next.rounds.push(pair(next))
  return next
}

export const isFinished = (t: TournamentState, totalRounds: number) =>
  t.rounds.length >= totalRounds && t.rounds.at(-1)!.every((g) => g.result !== '*')
