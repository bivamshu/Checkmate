import type { TournamentState } from '../../core/save/schema'

/** What Sam's game in this round is kept under. */
export const gameKey = (t: TournamentState) => `event:${t.id}:${t.rounds.length}`
