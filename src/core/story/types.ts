// Authored scenes. A scene is a list of beats played in order, then `next` (or the episode ends).
import type { FlagValue } from '../save/schema'

interface BeatBase {
  /** Beat is skipped unless every listed flag has exactly this value. */
  if?: Record<string, FlagValue>
}

export interface TextBeat extends BeatBase {
  type: 'text'
  /** Character id; omitted for narration. */
  speaker?: string
  text: string
}

export interface ChoiceOption {
  /** What Sam says. */
  text: string
  set?: Record<string, FlagValue>
  /** Change in how a character feels about Sam, by character id. */
  affinity?: Record<string, number>
}

export interface ChoiceBeat extends BeatBase {
  type: 'choice'
  options: ChoiceOption[]
}

export interface BoardStep {
  speaker?: string
  text: string
  /** SAN move that plays itself when the step appears. */
  move?: string
  /** SAN move the player has to make to go on. Needs a `hint`. */
  expect?: string
  hint?: string
  /** Lesson added to the "What Gared taught you" list. */
  note?: string
}

/** A scripted game or position, told one step at a time. */
export interface BoardBeat extends BeatBase {
  type: 'board'
  /** Starting position; the normal one if omitted. */
  fen?: string
  /** Who is playing, by character id; shown with the pieces they have taken. */
  players?: { w: string; b: string }
  /** Shown on the online chess site instead of a real board. */
  online?: boolean
  steps: BoardStep[]
}

/** A full game. Stores 'win' | 'loss' | 'draw' in `flag`. */
export interface MatchBeat extends BeatBase {
  type: 'match'
  opponent: string
  /** Stockfish level id. */
  level: string
  playerColor: 'w' | 'b'
  /** Lessons listed beside the board as a reminder. */
  notes?: string[]
  /** Prepared opening lines for the opponent, as SAN moves from the start. */
  book?: string[]
  /** Played on the online chess site, for rating points. */
  online?: { rating: number; minutes: number }
  flag: string
}

export type Beat = TextBeat | ChoiceBeat | BoardBeat | MatchBeat
export type MatchResult = 'win' | 'loss' | 'draw'

export interface Scene {
  schema: 1
  id: string
  location: string
  beats: Beat[]
  next?: string
}

export interface Story {
  episodeId: string
  entryPoint: string
  completionEvent: string
  scenes: ReadonlyMap<string, Scene>
}

export interface World {
  characters: Record<string, string>
  locations: Record<string, string>
  /** Name of the online chess site. */
  onlineSite: string
}
