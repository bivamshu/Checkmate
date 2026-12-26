// The other boards. They are real games, played a move at a time while Sam plays his.
import { ChessMatch } from '../chess/ChessMatch'
import { materialLead } from '../chess/material'
import type { MoveInput, PgnResult } from '../chess/types'
import { bookMove } from '../engine/book'
import type { Candidate } from '../engine/search'
import type { TournamentState } from '../save/schema'
import { chance, SAM } from './tournament'

const START = new ChessMatch().fen

export type Ending = 'mate' | 'resigned' | 'draw' | 'phone' | 'time'

export interface LiveBoard {
  /** Counted from 1, at the top. */
  board: number
  white: string
  black: string
  moves: string[]
  /** The position now, so that nobody has to play it through again. */
  fen: string
  result: PgnResult
  how?: Ending
  /** How quickly these two play, compared with Sam. */
  pace: number
  /** Whose phone is going to go, and when. */
  phone?: { who: 'w' | 'b'; ply: number }
}

/** Sets out every board but Sam's. In one round of a tournament somebody may forget to switch a phone off. */
export function setOut(t: TournamentState, phones = true): LiveBoard[] {
  const round = t.rounds.length
  const boards = t.rounds.at(-1)!.flatMap((g, i): LiveBoard[] => {
    if (g.black === null || g.white === SAM || g.black === SAM) return []
    return [{ board: i + 1, white: g.white, black: g.black, moves: [], fen: START, result: '*', pace: 0.75 + chance(t.seed, round, 'pace', i)() * 0.6 }]
  })
  const rng = chance(t.seed, 'phone')
  const inRound = 2 + Math.floor(rng() * 3)
  if (phones && rng() < 0.45 && inRound === round && boards.length > 1) {
    const b = boards[Math.floor(rng() * boards.length)]
    b.phone = { who: rng() < 0.5 ? 'w' : 'b', ply: 16 + Math.floor(rng() * 20) }
  }
  return boards
}

const LONGEST = 170
const cap = (n: number) => Math.max(-1200, Math.min(1200, n))
/** A bell curve, near enough. */
const wobble = (rng: () => number) => (rng() + rng() + rng() + rng() - 2) * 1.73

/** A move for a player of this rating: the weaker they are, the less sure they are which move is best. */
export function choice(candidates: readonly Candidate[], legal: readonly MoveInput[], rating: number, rng: () => number): MoveInput {
  if (candidates.length === 0 || rng() < 0.22 * Math.max(0, Math.min(1, (1500 - rating) / 1000)) ** 2) return legal[Math.floor(rng() * legal.length)]
  const doubt = 12 + 170 * Math.max(0, Math.min(1, (2200 - rating) / 1500)) ** 1.3
  let best = candidates[0]
  let bestValue = -Infinity
  for (const c of candidates) {
    const value = cap(c.score) + wobble(rng) * doubt
    if (value > bestValue) [best, bestValue] = [c, value]
  }
  return best.move
}

export interface RoomPlayer {
  rating: number
  openings?: { w: string[]; b: string[] }
}

const winFor = (c: 'w' | 'b'): PgnResult => (c === 'w' ? '1-0' : '0-1')

/** The same four moves three times over: nobody's getting anywhere. */
const goingRound = (moves: readonly string[]) => moves.length >= 12 && moves.slice(-8).every((m, i) => m === moves[moves.length - 12 + i])

/** Plays one move on a board, or ends the game. */
export async function playOn(
  b: LiveBoard,
  player: (id: string) => RoomPlayer,
  analyse: (fen: string) => Promise<Candidate[]>,
  rng: () => number = Math.random,
): Promise<LiveBoard> {
  if (b.result !== '*') return b
  const match = new ChessMatch(b.fen)
  const turn = match.turn
  const ply = b.moves.length
  const other = turn === 'w' ? 'b' : 'w'
  if (b.phone && ply >= b.phone.ply) return { ...b, result: winFor(b.phone.who === 'w' ? 'b' : 'w'), how: 'phone' }
  const me = player(turn === 'w' ? b.white : b.black)
  const after = (san: string): LiveBoard => {
    const o = match.outcome()
    const next = { ...b, moves: [...b.moves, san], fen: match.fen }
    if (o.status === 'checkmate') return { ...next, result: winFor(o.winner), how: 'mate' }
    return o.status === 'draw' || goingRound(next.moves) ? { ...next, result: '1/2-1/2', how: 'draw' } : next
  }
  const book = bookMove(me.openings?.[turn] ?? [], b.moves, rng)
  const booked = book && match.moveSan(book)
  if (booked) return after(booked.san)

  const candidates = await analyse(match.fen)
  const score = candidates[0]?.score ?? 0
  if (ply >= LONGEST) {
    // Both flags are hanging. Whoever is clearly better gets there.
    return Math.abs(score) < 150 ? { ...b, result: '1/2-1/2', how: 'draw' } : { ...b, result: winFor(score > 0 ? turn : other), how: 'time' }
  }
  if (ply > 24 && score <= -700 && me.rating >= 950 && rng() < 0.35) return { ...b, result: winFor(other), how: 'resigned' }
  if (ply > 56 && Math.abs(score) <= 40 && rng() < 0.12) return { ...b, result: '1/2-1/2', how: 'draw' }
  return after(match.move(choice(candidates, match.legalMoves(), me.rating, rng))!.san)
}

/** Which board should move next, if any, for the room to keep up with Sam. */
export function behind(boards: readonly LiveBoard[], samsPly: number): number {
  let worst = -1
  let gap = 0
  boards.forEach((b, i) => {
    const d = b.result === '*' ? samsPly * b.pace - b.moves.length : 0
    if (d > gap) [worst, gap] = [i, d]
  })
  return worst
}

/** The board that is furthest behind the others, once Sam has nothing to do but look. */
export function slowest(boards: readonly LiveBoard[]): number {
  let at = -1
  boards.forEach((b, i) => {
    if (b.result === '*' && (at < 0 || b.moves.length / b.pace < boards[at].moves.length / boards[at].pace)) at = i
  })
  return at
}

/** How a board looks from a chair's width away, without stopping for long. */
export function glance(b: LiveBoard, name: (id: string) => string): string {
  if (b.result !== '*') {
    if (b.result === '1/2-1/2') return 'They’ve shaken hands. Half each.'
    return `${name(b.result === '1-0' ? b.white : b.black)} won.`
  }
  if (b.moves.length === 0) return 'They’re still writing their names.'
  const m = new ChessMatch(b.fen)
  const lead = materialLead(m, 'w')
  if (m.inCheck) return `${name(m.turn === 'w' ? b.white : b.black)} is in check.`
  if (Math.abs(lead) >= 5) return `${name(lead > 0 ? b.white : b.black)} has a lot more left.`
  if (Math.abs(lead) >= 2) return `${name(lead > 0 ? b.white : b.black)} is a bit ahead.`
  return b.moves.length > 60 ? 'There’s hardly anything left, and they’re both looking at it.' : 'You can’t tell.'
}
