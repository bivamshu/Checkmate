// Player progress. Never store static content here, only references (ids) to it.
import type { PgnResult } from '../chess/types'

export const CURRENT_SAVE_VERSION = 4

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

export interface TournamentStateV3 {
  eventId: string
  players: TournamentPlayer[]
  rounds: { white: string; black: string | null; result: PgnResult }[][]
}

/** A finished game in a tournament, kept until the prizes are given. */
export interface TournamentGame {
  round: number
  white: string
  black: string
  moves: string[]
  result: PgnResult
  how?: string
}

/**
 * A tournament in progress. Rounds hold pairings of player ids, top board first; the second is null
 * for a round somebody sits out, worth a point, or half of one if they asked for it.
 */
export interface TournamentState extends TournamentStateV3 {
  id: string
  /** Where Sam is in the day. */
  stage: 'arrive' | 'wall' | 'break' | 'playoff' | 'prizes'
  /** Decides every chance event, so that coming back later changes nothing. */
  seed: number
  /** The round Sam asked to sit out for half a point. */
  bye: number | null
  /** Minutes left before the next round. */
  minutes: number
  /** What Sam has done since the last round. */
  done: string[]
  /** What Sam takes into his next game. */
  ready: { guards: number; hints: number; scouted: string | null }
  games: TournamentGame[]
  playoff: { opponent: string; result: PgnResult } | null
  /** Sam's side first, in a team match. */
  teams?: [string[], string[]]
}

export interface TournamentResultV3 {
  eventId: string
  playedAt: string
  place: number
  of: number
  score: number
}
export interface TournamentResult extends TournamentResultV3 {
  /** What Sam took home, in words. */
  prizes: string[]
  /** Who won, if it wasn't Sam. */
  winner?: string
  performance?: number
  /** Points for each side of a team match, Sam's first. */
  team?: [number, number]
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
  career: SaveDataV1['career'] & { tournament: TournamentStateV3 | null; results: TournamentResultV3[] }
  /** Puzzles finished, by id. */
  training: { solved: Record<string, { at: string; mistakes: number }> }
}

/** Version 4 makes tournaments whole days out. */
export interface SaveDataV4 extends Omit<SaveDataV3, 'version' | 'career'> {
  version: 4
  career: SaveDataV1['career'] & { tournament: TournamentState | null; results: TournamentResult[] }
}

export type SaveData = SaveDataV4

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
