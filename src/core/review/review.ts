import type { ChessMatch } from '../chess/ChessMatch'
import { ChessMatch as Match } from '../chess/ChessMatch'
import type { Color } from '../chess/types'
import { ideaOf, toSan, type Idea } from '../engine/ideas'
import { MATE_SCORE, type Candidate } from '../engine/search'


export interface Moment {
  /** Index into the game's moves. */
  ply: number
  kind: 'missed' | 'slip' | 'found'
  played: string
  better?: string
  comment: string
}

export type Analyse = (fen: string) => Promise<Candidate[]>

const CAP = 900
const cap = (n: number) => Math.max(-CAP, Math.min(CAP, n))

/** Positions before each move, and after the last one. */
function positions(match: ChessMatch, startFen: string): string[] {
  return [startFen, ...match.history.map((m) => m.fenAfter)]
}

const MISSED: Partial<Record<Idea, string>> = {
  mate: '“You could have gone home early,” said Gared. “Have a look at the king.”',
  fork: '“Two people, one conversation,” said Gared. “It was just there.”',
  'free-piece': '“They’d left that out,” said Gared. “I expect you were thinking about something of your own.”',
  'win-exchange': '“That was a big thing,” said Gared, “with a small thing looking at it.”',
  'save-piece': '“Somebody wanted looking after,” said Gared.',
  castle: '“I’d have got him out of the road,” said Gared.',
  promote: '“It was nearly there,” said Gared. “It only wanted asking.”',
  push: '“It had somewhere to go, that pawn,” said Gared.',
  'king-walk': '“He might have liked a walk,” said Gared, and moved the king one square.',
  check: '“You could have knocked,” said Gared.',
}
const SLIP = '“Hm,” said Gared. He put it back, and turned the board round. “What did they want, do you think?”'
const FOUND = [
  '“Now, that,” said Gared, “I liked.” He played it again, to look at it.',
  '“There was only the one,” said Gared. “What made you look there?”',
]

/**
 * The three moments that mattered most to Sam's side: the costliest moves, and one hard move that was found.
 * `analyse` is asked about every position in the game, two lines at a time.
 */
export async function reviewGame(
  match: ChessMatch,
  startFen: string,
  color: Color,
  analyse: Analyse,
  onProgress: (done: number, total: number) => void = () => {},
): Promise<Moment[]> {
  const fens = positions(match, startFen)
  const looks: Candidate[][] = []
  for (const [i, fen] of fens.entries()) {
    looks.push(new Match(fen).legalMoves().length > 0 ? await analyse(fen) : [])
    onProgress(i + 1, fens.length)
  }
  const costly: { ply: number; loss: number }[] = []
  const found: { ply: number; gap: number }[] = []
  match.history.forEach((m, ply) => {
    const [best, second] = looks[ply]
    if (m.color !== color || !best) return
    const next = looks[ply + 1][0]
    // Checkmate delivered has no reply to score; a draw on the board is worth nothing.
    const after = next ? -next.score : match.outcome().status === 'checkmate' ? MATE_SCORE : 0
    const played = m.from === best.move.from && m.to === best.move.to && m.promotion === best.move.promotion
    const loss = played ? 0 : cap(best.score) - cap(after)
    if (loss >= 120) costly.push({ ply, loss })
    else if (played && second && Math.abs(best.score) < CAP && best.score - second.score >= 150 && !m.captured) {
      found.push({ ply, gap: best.score - second.score })
    }
  })
  costly.sort((a, b) => b.loss - a.loss)
  found.sort((a, b) => b.gap - a.gap)
  const good = found.slice(0, 1)
  const bad = costly.slice(0, 3 - good.length)
  const moments = [
    ...bad.map(({ ply }): Moment => {
      const best = looks[ply][0]
      const idea = ideaOf(fens[ply], best)
      const missed = MISSED[idea]
      return {
        ply,
        kind: missed ? 'missed' : 'slip',
        played: match.history[ply].san,
        better: toSan(fens[ply], best.move),
        comment: missed ?? SLIP,
      }
    }),
    ...good.map(({ ply }): Moment => ({ ply, kind: 'found', played: match.history[ply].san, comment: FOUND[ply % FOUND.length] })),
  ]
  return moments.sort((a, b) => a.ply - b.ply)
}
