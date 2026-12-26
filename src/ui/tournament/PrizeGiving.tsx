import { useState } from 'react'
import { half, placed, prizes, tidy } from '../../core/career/day'
import type { ClubEvent } from '../../core/career/events'
import { performance, SAM, teamScore } from '../../core/career/tournament'
import type { TournamentResult, TournamentState } from '../../core/save/schema'
import { playSound } from '../sound/audio'
import { Prose } from '../story/Prose'
import { Chart } from './Wall'

interface PrizeGivingProps {
  t: TournamentState
  event: ClubEvent
  name: (id: string) => string
  onHome: (result: Omit<TournamentResult, 'eventId' | 'playedAt'>, story: string) => void
}

/** Everybody stays for it. One prize at a time, with clapping. */
export function PrizeGiving({ t, event, name, onHome }: PrizeGivingProps) {
  const [list] = useState(() => prizes(t, event, name).reverse())
  const [shown, setShown] = useState(0)
  const table = placed(t)
  const place = table.findIndex((r) => r.id === SAM) + 1
  const mine = list.filter((p) => p.who === SAM)
  const [us, them] = teamScore(t)
  const all = shown >= list.length
  const score = table[place - 1].score
  const how = t.teams ? (us > them ? 'won' : us === them ? 'placed' : 'last') : place === 1 ? 'won' : place === table.length ? 'last' : 'placed'
  const played = performance(t)

  function home() {
    const result = t.teams
      ? { place: us > them ? 1 : 2, of: 2, score, prizes: [], team: [us, them] as [number, number] }
      : {
          place, of: table.length, score,
          prizes: mine.map((p) => `${p.title}, ${event.title}: ${p.what}`),
          ...(place > 1 && { winner: name(table[0].id) }),
          ...(event.rated && played !== null && { performance: played }),
        }
    onHome(result, mine.length > 0 ? 'He walked home with it under his arm. He took the long way, in case anybody asked.' : 'He walked home with the scoresheets in his top pocket.')
  }

  return (
    <div className="screen">
      <h2>{t.teams ? `Us ${half(us)}, ${event.against!.name} ${half(them)}` : 'The prizes'}</h2>
      {!t.teams && <p className="prose">Mr. Okoro tapped a mug with a pencil. Everybody stood about in their coats. Nobody’d gone home. You don’t.</p>}
      <ol className="prizes" aria-live="polite">
        {list.slice(0, shown + 1).map((p, i) => (
          <li key={p.id} className={`panel ${p.who === SAM && i < shown ? 'his' : ''}`}>
            <h3>{p.title}</h3>
            {i < shown ? (
              <>
                <p className="winner">{name(p.who)}</p>
                <p className="dim">{tidy(p.why)}</p>
                <p className="prose">
                  <Prose text={p.what} />
                </p>
              </>
            ) : (
              <button
                className="primary"
                autoFocus
                onClick={() => {
                  playSound('clap')
                  setShown(shown + 1)
                }}
              >
                “And it goes to…”
              </button>
            )}
          </li>
        ))}
      </ol>
      {all && (
        <>
          <p className="prose">
            <Prose text={event.end[how]} />
          </p>
          {!t.teams && (
            <>
              <p className="dim">
                Sam came {place} of {table.length}, with {half(score)}.{event.rated && played !== null && ` He played like somebody rated ${played}.`}
              </p>
              <Chart t={t} table={table} name={name} />
            </>
          )}
          <button className="primary" autoFocus={t.teams !== undefined} onClick={home}>
            Go home
          </button>
        </>
      )}
    </div>
  )
}
