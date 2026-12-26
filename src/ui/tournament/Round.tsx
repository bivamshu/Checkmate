import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { drawish, half, matchSituation } from '../../core/career/day'
import type { ClubEvent } from '../../core/career/events'
import type { LiveBoard } from '../../core/career/room'
import { points, SAM, samsGame } from '../../core/career/tournament'
import { startingPosition } from '../../core/chess/ChessMatch'
import type { MoveRecord } from '../../core/chess/types'
import type { People } from '../../core/people/people'
import type { SaveStore } from '../../core/save/SaveStore'
import type { GameRecord, TournamentState } from '../../core/save/schema'
import { Board } from '../board/Board'
import { CharacterGame } from '../play/CharacterGame'
import { useSettings } from '../settings/useSettings'
import { playSound } from '../sound/audio'
import { Prose } from '../story/Prose'
import { mikeSays } from './commentary'
import { gameKey } from './gameKey'
import { Boards, News } from './Room'
import { useRoom } from './useRoom'

interface RoundProps {
  t: TournamentState
  event: ClubEvent
  store: SaveStore
  people: People
  period: number
  name: (id: string) => string
  /** Sam's rating now, if this counts for it. */
  rating: number | null
  onRecord: (g: GameRecord) => string | null
  /** Everybody has finished. */
  onOver: (boards: LiveBoard[]) => void
}

/** One round: Sam's game with the room going on round it, and then the room. */
export function Round({ t, event, store, people, period, name, rating, onRecord, onOver }: RoundProps) {
  const { settings } = useSettings()
  const own = samsGame(t)
  const human = own?.white === SAM ? 'w' : 'b'
  const opponent = own?.black ? (human === 'w' ? own.black : own.white) : null
  const [signed, setSigned] = useState(() => !opponent || own!.result !== '*')
  const [ply, setPly] = useState(0)
  const [mike, setMike] = useState<string | null>(null)
  const [chosen, setChosen] = useState<number | null>(null)
  const [closing, setClosing] = useState(false)
  // The pairings don't change while the round is on, though Sam's result is filled in.
  const [paired] = useState(t)
  const { boards, news, finish } = useRoom({
    t: paired, store, keepAs: `${gameKey(t)}:room`, people, name, phones: !t.teams && event.minutes > 3, ply, watching: signed,
  })

  const rung = useRef(false)
  useEffect(() => {
    if (!rung.current) playSound('bell')
    rung.current = true
  }, [])

  const { commentary } = event
  const onPly = useCallback(
    (n: number, last?: MoveRecord) => {
      setPly(n)
      const line = commentary && last && mikeSays(last, n, paired.seed)
      if (line) setMike(line)
    },
    [commentary, paired],
  )

  const watched = boards.find((b) => b.board === chosen) ?? boards.find((b) => b.result === '*') ?? boards[0]
  const seen = useMemo(() => (watched ? startingPosition({ moves: watched.moves.join(' ') || undefined }) : null), [watched])

  if (!signed && opponent) {
    const going = boards.filter((b) => b.result === '*').length
    return (
      <CharacterGame
        id={opponent}
        name={name(opponent)}
        person={people[opponent]}
        period={period}
        human={human}
        store={store}
        eventName={t.teams ? event.title : `${event.title}, round ${t.rounds.length}`}
        clock={{ player: event.minutes * 60, opponent: event.minutes * 60 }}
        serious
        keepAs={gameKey(t)}
        extra={t.ready}
        drawish={drawish(paired, event, people[opponent].style.safety)}
        scouted={t.ready.scouted === opponent}
        onPly={onPly}
        onRecord={onRecord}
        room={
          <div className="room">
            {ply === 0 && <p className="prose">“Shake hands,” said Mr. Okoro. “Phones off. White, start when you like.” He pressed the bell.</p>}
            {t.teams && ply > 0 && own?.result === '*' && (
              <p className="prose">
                <Prose text={matchSituation(paired, boards)} />
              </p>
            )}
            {mike && (
              <p className="hint">
                <Prose text={mike} />
              </p>
            )}
            <News lines={news.slice(-2)} />
            {boards.length > 0 && (
              <details>
                <summary>Look round the room ({going === 0 ? 'everybody else has finished' : `${going} still playing`})</summary>
                <p className="dim">It doesn’t stop his clock.</p>
                <Boards boards={boards} name={name} />
              </details>
            )}
          </div>
        }
        afterGame={() => (
          <>
            {rating !== null && <p className="rating-change">Rating: {rating}</p>}
            <button className="primary" autoFocus onClick={() => setSigned(true)}>
              Sign the scoresheet
            </button>
          </>
        )}
      />
    )
  }

  const left = boards.filter((b) => b.result === '*').length
  const ours = new Set(t.teams?.[0])
  const us = [...boards, ...(own ? [own] : [])].reduce((n, g) => n + (g.result === '*' ? 0 : points(g.result, ours.has(g.white))), 0)
  const done = boards.length - left + (own?.result === '*' ? 0 : 1)
  return (
    <div className="table">
      <div className="board-col">
        {seen && watched && (
          <>
            <p className="names">{name(watched.black)}</p>
            <Board match={seen} orientation="w" interactive="none" onMove={() => {}} pieces={settings.pieces} />
            <p className="names">{name(watched.white)}</p>
          </>
        )}
      </div>
      <aside className="panel">
        <p className="prose">
          {opponent
            ? 'They’d both signed both of the scoresheets. Sam’s allowed to walk about now. He isn’t allowed to say anything, or to have a face.'
            : 'He hasn’t got a game. He went round all of them, with his hands behind his back, like Mr. Okoro.'}
        </p>
        {t.teams && (
          <p className="rating-change">
            Us {half(us)}, them {half(done - us)}
          </p>
        )}
        <News lines={news} />
        {boards.length > 0 && <Boards boards={boards} name={name} chosen={watched?.board} onChoose={setChosen} />}
        <button
          className="primary"
          disabled={closing}
          onClick={async () => {
            setClosing(true)
            onOver(await finish())
          }}
        >
          {closing ? 'The last ones are shaking hands…' : left > 0 ? 'Go and wait by the wall' : 'Go and look at the wall'}
        </button>
      </aside>
    </div>
  )
}
