// Everything in a tournament day that isn't chess: the time between rounds, what's at stake, the talk and the prizes.
import { ChessMatch } from '../chess/ChessMatch'
import { materialLead } from '../chess/material'
import type { PgnResult } from '../chess/types'
import type { TournamentGame, TournamentState } from '../save/schema'
import type { People } from '../people/people'
import type { ClubEvent } from './events'
import type { LiveBoard } from './room'
import { chance, isFinished, points, SAM, samsGame, standings, type Standing } from './tournament'

type Name = (id: string) => string

// ---- between rounds ----

export type Doing = 'postmortem' | 'eat' | 'crowd' | 'blitz' | 'air' | 'ask'
export const COST: Record<Doing, number> = { postmortem: 15, eat: 10, crowd: 10, blitz: 15, air: 5, ask: 10 }
/** The pairings for the next round go up when this much time is left. */
export const PAIRINGS_AT = 20
/** The food has gone after this many other things. */
const FOOD_LASTS = 2

export const pairingsUp = (t: TournamentState) => t.minutes <= PAIRINGS_AT
export const foodGone = (t: TournamentState) => t.done.length >= FOOD_LASTS && !t.done.includes('eat')

/** Whether Sam can do something now. Each thing can be done once between two rounds. */
export function canDo(t: TournamentState, what: Doing): boolean {
  if (t.done.includes(what) || t.minutes < COST[what]) return false
  if (what === 'ask') return pairingsUp(t) && !!samsGame(t)?.black
  if (what === 'postmortem') return (lastGame(t)?.moves.length ?? 0) >= 16
  return true
}

/** Spends the time, and adds what Sam gets out of it to his next game. */
export function spend(t: TournamentState, what: Doing, went: { well?: boolean } = {}): TournamentState {
  const ready = { ...t.ready }
  if (what === 'eat' && !foodGone(t)) ready.guards += 1
  if ((what === 'crowd' || what === 'postmortem') && went.well) ready.hints += 1
  if (what === 'ask') ready.scouted = opponentOf(t)
  return { ...t, minutes: t.minutes - COST[what], done: [...t.done, what], ready }
}

/** Starts the break after a round. */
export const rest = (t: TournamentState, minutes: number): TournamentState => ({ ...t, stage: 'break', minutes, done: [], ready: { guards: 0, hints: 0, scouted: null } })

export function opponentOf(t: TournamentState): string | null {
  const g = samsGame(t)
  return !g || g.black === null ? null : g.white === SAM ? g.black : g.white
}

/** Sam's game in the round before this one. */
export function lastGame(t: TournamentState): TournamentGame | null {
  return t.games.findLast((g) => (g.white === SAM || g.black === SAM) && (g.round === t.rounds.length - 1 || g.round === t.rounds.length)) ?? null
}

/** Someone who'd like a quick game: never the next opponent. */
export function forBlitz(t: TournamentState, people: People): string | null {
  const next = opponentOf(t)
  const others = t.players.map((p) => p.id).filter((id) => id !== SAM && id !== next && people[id])
  if (others.length === 0) return null
  return others[Math.floor(chance(t.seed, t.rounds.length, 'blitz')() * others.length)]
}

// ---- what's at stake ----

const half = (n: number) => `${Math.floor(n) || (n % 1 ? '' : 0)}${n % 1 ? '½' : ''}`
export { half }

interface Outlook {
  /** The best and worst place on points alone, over everything the other boards could do. */
  best: number
  worst: number
  /** Whether anybody else could be level with Sam. */
  shared: boolean
  /** The boards that could still make a difference. */
  boards: number[]
}

