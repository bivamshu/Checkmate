import type { Color } from '../chess/types'
import type { LiveBoard } from '../career/room'
import type { KeyValueStorage } from './SaveStore'

/** A game that isn't finished, as it stood when the page was closed or left. */
export interface KeptGame {
  at: string
  human: Color
  /** Moves played here, after any the game started with. */
  moves: string[]
  /** Milliseconds left, in games with clocks. */
  clocks?: Record<Color, number>
  undone: number
  hintsUsed: number
  guardsUsed: number
  /** Engine level, where the player chooses it. */
  level?: string
  /** The other boards in a tournament round. */
  room?: LiveBoard[]
}

const LIMIT = 20

/**
 * Unfinished games, by where they are being played, e.g. "story:season-01-episode-03:round_one:4".
 * Kept apart from the save, because they are written after every move.
 */
export class KeptGames {
  private readonly storage: KeyValueStorage
  private readonly key: string

  constructor(storage: KeyValueStorage, slot = 'main') {
    this.storage = storage
    this.key = `checkmate.games.${slot}`
  }

  private all(): Record<string, KeptGame> {
    try {
      const raw: unknown = JSON.parse(this.storage.getItem(this.key) ?? '{}')
      return typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, KeptGame>) : {}
    } catch {
      return {}
    }
  }

  private write(games: Record<string, KeptGame>): void {
    const newest = Object.entries(games).sort((a, b) => b[1].at.localeCompare(a[1].at)).slice(0, LIMIT)
    try {
      this.storage.setItem(this.key, JSON.stringify(Object.fromEntries(newest)))
    } catch (err) {
      console.warn('The unfinished game could not be kept', err)
    }
  }

  get(key: string): KeptGame | null {
    const g = this.all()[key]
    return g && Array.isArray(g.moves) && (g.human === 'w' || g.human === 'b') && typeof g.at === 'string' ? g : null
  }

  /** Changes what is kept of a game, leaving the rest of it as it was. */
  keep(key: string, change: Partial<KeptGame> & { human: Color }): void {
    const games = this.all()
    games[key] = { ...{ moves: [], undone: 0, hintsUsed: 0, guardsUsed: 0 }, ...games[key], ...change, at: new Date().toISOString() }
    this.write(games)
  }

  drop(key: string): void {
    const games = this.all()
    if (!(key in games)) return
    delete games[key]
    this.write(games)
  }

  clear(): void {
    this.storage.removeItem(this.key)
  }
}
