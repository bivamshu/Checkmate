// Player progress. Never store static content here, only references (ids) to it.
import type { PgnResult } from '../chess/types'

export const CURRENT_SAVE_VERSION = 3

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
  /** Character id of the opponent. Games from before version 3 have only the name. */
  opponentId?: string
  /** Which side Sam had. */
  color?: 'w' | 'b'
  /** Sam's rating after a game that counted. */
  rating?: { kind: 'club' | 'online'; after: number }
}

export interface TournamentPlayer {
  id: string
  rating: number
}

/** A club tournament in progress. Rounds hold pairings of player ids; the second is null for a bye. */
export interface TournamentState {
  eventId: string
  players: TournamentPlayer[]
  rounds: { white: string; black: string | null; result: PgnResult }[][]
}

export interface TournamentResult {
  eventId: string
  playedAt: string
  place: number
  of: number
  score: number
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

export interface SaveDataV3 extends Omit<SaveDataV2, 'version' | 'career'> {
  version: 3
  career: SaveDataV1['career'] & { tournament: TournamentState | null; results: TournamentResult[] }
  /** Puzzles finished, by id. */
  training: { solved: Record<string, { at: string; mistakes: number }> }
}

export type SaveData = SaveDataV3

export function newSave(now = new Date()): SaveData {
  const ts = now.toISOString()
  return {
    version: CURRENT_SAVE_VERSION,
    createdAt: ts,
    updatedAt: ts,
    story: { completedEpisodes: [], currentEpisode: null, checkpoint: null, flags: {} },
    career: { rating: 800, games: [], tournament: null, results: [] },
    training: { solved: {} },
    relationships: {},
    world: { day: 1, unlockedLocations: [] },
  }
}
