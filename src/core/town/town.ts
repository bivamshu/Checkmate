// The town between episodes: where Sam can go, who is there today, and what there is to do.
import { current, during, type Span } from '../content/ranges'
import type { FlagValue, SaveData } from '../save/schema'

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
export type Day = (typeof DAYS)[number]
export const dayOf = (n: number): Day => DAYS[(((n - 1) % 7) + 7) % 7]
export const DAY_NAMES: Record<Day, string> = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday',
}

export interface Said extends Span {
  text: string
}
interface Timed extends Span {
  days?: Day[]
}
export interface Visitor extends Timed {
  id: string
  lines: Said[]
  /** Will play chess, unless `refuses` has something to say at this point. */
  plays: boolean
  refuses?: Said[]
}
export interface Activity extends Timed {
  id: string
  label: string
  /** Told in turn, one each time. */
  lines: string[]
  affinity?: Record<string, number>
}
export interface Place extends Span {
  id: string
  looks: Said[]
  closed?: Said
  /** There is a board here to practise on. */
  training: boolean
  /** Club tournaments are played here on Thursdays. */
  tournaments?: boolean
  things: { id: string; label: string; looks: Said[] }[]
  people: Visitor[]
  activities: Activity[]
}
export interface Encounter extends Timed {
  id: string
  /** Someone who has to be there. */
  with?: string
  /** How much they have to like Sam. */
  affinity?: number
}

const open = (t: Timed, period: number, day: Day) => during(t, period) && (!t.days || t.days.includes(day))

/** How far the story has got, in finished episodes. */
export const periodOf = (save: SaveData) => save.story.completedEpisodes.length

export const placesAt = (town: readonly Place[], period: number) => town.filter((p) => during(p, period))

export interface PlaceNow {
  look: string
  closed: string | null
  things: { id: string; label: string; text: string }[]
  people: { id: string; line: string; plays: boolean; refusal: string | null }[]
  activities: Activity[]
}

/** What Sam finds at a place today. */
export function placeNow(place: Place, period: number, day: Day): PlaceNow {
  const closed = place.closed && during(place.closed, period) ? place.closed.text : null
  if (closed) return { look: '', closed, things: [], people: [], activities: [] }
  return {
    look: current(place.looks, period)?.text ?? '',
    closed,
    things: place.things.flatMap((t) => {
      const look = current(t.looks, period)
      return look ? [{ id: t.id, label: t.label, text: look.text }] : []
    }),
    people: place.people.flatMap((v) => {
      const line = open(v, period, day) && current(v.lines, period)
      if (!line) return []
      const refusal = (v.refuses && current(v.refuses, period)?.text) ?? null
      return [{ id: v.id, line: line.text, plays: v.plays && !refusal, refusal }]
    }),
    activities: place.activities.filter((a) => open(a, period, day)),
  }
}

/** The side scene waiting at a place today, if any. Each happens once. */
export function encounterAt(
  encounters: readonly (Encounter & { place: string })[],
  place: Place,
  save: { flags: Record<string, FlagValue>; affinity: (id: string) => number },
  period: number,
  day: Day,
): string | null {
  const here = placeNow(place, period, day)
  if (here.closed) return null
  const e = encounters.find(
    (x) =>
      x.place === place.id &&
      open(x, period, day) &&
      save.flags[`enc.${x.id}`] !== true &&
      (!x.with || here.people.some((p) => p.id === x.with)) &&
      (x.affinity === undefined || (!!x.with && save.affinity(x.with) >= x.affinity)),
  )
  return e?.id ?? null
}
