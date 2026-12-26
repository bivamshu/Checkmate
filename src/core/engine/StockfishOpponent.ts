import { ChessMatch } from '../chess/ChessMatch'
import type { MoveInput, PromotionPiece, Square } from '../chess/types'
import type { Opponent } from './Opponent'
import { parseCandidates, type Candidate } from './search'
import { pickByStyle, type Style } from './style'

export interface StockfishLevel {
  id: string
  label: string
  /** Stockfish "Skill Level", 0..20. */
  skill: number
  /** UCI search limit, e.g. "depth 5" or "movetime 1000". */
  limit: string
  /** Chance per move of playing a random legal move. Skill 0 alone is still tough for a beginner. */
  blunderChance: number
}

export const STOCKFISH_LEVELS: readonly StockfishLevel[] = [
  { id: 'beginner', label: 'Beginner', skill: 0, limit: 'depth 1', blunderChance: 0.3 },
  { id: 'easy', label: 'Easy', skill: 2, limit: 'depth 2', blunderChance: 0.1 },
  { id: 'medium', label: 'Medium', skill: 7, limit: 'depth 5', blunderChance: 0 },
  { id: 'hard', label: 'Hard', skill: 14, limit: 'depth 9', blunderChance: 0 },
  { id: 'master', label: 'Master', skill: 20, limit: 'movetime 1000', blunderChance: 0 },
]

export type EngineWorker = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>

export interface StockfishOptions {
  createWorker?: () => EngineWorker
  /** Shortest time a move may take; a function is asked before every move. */
  minThinkMs?: number | (() => number)
  /** How long to wait for any single engine reply before giving up. */
  timeoutMs?: number
  rng?: () => number
  /** Bends the choice between moves of similar value. */
  style?: Style
}

const createBrowserWorker = (): EngineWorker =>
  new Worker(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`)

const aborted = () => new DOMException('Aborted', 'AbortError')

export function parseUciMove(uci: string): MoveInput {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) throw new Error(`Engine returned no usable move: "${uci}"`)
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: (uci[4] as PromotionPiece | undefined) ?? undefined,
  }
}

/**
 * Stockfish in a Web Worker, speaking UCI. The worker starts on the first move and is
 * restarted on demand after dispose() or a failure.
 */
export class StockfishOpponent implements Opponent {
  readonly id: string
  readonly displayName: string

  private readonly level: StockfishLevel
  private readonly createWorker: () => EngineWorker
  private readonly minThinkMs: () => number
  private readonly timeoutMs: number
  private readonly rng: () => number
  private readonly style: Style | undefined
  /** Engine output since the last request. */
  private info: string[] = []

  private worker: EngineWorker | null = null
  private pending: { prefix: string; resolve: (line: string) => void; reject: (err: Error) => void } | null = null
  /** Tail of the search queue: UCI allows one search at a time, even if the previous one was aborted. */
  private queue: Promise<unknown> = Promise.resolve()

  constructor(level: StockfishLevel, opts: StockfishOptions = {}) {
    this.level = level
    this.id = `stockfish-${level.id}`
    this.displayName = `Stockfish (${level.label})`
    this.createWorker = opts.createWorker ?? createBrowserWorker
    const think = opts.minThinkMs ?? 400
    this.minThinkMs = typeof think === 'function' ? think : () => think
    this.timeoutMs = opts.timeoutMs ?? 20_000
    this.rng = opts.rng ?? Math.random
    this.style = opts.style
  }

  async chooseMove(fen: string, signal?: AbortSignal): Promise<MoveInput> {
    const minThink = new Promise((resolve) => setTimeout(resolve, this.minThinkMs()))
    const search = this.queue.then(() => {
      if (signal?.aborted) throw aborted()
      return this.pickMove(fen, signal)
    })
    this.queue = search.catch(() => {})
    const move = await search
    await minThink
    if (signal?.aborted) throw aborted()
    return move
  }

  /** The engine's best moves at full strength, whatever the level. */
  async analyse(fen: string, count = 1, limit = 'depth 12', signal?: AbortSignal): Promise<Candidate[]> {
    const search = this.queue.then(async () => {
      if (signal?.aborted) throw aborted()
      if (!this.worker) await this.start()
      await this.search(fen, limit, count, signal, 20)
      return parseCandidates(this.info)
    })
    this.queue = search.catch(() => {})
    return search
  }

  dispose(): void {
    this.fail(aborted())
  }

  private async pickMove(fen: string, signal?: AbortSignal): Promise<MoveInput> {
    if (this.rng() < this.level.blunderChance) {
      const moves = new ChessMatch(fen).legalMoves()
      if (moves.length === 0) throw new Error('No legal moves in position')
      return moves[Math.floor(this.rng() * moves.length)]
    }

    if (!this.worker) await this.start()
    if (signal?.aborted) throw aborted()

    const count = this.style ? 5 : 1
    const line = await this.search(fen, this.level.limit, count, signal, this.level.skill)
    const move = parseUciMove(line.split(/\s+/)[1] ?? '')
    return this.style ? pickByStyle(fen, move, parseCandidates(this.info), this.style, this.rng) : move
  }

  private async search(fen: string, limit: string, count: number, signal: AbortSignal | undefined, skill: number): Promise<string> {
    const stop = () => this.worker?.postMessage('stop')
    signal?.addEventListener('abort', stop)
    try {
      const setup = [`setoption name Skill Level value ${skill}`, `setoption name MultiPV value ${count}`]
      return await this.request([...setup, `position fen ${fen}`, `go ${limit}`], 'bestmove')
    } finally {
      signal?.removeEventListener('abort', stop)
    }
  }

  private async start(): Promise<void> {
    const worker = this.createWorker()
    this.worker = worker
    worker.onmessage = (ev: MessageEvent) => {
      const line = String(ev.data)
      const pending = this.pending
      if (this.worker === worker && line.startsWith('info ')) this.info.push(line)
      if (this.worker !== worker || !pending || !line.startsWith(pending.prefix)) return
      this.pending = null
      pending.resolve(line)
    }
    worker.onerror = (ev: ErrorEvent) => {
      if (this.worker === worker) this.fail(new Error(`Chess engine failed: ${ev.message || 'could not load'}`))
    }
    await this.request(['uci'], 'uciok')
    await this.request(['isready'], 'readyok')
  }

  /** Sends commands and resolves with the first reply line starting with `prefix`. */
  private request(commands: string[], prefix: string): Promise<string> {
    const worker = this.worker
    if (!worker) return Promise.reject(aborted())
    this.info = []
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => this.fail(new Error('Chess engine did not respond')), this.timeoutMs)
      this.pending = {
        prefix,
        resolve: (line) => {
          clearTimeout(timer)
          resolve(line)
        },
        reject: (err) => {
          clearTimeout(timer)
          reject(err)
        },
      }
      for (const c of commands) worker.postMessage(c)
    })
  }

  /** Drops the worker and rejects whatever was waiting on it. */
  private fail(err: Error): void {
    this.worker?.terminate()
    this.worker = null
    const pending = this.pending
    this.pending = null
    pending?.reject(err)
  }
}
