import { useEffect, useMemo, useState } from 'react'
import { canDo, COST, foodGone, forBlitz, lastGame, opponentOf, pairingsUp, spend, type Doing } from '../../core/career/day'
import type { ClubEvent } from '../../core/career/events'
import { chance, SAM, standings } from '../../core/career/tournament'
import { loadPuzzles } from '../../core/content/loadContent'
import { during } from '../../core/content/ranges'
import type { People } from '../../core/people/people'
import type { SaveStore } from '../../core/save/SaveStore'
import type { GameRecord, SaveData, TournamentState } from '../../core/save/schema'
import { CharacterGame } from '../play/CharacterGame'
import { playSound } from '../sound/audio'
import { Prose } from '../story/Prose'
import { PuzzleView } from '../training/Training'
import { Postmortem } from './Postmortem'
import { gameKey } from './gameKey'
import { Chart, Pairings } from './Wall'

interface BreakProps {
  t: TournamentState
  event: ClubEvent
  store: SaveStore
  people: People
  period: number
  name: (id: string) => string
  onChange: (t: TournamentState, edit?: (s: SaveData) => void) => void
  onRecord: (g: GameRecord) => string | null
}

/** Likes Sam a little more. Visitors aren't anybody yet, so nothing is written down about them. */
const warm = (id: string, n: number) => (s: SaveData) => {
  const r = s.relationships[id] ?? { affinity: 0, flags: {} }
  s.relationships[id] = { ...r, affinity: Math.min(100, r.affinity + n) }
}

/** The time between two rounds. It's never enough for everything. */
export function Break({ t, event, store, people, period, name, onChange, onRecord }: BreakProps) {
  const [doing, setDoing] = useState<Doing | null>(null)
  const [told, setTold] = useState<string | null>(null)
  const [well, setWell] = useState(false)
  const round = t.rounds.length
  const low = (id: string) => name(id).replace(/^The /, 'the ')
  const last = lastGame(t)
  const before = last && (last.white === SAM ? last.black : last.white)
  const next = opponentOf(t)
  const partner = forBlitz(t, people)
  const up = pairingsUp(t)
  const puzzle = useMemo(() => {
    const all = loadPuzzles().filter((s) => s.after <= period).flatMap((s) => s.puzzles)
    return all[Math.floor(chance(t.seed, round, 'crowd')() * all.length)]
  }, [period, t.seed, round])

  useEffect(() => {
    if (up) playSound('bell')
  }, [up])

  function did(what: Doing, text: string, went = false, edit?: (s: SaveData) => void) {
    onChange(spend(t, what, { well: went }), edit)
    setTold(text)
    setDoing(null)
    setWell(false)
  }

  if (doing === 'postmortem' && last && before) {
    return (
      <Postmortem
        game={last}
        opponent={name(before)}
        onDone={(good) => did('postmortem', good ? `He’d learned something, and so had ${low(before)}. They’d stopped being people who’d just played each other.` : `They left it set up. ${name(before)} was still looking at it when he went.`, good, people[before].metBy?.startsWith('met.') ? undefined : warm(before, 2))}
      />
    )
  }
  if (doing === 'crowd' && puzzle) {
    return (
      <PuzzleView
        puzzle={puzzle}
        title="There’s a crowd round this one"
        onSolved={(mistakes) => setWell(mistakes <= 1)}
        onNext={null}
        backLabel="Squeeze out again"
        onBack={() => did('crowd', well ? 'He’d said the move out loud without meaning to. There was a bit of a silence. Then somebody played it. “Who’s *he*?” said somebody at the back.' : 'There were nine people round one board, and they all had a finger in it. He never did hear the answer.', well)}
      />
    )
  }
  if (doing === 'blitz' && partner) {
    return (
      <CharacterGame
        id={partner}
        name={name(partner)}
        person={people[partner]}
        period={period}
        human={chance(t.seed, round, 'side')() < 0.5 ? 'w' : 'b'}
        store={store}
        eventName="Three minutes, for fun"
        clock={{ player: 180, opponent: 180 }}
        keepAs={`${gameKey(t)}:blitz`}
        onRecord={onRecord}
        afterGame={() => (
          <button className="primary" autoFocus onClick={() => did('blitz', 'It hadn’t counted for anything. He was still grinning when he got back to the wall.')}>
            Laugh, and put them back
          </button>
        )}
      />
    )
  }

  const gone = foodGone(t)
  const lines = event.air.filter((a) => during(a, period))
  const air = lines[(Math.floor(chance(t.seed, 'air')() * lines.length) + round) % Math.max(1, lines.length)]
  const things: { id: Doing; label: string; gets: string; go: () => void; hide?: boolean }[] = [
    { id: 'postmortem', label: `Go through it with ${before ? low(before) : 'them'}`, gets: 'Find the better move, for an extra hint.', go: () => setDoing('postmortem'), hide: !before || last!.moves.length < 16 },
    { id: 'eat', label: 'Have something to eat', gets: 'His hand will stop once before a bad mistake. It goes quickly.', go: () => did('eat', gone ? event.food.gone : event.food.there) },
    { id: 'crowd', label: 'See what the crowd’s looking at', gets: 'A puzzle, for an extra hint.', go: () => setDoing('crowd'), hide: !puzzle },
    { id: 'blitz', label: `Three minutes with ${partner ? low(partner) : 'somebody'}`, gets: 'For no reason at all.', go: () => setDoing('blitz'), hide: !partner },
    { id: 'air', label: 'Go outside', gets: 'See who’s there.', go: () => did('air', air.text, false, air.id ? warm(air.id, 1) : undefined), hide: !air },
    {
      id: 'ask', label: `Ask about ${next ? low(next) : 'them'}`, gets: 'What they open with, and where it goes wrong.', hide: !next || !up,
      go: () => did('ask', `He asked three people about ${low(next!)}. The first two only wanted to talk about themselves. The third one said: ${people[next!].weakness}`),
    },
  ]
  const results = t.rounds.at(-2) ?? []
  return (
    <div className="screen">
      <h2>{event.title}</h2>
      <p className="subtitle" role="status">
        {t.minutes > 0 ? `${t.minutes} minutes till round ${round}` : `They’re ready for round ${round}`}
      </p>
      {told && (
        <p className="prose" aria-live="polite">
          <Prose text={told} />
        </p>
      )}
      {up && (
        <section>
          <h3>The pairings are up</h3>
          <Pairings t={t} name={name} />
        </section>
      )}
      <div className="things">
        {things.filter((x) => !x.hide).map((x) => (
          <button key={x.id} disabled={!canDo(t, x.id)} onClick={x.go}>
            <strong>{x.label}</strong>
            <small>{t.done.includes(x.id) ? 'Done' : `${COST[x.id]} minutes. ${x.gets}`}</small>
          </button>
        ))}
      </div>
      <button className="primary" onClick={() => onChange({ ...t, stage: 'wall' })}>
        {up ? 'Go and find his board' : 'Wait by the wall till it’s time'}
      </button>
      <details>
        <summary>How round {round - 1} went</summary>
        <ul className="pairings">
          {results.map((g) => (
            <li key={g.white} className={g.white === SAM || g.black === SAM ? 'me' : ''}>
              {g.black === null ? `${name(g.white)} sat out` : `${name(g.white)} ${g.result === '1/2-1/2' ? '½–½' : g.result.replace('-', '–')} ${name(g.black)}`}
            </li>
          ))}
        </ul>
      </details>
      <Chart t={t} table={standings(t)} name={name} />
      <p className="dim">In the chart, “1 v 4” is a win against whoever’s fourth.</p>
    </div>
  )
}
