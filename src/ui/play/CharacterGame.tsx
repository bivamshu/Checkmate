import { useState, type ReactNode } from 'react'
import type { Color, GameOutcome } from '../../core/chess/types'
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
  onRecord: (game: GameRecord) => string | null
  actions?: ReactNode
  afterGame?: (outcome: GameOutcome) => ReactNode
}

/** A game against someone Sam knows, who plays the way they play and has something to say about it. */
export function CharacterGame({ id, name, person, period, human, store, eventName, clock, serious, onRecord, actions, afterGame }: CharacterGameProps) {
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
      hints={serious ? help.hints : settings.difficulty === 'challenge' ? 0 : Infinity}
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
          <KnownFacts id={id} person={person} period={period} store={store} />
        </>
      }
      actions={actions}
      afterGame={afterGame}
    />
  )
}
