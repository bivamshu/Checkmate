import { useMemo } from 'react'
import { tallies, total } from '../../core/career/career'
import { loadWorld } from '../../core/content/loadContent'
import { knowledge, type Person } from '../../core/people/people'
import type { SaveStore } from '../../core/save/SaveStore'
import { readSave } from '../../core/save/updateSave'
import { Prose } from '../story/Prose'

const TASTE: Record<string, string> = {
  Aggressor: 'Comes at you.',
  Strategist: 'Takes a square, and then another one.',
  Technician: 'Doesn’t give anything away.',
  Trickster: 'Asks funny questions.',
  Defender: 'Doesn’t go anywhere.',
  'Universal player': 'Plays whatever you don’t want.',
  Beginner: 'Hasn’t decided yet.',
}

interface KnownFactsProps {
  id: string
  person: Person
  period: number
  store: SaveStore
  open?: boolean
  /** Somebody has told him. */
  scouted?: boolean
}

/** What Sam has worked out about somebody by playing them. More games, more facts. */
export function KnownFacts({ id, person, period, store, open, scouted }: KnownFactsProps) {
  const record = useMemo(() => tallies(readSave(store).career.games, loadWorld().characters).get(id), [id, store])
  const games = record ? total(record) : 0
  const known = knowledge(scouted ? 3 : games)
  const note = person.notes.findLast((n) => n.after <= period)
  const openings = [...person.openings.w.slice(0, 2), ...person.openings.b.slice(0, 1)]
  return (
    <details className="facts" open={open}>
      <summary>What Sam knows about them</summary>
      {note && (
        <p>
          <Prose text={note.text} />
        </p>
      )}
      <p>{known.style ? TASTE[person.kind] : 'He’d have to play them to find out how they play.'}</p>
      {known.openings && (
        <ul>
          {openings.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      )}
      {known.weakness ? (
        <p>
          <Prose text={person.weakness} />
        </p>
      ) : (
        known.style && <p className="dim">He hasn’t seen enough of them to know where it goes wrong.</p>
      )}
      {record && (
        <p className="dim">
          Won {record.win}, drawn {record.draw}, lost {record.loss}
        </p>
      )}
    </details>
  )
}