/** Where a result in this round would leave Sam, whatever the others do. */
export function outlook(t: TournamentState, sams: PgnResult): Outlook {
  const table = new Map(standings({ players: t.players, rounds: t.rounds.map((r, i) => (i === t.rounds.length - 1 ? r.map((g) => ({ ...g, result: g.black === null ? g.result : ('*' as const) })) : r)) }).map((s) => [s.id, s.score]))
  const round = t.rounds.at(-1)!
  const own = samsGame(t)
  const mine = table.get(SAM)! + (own?.black ? points(sams, own.white === SAM) : 0)
  let best = 1
  let worst = 1
  let shared = false
  const boards: number[] = []
  round.forEach((g, i) => {
    if (g === own) {
      if (g.black === null) return
      const them = g.white === SAM ? g.black : g.white
      const theirs = table.get(them)! + points(sams, g.white !== SAM)
      if (theirs > mine) {
        best++
        worst++
      }
      if (theirs === mine) shared = true
      return
    }
    if (g.black === null) {
      const theirs = table.get(g.white)!
      if (theirs > mine) {
        best++
        worst++
      }
      if (theirs === mine) shared = true
      return
    }
    const above = (['1-0', '0-1', '1/2-1/2'] as const).map((r) => {
      const [w, b] = [table.get(g.white)! + points(r, true), table.get(g.black!)! + points(r, false)]
      if (w === mine || b === mine) shared = true
      return Number(w > mine) + Number(b > mine)
    })
    best += Math.min(...above)
    worst += Math.max(...above)
    if (Math.min(...above) !== Math.max(...above)) boards.push(i + 1)
  })
  return { best, worst, shared, boards }
}

const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth']
const place = (n: number) => ORDINAL[n] ?? `${n}th`

/** What Mr. Okoro's sums say before a round. */
export function stakes(t: TournamentState, event: Pick<ClubEvent, 'rounds'>, name: Name): string {
  const round = t.rounds.length
  const game = samsGame(t)
  const mine = standings(t).find((s) => s.id === SAM)!
  if (game?.black === null) return game.result === '1/2-1/2' ? 'Sam’s down as absent, with half a point. He’d asked for it. He could go for a walk.' : 'There’s an odd number, and Sam’s the odd one. It’s a point for nothing.'
  if (round === 1) return 'Nobody’s got any points yet. It’s as tidy as the list is ever going to look.'
  if (round < event.rounds) {
    const leader = standings(t)[0]
    if (leader.id === SAM) return `Sam’s at the top of the list, with ${half(mine.score)}. He read it twice, in case it was a different Sam.`
    if (mine.score === leader.score) return `Sam’s got ${half(mine.score)}. Nobody’s got more than that.`
    if (mine.score === 0) return 'He hasn’t got off the bottom yet. It’s very friendly, down there.'
    const gap = leader.score - mine.score
    return `Sam’s got ${half(mine.score)}. ${name(leader.id)} has got ${half(leader.score)}. That’s ${gap === 0.5 ? 'half a point' : gap === 1 ? 'one game' : `${half(gap)} points`} away.`
  }
  const win = outlook(t, game!.white === SAM ? '1-0' : '0-1')
  const draw = outlook(t, '1/2-1/2')
  const board = (o: Outlook) => (o.boards.length === 1 ? ` It’d depend on board ${o.boards[0]}.` : '')
  if (win.worst === 1 && draw.worst === 1) return 'It’s the last round. Even a draw would put him at the top, or level with it. He tried to un-know that.'
  if (win.worst === 1) return win.shared ? 'It’s the last round. If he wins, nobody can get past him. Somebody might be level.' : 'It’s the last round. If he wins this, he’s won it. All of it.'
  if (win.best === 1) return `It’s the last round. If he wins, he could still come first.${board(win)}`
  if (win.best <= 3) return `It’s the last round. If he wins, he could be ${place(win.best)}.${board(win)}`
  return 'It’s the last round. He can’t win it now. He can stop somebody else from having a nice evening.'
}

/** How much Sam's opponent would like a draw. A cautious player always might; anybody would if it wins them the day. */
export function drawish(t: TournamentState, event: Pick<ClubEvent, 'rounds'>, safety: number): number {
  const calm = 0.04 + 0.12 * safety
  if (t.teams || t.rounds.length < event.rounds) return calm
  const them = opponentOf(t)
  const table = standings(t)
  return them && table[0].id === them ? 0.6 : calm
}

// ---- the room ----

const pick = (lines: string[], rng: () => number) => lines[Math.floor(rng() * lines.length)]

/** Some people are only known as "The woman with the thermos", which wants a small letter in the middle of a sentence. */
export const tidy = (text: string) => text.replace(/([a-z\d,’–] )The /g, '$1the ')

