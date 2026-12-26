import type { Style } from '../engine/style'
import type { FlagValue } from '../save/schema'

export interface Look {
  hair: string
  hairStyle: 'mess' | 'short' | 'neat' | 'tied' | 'crop' | 'bald' | 'bun' | 'plaits' | 'long'
  skin: string
  top: string
  extra: string[]
  /** A change of hair later in the story. */
  later?: { after: number; hairStyle: Look['hairStyle'] }
}

/** Someone Sam can play, and what he gets to know about them. */
export interface Person {
  /** Finished episodes after which Sam has met them. */
  met: number
  /** Side scene that introduces them, if it is not an episode. */
  metBy?: string
  kind: string
  rating: [number, number][]
  level: [number, string][]
  style: Style
  openings: { w: string[]; b: string[] }
  notes: { after: number; text: string }[]
  weakness: string
  say: { start: string; win: string; lose: string }
  look: Look
}

export type People = Record<string, Person>

export const hasMet = (p: Person, period: number, flags: Record<string, FlagValue>) =>
  period >= p.met && (!p.metBy || flags[p.metBy] === true)

/** What there is to know after a number of games: how they play, then what they open with, then where it goes wrong. */
export function knowledge(games: number): { style: boolean; openings: boolean; weakness: boolean } {
  return { style: games >= 1, openings: games >= 2, weakness: games >= 3 }
}
