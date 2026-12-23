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

/** One position, one move to find. */
export interface LessonBeat extends BeatBase {
  type: 'lesson'
  speaker: string
  text: string
  fen: string
  /** Accepted moves in SAN; the first is the one demonstrated by "Show me". */
  accept: string[]
  hint: string
  success: string
}

/** A full game. Stores 'win' | 'loss' | 'draw' in `flag`. */
export interface MatchBeat extends BeatBase {
  type: 'match'
  opponent: string
  /** Stockfish level id. */
  level: string
  playerColor: 'w' | 'b'
  flag: string
}

export type Beat = TextBeat | ChoiceBeat | LessonBeat | MatchBeat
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
}