/** Something worth hearing about after a board has moved, or null. */
export function newsFrom(before: LiveBoard, after: LiveBoard, boards: readonly LiveBoard[], ratings: (id: string) => number, name: Name, seed: number): string | null {
  const rng = chance(seed, after.board, after.moves.length)
  if (before.result === '*' && after.result !== '*') {
    const w = after.result === '1-0' ? after.white : after.black
    const l = after.result === '1-0' ? after.black : after.white
    const [W, L] = [name(w), name(l)]
    if (after.how === 'phone') return `A phone went, on board ${after.board}. It played a tune. Everybody looked at ${L}, and then, kindly, didn’t. That’s the game. It’s in the rules.`
    if (after.how === 'draw') return pick([`${W} and ${L} have shaken hands. Half each.`, `Board ${after.board}’s a draw. They’re both saying that they were worse.`], rng)
    const upset = ratings(l) - ratings(w)
    if (upset >= 150) return pick([`There’s a crowd at board ${after.board}. ${W} has beaten ${L}. Somebody said it again, to see if it was still true.`, `${W} has beaten ${L}. Mr. Okoro asked them to repeat it.`], rng)
    if (boards.every((b) => b.board === after.board || b.result === '*')) return pick([`${W} has finished already. ${L} is putting the pieces back very slowly.`, `Somebody’s chair went back. That’s ${W}, with a win, before the tea was cool.`], rng)
    if (after.how === 'mate') return pick([`${W} has got checkmate, on board ${after.board}. You could hear ${L} looking for a way out of it.`, `Board ${after.board}: checkmate. ${W} said it very quietly.`], rng)
    if (after.how === 'time') return `${L}’s flag has gone, on board ${after.board}. ${W} hadn’t liked to say.`
    return pick([`${L} has turned the king over, on board ${after.board}. ${W} has won.`, `${W} has won. ${L} has gone to look at the noticeboard.`], rng)
  }
  if (after.result === '*' && after.moves.length > before.moves.length && /^.x|^[a-h]x/.test(after.moves.at(-1)!)) {
    const was = new ChessMatch(before.fen)
    const now = new ChessMatch(after.fen)
    const lost = was.turn === 'w' ? 'b' : 'w'
    const queens = (m: ChessMatch, c: 'w' | 'b') => m.pieces(c).filter((p) => p.piece.type === 'q').length
    if (queens(now, lost) < queens(was, lost) && Math.abs(materialLead(now, lost)) >= 6) {
      return `There was a small noise from board ${after.board}. ${name(lost === 'w' ? after.white : after.black)} has lost a queen.`
    }
  }
  return null
}

/** The sums in a team match, as Sam would find them if he got up and looked. */
export function matchSituation(t: TournamentState, boards: readonly LiveBoard[]): string {
  const ours = new Set(t.teams![0])
  const over = boards.filter((b) => b.result !== '*')
  const us = over.reduce((n, b) => n + points(b.result, ours.has(b.white)), 0)
  const them = over.length - us
  const left = boards.length - over.length + 1
  const need = t.teams![0].length / 2
  const score = `It’s ${half(us)} to them ${half(them)}`
  if (left > 1) return `${score}, and ${left} still going. “I’m not allowed to tell you what to do,” said Mr. Okoro. “I can tell you that I’d be pleased.”`
  if (us > need) return `${score}. It’s won. “Enjoy yourself,” said Mr. Okoro.`
  if (us + 1 < need) return `${score}. It’s lost, whatever he does. “Then it’s only chess,” said Mr. Okoro.`
  if (us + 0.5 > need) return `${score}, and there’s only Sam left. Half a point would win it. Mr. Okoro was looking very hard at the ceiling.`
  if (us + 0.5 === need) return `${score}, and there’s only Sam left. A draw saves the match. A win wins it. Everybody had found a reason to stand near him.`
  return `${score}, and there’s only Sam left. He’s got to win, and then it’s level. Nobody said so. They were all breathing in.`
}

// ---- the prizes ----

export interface Prize {
  id: 'first' | 'second' | 'third' | 'rating' | 'upset' | 'game' | 'long'
  title: string
  what: string
  who: string
  why: string
}

