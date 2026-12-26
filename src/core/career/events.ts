import { during, stepAt, type Span } from '../content/ranges'
import { hasMet, type People } from '../people/people'
import type { FlagValue, TournamentPlayer } from '../save/schema'
import { SAM } from './tournament'

/** A tournament at the club that Sam can enter as often as he likes. */
export interface ClubEvent extends Span {
  id: string
  title: string
  text: string
  place: string
  rounds: number
  minutes: number
  prize: string
  players: (Span & { id: string })[]
}

/** Who has turned up. Only people Sam has met, so nobody is given away early. */
export function fieldFor(event: ClubEvent, people: People, period: number, flags: Record<string, FlagValue>, samsRating: number): TournamentPlayer[] {
  const others = event.players
    .filter((p) => during(p, period) && hasMet(people[p.id], period, flags))
    .map((p) => ({ id: p.id, rating: stepAt(people[p.id].rating, period) }))
  return [{ id: SAM, rating: samsRating }, ...others]
}
