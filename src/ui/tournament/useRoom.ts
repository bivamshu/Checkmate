import { useCallback, useEffect, useRef, useState } from 'react'
import { newsFrom, tidy } from '../../core/career/day'
import { behind, playOn, setOut, slowest, type LiveBoard } from '../../core/career/room'
import { STOCKFISH_LEVELS, StockfishOpponent } from '../../core/engine/StockfishOpponent'
import type { People } from '../../core/people/people'
import type { SaveStore } from '../../core/save/SaveStore'
import type { TournamentState } from '../../core/save/schema'

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

interface RoomOptions {
  t: TournamentState
  store: SaveStore
  /** What the boards are kept under while the round is going on. */
  keepAs: string
  people: People
  name: (id: string) => string
  phones: boolean
  /** Half-moves played on Sam's board. */
  ply: number
  /** Sam has finished, and the others play on by themselves. */
  watching: boolean
}

/** The other boards in a round, played by an engine of their own while Sam plays. */
export function useRoom({ t, store, keepAs, people, name, phones, ply, watching }: RoomOptions) {
  const [boards, setBoards] = useState<LiveBoard[]>(() => store.games.get(keepAs)?.room ?? setOut(t, phones))
  const [news, setNews] = useState<string[]>([])
  const now = useRef(boards)
  const closed = useRef(false)
  const engine = useRef<StockfishOpponent | null>(null)
  /** Nobody waits for the last few games once Sam has gone to the wall. */
  const hurry = useRef(false)

  const write = useCallback(() => {
    if (!closed.current) store.games.keep(keepAs, { human: 'w', room: now.current })
  }, [store, keepAs])

  useEffect(() => {
    window.addEventListener('pagehide', write)
    return () => {
      window.removeEventListener('pagehide', write)
      write()
      engine.current?.dispose()
      engine.current = null
    }
  }, [write])

  useEffect(() => {
    let stop = false
    const rating = (id: string) => t.players.find((p) => p.id === id)!.rating
    const player = (id: string) => ({ rating: rating(id), openings: people[id]?.openings })
    async function run() {
      for (;;) {
        const list = now.current
        const i = watching ? slowest(list) : behind(list, ply)
        if (stop || i < 0) break
        engine.current ??= new StockfishOpponent(STOCKFISH_LEVELS[0])
        const eng = engine.current
        const before = list[i]
        const after = await playOn(before, player, (fen) => eng.analyse(fen, 5, 'depth 5'))
        if (stop) break
        now.current = now.current.map((b, j) => (j === i ? after : b))
        setBoards(now.current)
        const line = newsFrom(before, after, list, rating, name, t.seed)
        if (line) setNews((n) => [...n, tidy(line)].slice(-4))
        if (after.result !== '*') write()
        if (watching && !hurry.current) await pause(450 / Math.max(1, now.current.filter((b) => b.result === '*').length))
      }
      if (!stop) write()
    }
    run().catch((err) => {
      // The room can manage without: anything unfinished is decided from the ratings.
      if ((err as Error).name !== 'AbortError') console.warn('The other boards have stopped', err)
    })
    return () => {
      stop = true
    }
  }, [t, people, name, ply, watching, write])

  /** Lets the last games finish, for a few seconds at most. */
  const finish = useCallback(async () => {
    hurry.current = true
    const until = Date.now() + 5000
    while (Date.now() < until && now.current.some((b) => b.result === '*')) await pause(50)
    closed.current = true
    store.games.drop(keepAs)
    return now.current
  }, [store, keepAs])

  return { boards, news, finish }
}