/** The most a winner was behind for two moves running, and then won anyway. */
export function daring(g: TournamentGame): number {
  if (g.result !== '1-0' && g.result !== '0-1') return 0
  if (g.how === 'phone' || g.moves.length < 20) return 0
  const winner = g.result === '1-0' ? 'w' : 'b'
  const m = new ChessMatch()
  let down = 0
  let last = [0, 0]
  for (const san of g.moves) {
    if (!m.moveSan(san)) return 0
    const behind = -materialLead(m, winner)
    down = Math.max(down, Math.min(behind, ...last))
    last = [last[1], behind]
  }
  return Math.max(0, down) * 2 + (g.how === 'mate' || m.outcome().status === 'checkmate' ? 3 : 0) + (g.moves.length <= 60 ? 1 : 0)
}

/** Who gets what. Nobody gets more than one, and they always get the best they could have had. */
export function prizes(t: TournamentState, event: Pick<ClubEvent, 'prizes'>, name: Name): Prize[] {
  const table = placed(t)
  const got = new Set<string>()
  const out: Prize[] = []
  const give = (id: Prize['id'], title: string, who: string | undefined, why: string) => {
    const what = event.prizes[id]
    if (!what || !who || got.has(who)) return
    got.add(who)
    out.push({ id, title, what, who, why })
  }
  give('first', 'First', table[0]?.id, `${half(table[0].score)} points${t.playoff ? ', and a play-off' : ''}.`)
  give('second', 'Second', table[1]?.id, `${half(table[1].score)} points.`)
  give('third', 'Third', table[2]?.id, `${half(table[2].score)} points.`)

  const middle = [...t.players].sort((a, b) => a.rating - b.rating)[Math.floor(t.players.length / 2)].rating
  const under = Math.ceil(middle / 50) * 50
  const low = table.find((r) => r.rating < under && !got.has(r.id))
  give('rating', `Best under ${under}`, low?.id, `${half(low?.score ?? 0)} points, against people who ought to have known better.`)

  const rating = (id: string) => t.players.find((p) => p.id === id)!.rating
  const wins = t.rounds.flat().flatMap((g) => {
    if (g.black === null || (g.result !== '1-0' && g.result !== '0-1')) return []
    const [w, l] = g.result === '1-0' ? [g.white, g.black] : [g.black, g.white]
    return got.has(w) ? [] : [{ w, l, gap: rating(l) - rating(w) }]
  })
  const upset = wins.sort((a, b) => b.gap - a.gap)[0]
  if (upset?.gap >= 60) give('upset', 'Giant-killer', upset.w, `For beating ${name(upset.l)}, who’s rated ${upset.gap} points more.`)

  const winnerOf = (g: TournamentGame) => (g.result === '1-0' ? g.white : g.black)
  const bold = t.games.map((g) => ({ g, n: daring(g) })).filter((x) => x.n >= 4 && !got.has(winnerOf(x.g))).sort((a, b) => b.n - a.n)[0]
  if (bold) give('game', 'Best game', winnerOf(bold.g), `Against ${name(bold.g.result === '1-0' ? bold.g.black : bold.g.white)}, in round ${bold.g.round}. Mr. Okoro had played it through twice in the kitchen.`)

  const long = [...t.games].filter((g) => g.moves.length >= 90 && !(got.has(g.white) && got.has(g.black))).sort((a, b) => b.moves.length - a.moves.length)[0]
  if (long) give('long', 'Last to finish', got.has(long.white) ? long.black : long.white, `${Math.ceil(long.moves.length / 2)} moves. They’d started to stack the chairs.`)
  return out
}

/** The final table, with the play-off counted. */
export function placed(t: TournamentState): Standing[] {
  const table = standings(t)
  const p = t.playoff
  if (!p || p.result === '*') return table
  const first = p.result === '1-0' ? SAM : p.opponent
  const second = first === SAM ? p.opponent : SAM
  const find = (id: string) => table.find((r) => r.id === id)!
  return [{ ...find(first), place: 1 }, { ...find(second), place: 2 }, ...table.filter((r) => r.id !== first && r.id !== second).map((r, i) => ({ ...r, place: Math.max(r.place, i + 3) }))]
}

/** Who Sam has to play off against, if he and somebody else are level at the top. */
export function playoffWith(t: TournamentState, event: Pick<ClubEvent, 'rounds' | 'playoff'>): string | null {
  if (!event.playoff || t.playoff || t.teams || !isFinished(t, event.rounds)) return null
  const [a, b] = standings(t)
  if (a.score !== b.score) return null
  return a.id === SAM ? b.id : b.id === SAM ? a.id : null
}
