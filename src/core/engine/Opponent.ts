import type { MoveInput } from '../chess/types'
import { ChessMatch } from '../chess/ChessMatch'

/**
 * Anything that can choose a move for a position.
 *
 * The game uses StockfishOpponent. Still planned: a personality layer (opening book, aggression,
 * think time) driven by an OpponentProfile from content. Callers only ever see this interface.
 */
export interface Opponent {
  readonly id: string
  readonly displayName: string
  chooseMove(fen: string, signal?: AbortSignal): Promise<MoveInput>
}

/** Plays uniformly random legal moves, preferring captures. Dev-only stand-in for the engine. */
export class RandomOpponent implements Opponent {
  readonly id = 'dev-random'
  readonly displayName = 'Random (dev)'

  private readonly thinkMs: number
  private readonly rng: () => number

  constructor(thinkMs = 350, rng: () => number = Math.random) {
    this.thinkMs = thinkMs
    this.rng = rng
  }

  async chooseMove(fen: string, signal?: AbortSignal): Promise<MoveInput> {
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(resolve, this.thinkMs)
      signal?.addEventListener('abort', () => {
        clearTimeout(t)
        reject(new DOMException('Aborted', 'AbortError'))
      })
    })
    const match = new ChessMatch(fen)
    const moves = match.legalMoves()
    if (moves.length === 0) throw new Error('No legal moves in position')
    const captures = moves.filter((m) => match.pieceAt(m.to))
    const pool = captures.length > 0 && this.rng() < 0.6 ? captures : moves
    return pool[Math.floor(this.rng() * pool.length)]
  }
}
