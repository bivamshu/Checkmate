// Authored scenes. A scene is a list of beats played in order, then `next` (or the episode ends).
import type { FlagValue } from '../save/schema'

interface BeatBase {
  /** Beat is skipped unless every listed flag has this value, or one of these values. */
  if?: Record<string, FlagValue | FlagValue[]>
}

export interface TextBeat extends BeatBase {
  type: 'text'
  /** Character id; omitted for narration. */
  speaker?: string
  text: string
}

/** A position reached some way into a game. */
interface Position {
  /** Starting position; the normal one if omitted. */
  fen?: string
  /** SAN moves already played from there. */
  moves?: string
}

export interface ChoiceOption {
  /** What Sam says. */
  text: string
  /** SAN move that picks this option on the board. */
  move?: string
  set?: Record<string, FlagValue>
  /** Change in how a character feels about Sam, by character id. */
  affinity?: Record<string, number>
}

/** With a position, options that have a move can also be picked by playing it. */
export interface ChoiceBeat extends BeatBase, Position {
  type: 'choice'
  players?: { w: string; b: string }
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
  /** What happens on particular wrong moves, by SAN; other moves show the hint. */
  replies?: Record<string, string>
  /** Lesson added to the "What Sam has learned" list. */
  note?: string
}

/** A scripted game or position, told one step at a time. */
export interface BoardBeat extends BeatBase, Position {
  type: 'board'
  /** Who is playing, by character id; shown with the pieces they have taken. */
  players?: { w: string; b: string }
  /** Shown on the online chess site instead of a real board. */
  online?: boolean
  steps: BoardStep[]
}

/** A full game. Stores 'win' | 'loss' | 'draw' in `flag`. */
export interface MatchBeat extends BeatBase, Position {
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
  /** Seconds on each clock, for games away from the computer. */
  clock?: { player: number; opponent: number }
  /** Opponent's tournament rating, if the game counts towards Sam's. */
  rated?: number
  flag: string
}

/** Changes flags without showing anything. */
export interface SetBeat extends BeatBase {
  type: 'set'
  set?: Record<string, FlagValue>
  /** Added to numeric flags; one that is not set yet counts as 0. */
  add?: Record<string, number>
}

export type Beat = TextBeat | ChoiceBeat | BoardBeat | MatchBeat | SetBeat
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
  /** A side scene: finishing it is remembered, but it is not an episode. */
  side?: boolean
}

export interface World {
  characters: Record<string, string>
  locations: Record<string, string>
  /** Name of the online chess site. */
  onlineSite: string
}
