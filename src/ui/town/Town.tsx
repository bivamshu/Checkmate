import { useEffect, useState } from 'react'
import { fieldFor, isOn, teamsFor, type ClubEvent } from '../../core/career/events'
import { startTournament } from '../../core/career/tournament'
import { loadEncounters, loadEncounterStories, loadEvents, loadPeople, loadTown, loadWorld } from '../../core/content/loadContent'
import type { SaveData } from '../../core/save/schema'
import type { SaveStore } from '../../core/save/SaveStore'
import { readSave, updateSave } from '../../core/save/updateSave'
import { clubRating } from '../../core/story/runtime'
import { DAY_NAMES, dayOf, encounterAt, periodOf, placeNow, placesAt, type Activity, type Place } from '../../core/town/town'
import { Portrait } from '../art/Portrait'
import { moodOf } from '../art/places'
import { Scenery } from '../art/Scenery'
import { CharacterGame } from '../play/CharacterGame'
import { setMood } from '../sound/audio'
import { Prose } from '../story/Prose'
import { StoryScreen } from '../story/StoryScreen'
import { TournamentDay } from '../tournament/TournamentDay'

type View = { name: 'map' } | { name: 'place'; id: string } | { name: 'game'; id: string; place: string } | { name: 'scene'; id: string; place: string } | { name: 'event'; place: string }

const affinityOf = (save: SaveData) => (id: string) => save.relationships[id]?.affinity ?? 0

