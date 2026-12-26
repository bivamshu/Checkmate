import { matchFromPgn } from '../chess/ChessMatch'
import type { GameRecord, SaveData } from '../save/schema'

export type Result = 'win' | 'loss' | 'draw'

/** Sam's side. Old records only have names, and online he goes by a username. */
export function colorOf(g: GameRecord, opponentNames: ReadonlySet<string>): 'w' | 'b' {
  if (g.color) return g.color
  if (g.white === 'Sam') return 'w'
  if (g.black === 'Sam') return 'b'
  return opponentNames.has(g.white) ? 'b' : 'w'
}

export function resultOf(g: GameRecord, color: 'w' | 'b'): Result {
  if (g.result === '1/2-1/2') return 'draw'
  return (g.result === '1-0') === (color === 'w') ? 'win' : 'loss'
}

export interface Tally {
  win: number
  draw: number
  loss: number
}
export const total = (t: Tally) => t.win + t.draw + t.loss

/** Results by opponent, keyed by character id, or by name if there is no id. */
export function tallies(games: readonly GameRecord[], names: Record<string, string>): Map<string, Tally> {
  const idOf = new Map(Object.entries(names).map(([id, name]) => [name, id]))
  const known = new Set(idOf.keys())
  known.delete('Sam')
  const out = new Map<string, Tally>()
  for (const g of games) {
    const color = colorOf(g, known)
    const name = color === 'w' ? g.black : g.white
    const id = g.opponentId ?? idOf.get(name) ?? name
    const t = out.get(id) ?? { win: 0, draw: 0, loss: 0 }
    t[resultOf(g, color)]++
    out.set(id, t)
  }
  return out
}

export interface Achievement {
  id: string
  title: string
  text: string
  earned: boolean
}

/** Things worth remembering, worked out from the games themselves. */
export function achievements(save: SaveData, names: Record<string, string>): Achievement[] {
  const known = new Set(Object.values(names))
  known.delete('Sam')
  const has = new Set<string>()
  for (const g of save.career.games) {
    const color = colorOf(g, known)
    const result = resultOf(g, color)
    const match = matchFromPgn(g.pgn)
    const mine = match?.history.filter((m) => m.color === color) ?? []
    if (result === 'win') has.add('first')
    if (g.opponentId === 'gared' && result === 'draw') has.add('gared')
    if (mine.length >= 60) has.add('long')
    if (mine.some((m) => m.promotion && m.promotion !== 'q')) has.add('under')
    if (!match || result !== 'win') continue
    const last = match.lastMove
    if (match.outcome().status === 'checkmate') {
      has.add('mate')
      if (last?.piece === 'n') has.add('knight')
      if (last?.piece === 'p' || last?.promotion) has.add('pawn')
    }
    if (mine.some((m) => m.promotion)) has.add('queen')
    if (match.history.some((m) => m.color !== color && m.captured === 'q') && !mine.some((m) => m.captured === 'q')) has.add('behind')
  }
  const solved = Object.values(save.training.solved)
  if (solved.length >= 10) has.add('ten')
  if (solved.filter((s) => s.mistakes === 0).length >= 10) has.add('clean')
  const { results } = save.career
  const took = (title: string) => results.some((r) => r.prizes.some((p) => p.startsWith(title)))
  if (results.some((r) => r.place === 1 && !r.team)) has.add('cup')
  if (results.some((r) => r.place === 1 && r.eventId === 'station')) has.add('station')
  if (results.some((r) => r.team && r.team[0] > r.team[1])) has.add('team')
  if (took('Giant-killer')) has.add('giant')
  if (took('Best game')) has.add('best')
  if (new Set(results.filter((r) => !r.team).map((r) => r.eventId)).size >= 4) has.add('entered')
  return [
    ['first', 'Won', 'Win a game. Any game.'],
    ['mate', 'It’s got a word', 'Finish somebody with checkmate.'],
    ['knight', 'Talk to the horse', 'Give checkmate with a knight.'],
    ['pawn', 'The little one', 'Give checkmate with a pawn, or with whatever it turned into.'],
    ['queen', 'All the way across', 'Win a game where one of your pawns got to the other side.'],
    ['under', 'No, thank you', 'Get to the other side, and ask for something that isn’t a queen.'],
    ['behind', 'Even so', 'Lose your queen for good, and win.'],
    ['long', 'Your tea’s gone cold', 'Play sixty moves in one game.'],
    ['gared', 'Half each', 'Draw with Gared.'],
    ['ten', 'Dog-eared', 'Finish ten puzzles.'],
    ['clean', 'Sat on his hands', 'Finish ten puzzles without a wrong try.'],
    ['cup', 'It’ll hold buttons', 'Win a tournament.'],
    ['giant', 'Giant-killer', 'Win the prize for beating somebody you shouldn’t have.'],
    ['best', 'On the wall', 'Win the prize for the best game.'],
    ['team', 'Thirty-one stops', 'Win a team match.'],
    ['entered', 'A pencil of his own', 'Play in four different tournaments.'],
    ['station', 'Platform one', 'Win the Station Open.'],
  ].map(([id, title, text]) => ({ id, title, text, earned: has.has(id) }))
}
