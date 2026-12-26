import { describe, expect, it } from 'vitest'
import { ChessMatch } from '../chess/ChessMatch'
import { parseUciMove, STOCKFISH_LEVELS, StockfishOpponent, type EngineWorker, type StockfishLevel } from './StockfishOpponent'

const FEN = new ChessMatch().fen
const level: StockfishLevel = { id: 't', label: 'Test', skill: 5, limit: 'depth 3', blunderChance: 0 }

/** Answers the handshake; answers searches itself unless `manual`. */
class FakeWorker {
  sent: string[] = []
  terminated = false
  onmessage: ((ev: MessageEvent) => void) | null = null
  onerror: ((ev: ErrorEvent) => void) | null = null
  manual: boolean
  constructor(manual = false) {
    this.manual = manual
  }
  postMessage(cmd: string) {
    this.sent.push(cmd)
    if (cmd === 'uci') this.reply('uciok')
    if (cmd === 'isready') this.reply('readyok')
    if (cmd.startsWith('go') && !this.manual) this.reply('info depth 1', 'bestmove e2e4 ponder e7e5')
  }
  reply(...lines: string[]) {
    queueMicrotask(() => lines.forEach((data) => this.onmessage?.({ data } as MessageEvent)))
  }
  terminate() {
    this.terminated = true
  }
}

function setup(manual = false, over: Partial<StockfishLevel> = {}, timeoutMs = 1000) {
  const workers: FakeWorker[] = []
  const opponent = new StockfishOpponent({ ...level, ...over }, {
    minThinkMs: 0,
    timeoutMs,
    rng: () => 0,
    createWorker: () => {
      const w = new FakeWorker(manual)
      workers.push(w)
      return w as unknown as EngineWorker
    },
  })
  return { opponent, workers }
}
const tick = () => new Promise((r) => setTimeout(r, 5))
const searches = (w: FakeWorker) => w.sent.filter((c) => c.startsWith('go')).length

describe('StockfishOpponent', () => {
  it('parses UCI moves, including promotion, and rejects "(none)"', () => {
    expect(parseUciMove('e2e4')).toEqual({ from: 'e2', to: 'e4', promotion: undefined })
    expect(parseUciMove('a7a8q')).toEqual({ from: 'a7', to: 'a8', promotion: 'q' })
    expect(() => parseUciMove('(none)')).toThrow(/no usable move/)
  })

  it('configures the engine once and returns its best move', async () => {
    const { opponent, workers } = setup()
    expect(await opponent.chooseMove(FEN)).toMatchObject({ from: 'e2', to: 'e4' })
    await opponent.chooseMove(FEN)
    expect(workers).toHaveLength(1)
    expect(workers[0].sent.slice(0, 6)).toEqual([
      'uci', 'isready', 'setoption name Skill Level value 5', 'setoption name MultiPV value 1', `position fen ${FEN}`, 'go depth 3',
    ])
    expect(searches(workers[0])).toBe(2)
  })

  it('never hands an aborted search\'s move to the next search', async () => {
    const { opponent, workers } = setup(true)
    const ctrl = new AbortController()
    const first = opponent.chooseMove(FEN, ctrl.signal).catch((e: Error) => e.name)
    await tick()
    ctrl.abort()
    const second = opponent.chooseMove(FEN)
    await tick()
    expect(workers[0].sent).toContain('stop')
    expect(searches(workers[0])).toBe(1)
    workers[0].reply('bestmove a2a3')
    expect(await first).toBe('AbortError')
    await tick()
    workers[0].reply('bestmove d2d4')
    expect(await second).toMatchObject({ from: 'd2', to: 'd4' })
  })

  it('reports failures and timeouts, then restarts on the next request', async () => {
    const { opponent, workers } = setup(true, {}, 40)
    const failed = opponent.chooseMove(FEN).catch((e: Error) => e.message)
    await tick()
    workers[0].onerror?.({ message: 'boom' } as ErrorEvent)
    expect(await failed).toMatch(/boom/)
    expect(workers[0].terminated).toBe(true)
    await expect(opponent.chooseMove(FEN)).rejects.toThrow(/did not respond/)
    expect(workers).toHaveLength(2)
  })

  it('can be used again after dispose', async () => {
    const { opponent, workers } = setup()
    await opponent.chooseMove(FEN)
    opponent.dispose()
    expect(workers[0].terminated).toBe(true)
    await opponent.chooseMove(FEN)
    expect(workers).toHaveLength(2)
  })

  it('blunders are legal moves', async () => {
    const { opponent, workers } = setup(false, { blunderChance: 1 })
    expect(new ChessMatch().move(await opponent.chooseMove(FEN))).not.toBeNull()
    expect(workers).toHaveLength(0)
  })

  it('levels get stronger in order', () => {
    const skills = STOCKFISH_LEVELS.map((l) => l.skill)
    expect(skills).toEqual([...skills].sort((a, b) => a - b))
  })
})
