import { during, stepAt, type Span } from '../content/ranges'
import { hasMet, type People } from '../people/people'
import type { FlagValue, TournamentPlayer } from '../save/schema'
import type { Day } from '../town/town'
import type { Prize } from './day'
import { SAM } from './tournament'

type Entrant = Span & { id: string }

/** A tournament that Sam can enter as often as he likes. He puts his name down at `place`. */
export interface ClubEvent extends Span {
  id: string
  title: string
  text: string
  place: string
  /** Where it's played, if that's somewhere else. */
  venue?: string
  /** The day it's on. Thursday if omitted. */
  day?: Day
  /** Times in the story when it isn't held. */
  except?: Span[]
  rounds: number
  minutes: number
  /** Minutes between rounds. */
  interval: number
  /** Whether it counts for the club rating. */
  rated: boolean
  /** Two people level at the top play one more, very fast. */
  playoff?: boolean
  /** A microphone, and Mike behind it. */
  commentary?: boolean
  /** The other side, in a team match. Sam's side is `players`. */
  against?: { name: string; team: string[] }
  prizes: Partial<Record<Prize['id'], string>>
  arrive: (Span & { text: string })[]
  food: { there: string; gone: string }
  /** Told one at a time when Sam goes outside. */
  air: (Span & { id?: string; text: string })[]
  /** When it's over: Sam first, on the list somewhere, or at the bottom of it. */
  end: { won: string; placed: string; last: string }
  players: Entrant[]
  /** People from other clubs, whom Sam needn't have met. */
  visitors?: string[]
}

export const isOn = (e: ClubEvent, period: number) => during(e, period) && !e.except?.some((x) => during(x, period))

/** Who has turned up. Only people Sam has met, so nobody is given away early, and visitors, who are nobody yet. */
export function fieldFor(event: ClubEvent, people: People, period: number, flags: Record<string, FlagValue>, samsRating: number): TournamentPlayer[] {
  const strength = (id: string) => ({ id, rating: id === SAM ? samsRating : stepAt(people[id].rating, period) })
  const teams = teamsFor(event, period)
  if (teams) return teams.flat().map(strength)
  const others = event.players.filter((p) => during(p, period) && hasMet(people[p.id], period, flags)).map((p) => p.id)
  return [SAM, ...others, ...(event.visitors ?? [])].map(strength)
}

/** Both teams by board. Sam's rating decides nothing: he's on the board he's given. */
export function teamsFor(event: ClubEvent, period: number): [string[], string[]] | undefined {
  if (!event.against) return undefined
  const ours = event.players.filter((p) => during(p, period)).map((p) => p.id)
  return [[...ours.slice(0, 2), SAM, ...ours.slice(2)].slice(0, event.against.team.length), event.against.team]
}