export function Town({ store, onTraining }: { store: SaveStore; onTraining: () => void }) {
  const [save, setSave] = useState(() => readSave(store))
  // A tournament that's going on is where Sam is.
  const [view, setView] = useState<View>(() => (save.career.tournament ? { name: 'event', place: 'chess-club' } : { name: 'map' }))
  const [notice, setNotice] = useState<string | null>(null)
  /** What just happened, told on the map after the day moves on. */
  const [passed, setPassed] = useState<string | null>(null)
  const town = loadTown()
  const world = loadWorld()
  const people = loadPeople()
  const period = periodOf(save)
  const day = dayOf(save.world.day)
  const waiting = (p: Place) => encounterAt(loadEncounters(), p, { flags: save.story.flags, affinity: affinityOf(save) }, period, day)

  const here = 'place' in view ? view.place : view.name === 'place' ? view.id : null
  useEffect(() => {
    if (view.name !== 'scene') setMood(here ? moodOf(here) : 'none')
    return () => setMood('none')
  }, [here, view.name])

  function change(edit: (s: SaveData) => void) {
    setNotice(updateSave(store, edit))
    setSave(readSave(store))
  }

  /** One thing a day: a game, a job or a tournament round uses it up. Looking and talking are free. */
  function endDay(story: string | null, edit?: (s: SaveData) => void) {
    change((s) => {
      edit?.(s)
      s.world.day += 1
    })
    setPassed(story)
    setView({ name: 'map' })
  }

  function doActivity(place: Place, a: Activity) {
    const key = `did.${place.id}.${a.id}`
    const times = Number(save.story.flags[key] ?? 0)
    endDay(a.lines[times % a.lines.length], (s) => {
      s.story.flags[key] = times + 1
      for (const [id, n] of Object.entries(a.affinity ?? {})) {
        const r = s.relationships[id] ?? { affinity: 0, flags: {} }
        s.relationships[id] = { ...r, affinity: Math.min(100, r.affinity + n) }
      }
    })
  }

  function enter(event: ClubEvent, place: string) {
    change((s) => {
      const seed = Math.floor(Math.random() * 1e9)
      s.career.tournament = startTournament(event.id, fieldFor(event, people, period, s.story.flags, clubRating(s.story) ?? 1000), { seed, teams: teamsFor(event, period) })
    })
    setView({ name: 'event', place })
  }

  if (period === 0) {
    return (
      <div className="screen">
        <h2>Around town</h2>
        <p>He doesn’t know where to go yet. Play the first episode.</p>
      </div>
    )
  }

  if (view.name === 'scene') {
    return (
      <StoryScreen
        key={view.id}
        story={loadEncounterStories().get(view.id)!}
        world={world}
        people={people}
        store={store}
        exitLabel="Go on"
        onExit={() => {
          setSave(readSave(store))
          setView({ name: 'place', id: view.place })
        }}
      />
    )
  }

  if (view.name === 'game') {
    const back = view.place
    return (
      <CharacterGame
        id={view.id}
        name={world.characters[view.id]}
        person={people[view.id]}
        period={period}
        human={save.world.day % 2 === 0 ? 'b' : 'w'}
        store={store}
        eventName={world.locations[back]}
        keepAs={`town:${view.id}`}
        onRecord={(g) => updateSave(store, (s) => void s.career.games.push(g))}
        actions={<button onClick={() => setView({ name: 'place', id: back })}>Leave it for now</button>}
        afterGame={() => (
          <button className="primary" autoFocus onClick={() => endDay('That was the evening gone.')}>
            Go home
          </button>
        )}
      />
    )
  }

  if (view.name === 'event' && save.career.tournament) {
    return (
      <TournamentDay store={store} onDone={endDay} />
    )
  }

  const noticeLine = notice && (
    <p className="notice" role="status">
      {notice}
    </p>
  )

  if (view.name !== 'map' && here) {
    const place = town.find((p) => p.id === here)!
    const now = placeNow(place, period, day)
    const scene = waiting(place)
    const events = now.closed ? [] : loadEvents().filter((e) => e.place === place.id && isOn(e, period))
    const lastWinner = (id: string) => save.career.results.findLast((r) => r.eventId === id)?.winner
    return (
      <div className="screen">
        <Scenery location={place.id} />
        <div className="place-head">
          <div>
            <h2>{world.locations[place.id]}</h2>
            <p className="dim">{DAY_NAMES[day]}</p>
          </div>
          <button onClick={() => setView({ name: 'map' })}>Go somewhere else</button>
        </div>
        {noticeLine}
        <p className="prose">
          <Prose text={now.closed ?? now.look} />
        </p>
        {scene && (
          <button className="primary happening" onClick={() => setView({ name: 'scene', id: scene, place: place.id })}>
            Something’s going on. Have a look.
          </button>
        )}
        {now.people.map((p) => (
          <article key={p.id} className="visitor">
            {people[p.id] ? <Portrait look={people[p.id].look} period={period} size={56} /> : <span className="chip" aria-hidden="true">♙</span>}
            <div>
              <strong>{world.characters[p.id]}</strong>
              <p className="prose">
                <Prose text={p.line} />
              </p>
              {p.refusal && (
                <details>
                  <summary>Ask for a game</summary>
                  <p className="prose">
                    <Prose text={p.refusal} />
                  </p>
                </details>
              )}
              {p.plays && <button onClick={() => setView({ name: 'game', id: p.id, place: place.id })}>{store.games.get(`town:${p.id}`) ? 'Finish your game' : 'Ask for a game'}</button>}
            </div>
          </article>
        ))}
        {!now.closed && now.people.length === 0 && <p className="dim">There’s nobody about.</p>}
        {now.things.length > 0 && (
          <section>
            <h3>Look at</h3>
            {now.things.map((t) => (
              <details key={t.id} className="thing">
                <summary>{t.label}</summary>
                <p className="prose">
                  <Prose text={t.text} />
                </p>
              </details>
            ))}
          </section>
        )}
        {events.length > 0 && (
          <section>
            <h3>On the noticeboard</h3>
            {[...events].sort((a, b) => Number((b.day ?? 'Thu') === day) - Number((a.day ?? 'Thu') === day)).map((e) => {
              const on = e.day ?? 'Thu'
              const winner = lastWinner(e.id)
              return (
                <section key={e.id} className={on === day ? 'panel' : 'later'}>
                  <h4>
                    {e.title} <span className="dim">{on === day ? 'Today' : `${DAY_NAMES[on]}s`}</span>
                  </h4>
                  <p>{e.text}</p>
                  {winner && <p className="dim">{winner} won the last one.</p>}
                  {on === day && (
                    <button className="primary" onClick={() => enter(e, place.id)}>
                      Put his name down
                    </button>
                  )}
                </section>
              )
            })}
          </section>
        )}
        {(now.activities.length > 0 || (place.training && !now.closed)) && (
          <section>
            <h3>Things to do</h3>
            <div className="choices">
              {now.activities.map((a) => (
                <button key={a.id} onClick={() => doActivity(place, a)}>
                  {a.label}
                </button>
              ))}
              {place.training && <button onClick={onTraining}>Practise on his own</button>}
            </div>
            {now.activities.length > 0 && <p className="dim">Doing something, or playing somebody, uses up the day.</p>}
          </section>
        )}
      </div>
    )
  }

  return (
    <div className="screen">
      <h2>{DAY_NAMES[day]}</h2>
      {noticeLine}
      {passed ? (
        <p className="prose">
          <Prose text={passed} />
        </p>
      ) : (
        <p className="subtitle">Where’s he going?</p>
      )}
      <ul className="places">
        {placesAt(town, period).map((p) => {
          const now = placeNow(p, period, day)
          const who = now.people.map((x) => world.characters[x.id])
          return (
            <li key={p.id}>
              <button
                className="place-card"
                onClick={() => {
                  setPassed(null)
                  setView({ name: 'place', id: p.id })
                }}
              >
                <Scenery location={p.id} small />
                <strong>{world.locations[p.id]}</strong>
                <small>{waiting(p) ? 'Something’s going on' : who.length > 0 ? who.join(', ') : 'Quiet'}</small>
              </button>
            </li>
          )
        })}
      </ul>
      <button onClick={() => endDay(null)}>Stay in, and wait for {DAY_NAMES[dayOf(save.world.day + 1)]}</button>
    </div>
  )
}
