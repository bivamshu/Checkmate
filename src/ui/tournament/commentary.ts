import type { MoveRecord } from '../../core/chess/types'
import { chance } from '../../core/career/tournament'

const LINES = {
  castle: ['“And the king’s gone *indoors*,” said the roof. “Very sensible. He’s got his slippers on.”', '“They’ve both moved at once! You’re allowed! I’ve checked!”'],
  check: ['“Oh, he’s *knocked*,” said the roof. “He’s knocked on the door, and he’s run away.”', '“CHECK,” said the roof, and then, very quietly, “sorry.”'],
  capture: ['“And that’s off. That’s off, and it’s in the box, and it’ll be thinking about its choices.”', '“He’s *had* him,” said the roof. A pigeon left.'],
  n: ['“It’s the horse,” said the roof. “I like the horse. I’m not supposed to have favourites.”'],
  p: ['“A little one goes for a walk,” said the roof. “He’s got sandwiches.”', '“It’s only a pawn,” said the roof. “That’s what they said about *me*.”'],
  q: ['“She’s *up*,” said the roof. “She’s up, she’s put her coat on, she’s not saying where.”'],
  k: ['“The king’s having a stroll. He’s fine. Everybody look normal.”'],
  other: ['“I don’t know what that does,” said the roof, “but he put it down like he *meant* it.”', '“Mm,” said the roof. You could hear Mike nodding.'],
}

/** What comes out of the loudspeaker now and then, after a move. */
export function mikeSays(move: MoveRecord, ply: number, seed: number): string | null {
  const rng = chance(seed, 'mike', ply)
  if (rng() > 0.22) return null
  const kind = move.san.startsWith('O-O') ? 'castle' : move.san.endsWith('+') ? 'check' : move.captured ? 'capture' : move.piece in LINES ? (move.piece as 'n' | 'p' | 'q' | 'k') : 'other'
  const lines = LINES[kind]
  return lines[Math.floor(rng() * lines.length)]
}
