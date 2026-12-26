import { useMemo, useState, type ReactNode } from 'react'
import type { Color, GameOutcome, MoveRecord } from '../../core/chess/types'
import { stepAt } from '../../core/content/ranges'
import type { Person } from '../../core/people/people'
import type { GameRecord } from '../../core/save/schema'
import type { SaveStore } from '../../core/save/SaveStore'
import { HELP, levelFor } from '../../core/settings/settings'
import { Portrait, type Face } from '../art/Portrait'
import { KnownFacts } from '../notebook/KnownFacts'
import { useSettings } from '../settings/useSettings'
import { Prose } from '../story/Prose'
import { ChessGame } from './ChessGame'

interface CharacterGameProps {
  id: string
  name: string
  person: Person
  period: number
  human: Color
  store: SaveStore
  eventName: string
  clock?: { player: number; opponent: number }
  /** A game that counts: limited help, and nobody gives up early. */
  serious?: boolean
  /** What the unfinished game is kept under. */
  keepAs?: string
  /** On top of the help the difficulty gives. */
  extra?: { hints: number; guards: number }
  drawish?: number
  /** Knows how they play without having played them. */
  scouted?: boolean
  onPly?: (ply: number, lastMove?: MoveRecord) => void
  /** What's going on in the rest of the room. */
  room?: ReactNode
  onRecord: (game: GameRecord) => string | null
  actions?: ReactNode
  afterGame?: (outcome: GameOutcome) => ReactNode
}

/** A game against someone Sam knows, who plays the way they play and has something to say about it. */
export function CharacterGame(props: CharacterGameProps) {
  const { id, name, person, period, store, eventName, clock, serious, keepAs, extra, drawish, scouted, onPly, room, onRecord, actions, afterGame } = props
  const keep = useMemo(() => (keepAs ? { games: store.games, key: keepAs } : undefined), [store, keepAs])
  // A game that is gone on with keeps its colours, whatever day it is.
  const [human] = useState(() => keep?.games.get(keep.key)?.human ?? props.human)
  const { settings } = useSettings()
  const [face, setFace] = useState<Face>('calm')
  const [said, setSaid] = useState(person.say.start)
  const help = HELP[settings.difficulty]
  return (
    <ChessGame
      level={levelFor(stepAt(person.level, period), settings.difficulty)}
      human={human}
      opponentId={id}
      opponentName={name}
      style={person.style}
      book={human === 'w' ? person.openings.b : person.openings.w}
      clock={clock}
      eventName={eventName}
      casual={!serious}
      takebacks={serious ? (clock ? 0 : help.takebacks) : Infinity}
      hints={serious ? help.hints + (extra?.hints ?? 0) : settings.difficulty === 'challenge' ? 0 : Infinity}
      guards={extra?.guards}
      drawish={drawish}
      keep={keep}
      onPly={onPly}
      onRecord={(g) => {
        const drawn = g.result === '1/2-1/2'
        const won = !drawn && (g.result === '1-0') === (human === 'w')
        setFace(drawn ? 'calm' : won ? 'sad' : 'happy')
        setSaid(drawn ? '“Half each,” they agreed.' : won ? person.say.lose : person.say.win)
        return onRecord(g)
      }}
      settings={
        <>
          <div className="speaks">
            <Portrait look={person.look} period={period} face={face} />
            <p aria-live="polite">
              <Prose text={said} />
            </p>
          </div>
          {room}
          <KnownFacts id={id} person={person} period={period} store={store} scouted={scouted} open={scouted} />
        </>
      }
      actions={actions}
      afterGame={afterGame}
    />
  )
}
