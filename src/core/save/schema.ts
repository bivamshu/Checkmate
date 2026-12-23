// Player progress. Never store static content here, only references (ids) to it.
import type { PgnResult } from '../chess/types'

export const CURRENT_SAVE_VERSION = 2

export type FlagValue = boolean | number | string

export interface GameRecord {
  id: string
  /** ISO timestamp the game finished. */
  playedAt: string
  white: string
  black: string
  result: PgnResult
  pgn: string
  /** Optional link back to content: the episode / tournament the game belonged to. */
  episodeId?: string
  tournamentId?: string
}

export interface RelationshipState {
  /** -100..100 */
  affinity: number
  flags: Record<string, FlagValue>
}

export interface SaveDataV1 {
  version: 1
  createdAt: string
  updatedAt: string
  story: {
    completedEpisodes: string[]
    currentEpisode: string | null
    /** Completed story events and recorded decisions. */
    flags: Record<string, FlagValue>
  }
  career: {
    rating: number
    games: GameRecord[]
  }
  relationships: Record<string, RelationshipState>
  world: {
    day: number
    unlockedLocations: string[]
  }
}

/** Where the player is inside the current episode. */
export interface StoryCheckpoint {
  sceneId: string
  beat: number
}

export interface SaveDataV2 extends Omit<SaveDataV1, 'version' | 'story'> {
  version: 2
  story: SaveDataV1['story'] & { checkpoint: StoryCheckpoint | null }
}

export type SaveData = SaveDataV2

export function newSave(now = new Date()): SaveData {
  const ts = now.toISOString()
  return {
    version: CURRENT_SAVE_VERSION,
    createdAt: ts,
    updatedAt: ts,
    story: { completedEpisodes: [], currentEpisode: null, checkpoint: null, flags: {} },
    career: { rating: 800, games: [] },
    relationships: {},
    world: { day: 1, unlockedLocations: [] },
  }
}
