import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameOutcome } from '../../core/chess/types'
import type { EpisodeManifest } from '../../core/content/types'
import type { Recap } from '../../core/content/loadContent'
import type { People } from '../../core/people/people'
import { HELP, levelFor } from '../../core/settings/settings'
import { periodOf } from '../../core/town/town'
import type { SaveStore } from '../../core/save/SaveStore'
import { readSave, updateSave } from '../../core/save/updateSave'
import { advance, applyToSave, begin, choose, clubRating, currentBeat, fillText, finishMatch, onlineName, onlineRating, type StoryState } from '../../core/story/runtime'
import type { MatchBeat, MatchResult, Story, World } from '../../core/story/types'
import { moodOf } from '../art/places'
import { Scenery } from '../art/Scenery'
import { KnownFacts } from '../notebook/KnownFacts'
import { useSettings } from '../settings/useSettings'
import { setMood } from '../sound/audio'
import { OnlineFrame } from '../online/OnlineFrame'
import { ChessGame } from '../play/ChessGame'
import { BoardChoice, BoardScene, Notes } from './BoardScene'
import { Prose } from './Prose'
import './StoryScreen.css'

interface Line {
  speaker?: string
  text: string
}

interface StoryScreenProps {
  /** Omitted for side scenes. */
  episode?: EpisodeManifest
  story: Story
  world: World
  people: People
  store: SaveStore
  /** What happened last time, shown before the first scene. */
  previously?: string
  recap?: Recap
  onExit: () => void
  exitLabel?: string
}

function resultFor(beat: MatchBeat, outcome: GameOutcome): MatchResult {
  if (!('winner' in outcome)) return 'draw'
  return outcome.winner === beat.playerColor ? 'win' : 'loss'
}

export function StoryScreen({ episode, story, world, people, store, previously, recap, onExit, exitLabel = 'Back to menu' }: StoryScreenProps) {
  const [{ initial, replay, period }] = useState(() => {
    const save = readSave(store)
    // Replaying a finished episode never changes saved progress.
    return { initial: begin(story, save), replay: save.story.completedEpisodes.includes(story.episodeId), period: periodOf(save) }
  })
  const [state, setState] = useState<StoryState>(initial)
  /** What has already been said in this scene. */
  const [log, setLog] = useState<Line[]>([])
  const { settings } = useSettings()
  const atStart = initial.position.sceneId === story.entryPoint && initial.position.beat === 0
  const [intro, setIntro] = useState(!!previously && atStart)
  const [notice, setNotice] = useState<string | null>(null)
  const latest = useRef<HTMLDivElement>(null)

  const beat = currentBeat(story, state)
  const { sceneId, beat: beatIndex } = state.position
  const beatKey = `${sceneId}:${beatIndex}`
  const keep = useMemo(() => ({ games: store.games, key: `${replay ? 'again' : 'story'}:${story.episodeId}:${beatKey}` }), [store, replay, story, beatKey])

  useEffect(() => {
    latest.current?.scrollIntoView({ block: 'nearest' })
  }, [beatKey, state.done])

  const location = story.scenes.get(sceneId)!.location
  useEffect(() => {
    setMood(moodOf(location))
    return () => setMood('none')
  }, [location])

  function go(next: StoryState, said?: Line) {
    setState(next)
    if (next.position.sceneId !== sceneId) setLog([])
    else if (said) setLog((l) => [...l, said])
    if (!replay) {
      const message = updateSave(store, (s) => applyToSave(story, next, s))
      if (message) setNotice(message)
    }
  }

  const spoken = (line: Line): Line => ({ speaker: line.speaker, text: fillText(state, line.text) })
  const renderLine = (line: Line) => (
    <>
      {line.speaker && <strong className="speaker">{world.characters[line.speaker]}</strong>}
      <Prose text={line.text} />
    </>
  )

  if (!beat) {
    return (
      <section className="story ending" ref={latest}>
        {episode && (
          <>
            <p className="place">End of episode {episode.number}</p>
            <h2>{episode.title}</h2>
            {recap?.milestone && <p className="milestone">In the career book: {recap.milestone}</p>}
          </>
        )}
        {notice && <p className="notice">{notice}</p>}
        <button className="primary" autoFocus onClick={onExit}>
          {exitLabel}
        </button>
      </section>
    )
  }

  if (intro && previously) {
    return (
      <section className="story">
        <p className="place">Previously</p>
        <p className="beat">{previously}</p>
        <div className="story-actions">
          <button className="primary" autoFocus onClick={() => setIntro(false)}>
            Continue
          </button>
        </div>
      </section>
    )
  }

  const place = <p className="place">{world.locations[location]}</p>
  const noticeLine = notice && (
    <p className="notice" role="status">
      {notice}
    </p>
  )

  if (beat.type === 'choice' && (beat.fen || beat.moves)) {
    return (
      <>
        {place}
        {noticeLine}
        <BoardChoice
          key={beatKey}
          beat={beat}
          nameOf={(id) => world.characters[id]}
          onChoose={(i) => go(choose(story, state, i), { text: beat.options[i].text })}
        />
      </>
    )
  }

  if (beat.type === 'set') return null

  if (beat.type === 'board') {
    const scene = (
      <BoardScene
        key={beatKey}
        beat={beat}
        nameOf={(id) => world.characters[id]}
        onDone={() => go(advance(story, state))}
      />
    )
    return (
      <>
        {place}
        {noticeLine}
        {beat.online ? <OnlineFrame site={world.onlineSite} mode="Puzzles">{scene}</OnlineFrame> : scene}
      </>
    )
  }

  if (beat.type === 'match') {
    const rating = onlineRating(state)
    const person = people[beat.opponent]
    const help = HELP[settings.difficulty]
    const game = (
      <ChessGame
        key={beatKey}
        level={levelFor(beat.level, settings.difficulty)}
        opponentId={beat.opponent}
        style={person?.style}
        takebacks={beat.clock || beat.online ? 0 : help.takebacks}
        hints={beat.online ? 0 : help.hints}
        human={beat.playerColor}
        playerName={beat.online ? onlineName(state) : undefined}
        opponentName={world.characters[beat.opponent]}
        book={beat.book}
        start={beat}
        clock={beat.clock}
        online={beat.online && { minutes: beat.online.minutes, playerRating: rating, opponentRating: beat.online.rating }}
        eventName={episode?.title ?? world.locations[location]}
        keep={keep}
        settings={
          <>
            {beat.notes && <Notes notes={beat.notes} />}
            {person && period >= person.met && <KnownFacts id={beat.opponent} person={person} period={period} store={store} />}
          </>
        }
        onRecord={
          replay
            ? undefined
            : (record) => {
                const won = record.result === (beat.playerColor === 'w' ? '1-0' : '0-1')
                const after = finishMatch(story, state, record.result === '1/2-1/2' ? 'draw' : won ? 'win' : 'loss')
                const club = clubRating(after)
                const counted = beat.online
                  ? { kind: 'online' as const, after: onlineRating(after) }
                  : beat.rated && club !== null
                    ? { kind: 'club' as const, after: club }
                    : undefined
                // The story moves on with the result, so closing the page can't undo a loss.
                return updateSave(store, (s) => {
                  s.career.games.push({ ...record, episodeId: episode?.id, rating: counted })
                  applyToSave(story, after, s)
                })
              }
        }
        afterGame={(outcome) => {
          const next = finishMatch(story, state, resultFor(beat, outcome))
          const club = clubRating(state)
          const [now, before] = beat.online ? [onlineRating(next), rating] : [clubRating(next) ?? 0, club ?? 0]
          const change = now - before
          return (
            <>
              {(beat.online || (beat.rated && club !== null)) && (
                <p className="rating-change">
                  Rating: {now} ({change < 0 ? '−' : '+'}
                  {Math.abs(change)})
                </p>
              )}
              <button className="primary" autoFocus onClick={() => go(next)}>
                Continue
              </button>
            </>
          )
        }}
      />
    )
    return (
      <>
        {place}
        {noticeLine}
        {beat.online ? (
          <OnlineFrame site={world.onlineSite} mode={`Rapid · ${beat.online.minutes} min`}>
            {game}
          </OnlineFrame>
        ) : (
          game
        )}
      </>
    )
  }

  return (
    <section className="story">
      <Scenery key={location} location={location} />
      {place}
      {noticeLine}
      <div className="log" aria-live="polite">
        {log.map((line, i) => (
          <p key={i} className="beat past">
            {renderLine(line)}
          </p>
        ))}
        {beat.type === 'text' && <p className="beat">{renderLine(spoken(beat))}</p>}
      </div>
      <div className="story-actions" ref={latest}>
        {beat.type === 'text' ? (
          <button key="continue" className="primary" autoFocus onClick={() => go(advance(story, state), spoken(beat))}>
            Continue
          </button>
        ) : (
          beat.options.map((o, i) => (
            <button
              key={`${beatKey}:${i}`}
              className="option"
              onClick={() => go(choose(story, state, i), { text: o.text })}
            >
              <Prose text={o.text} />
            </button>
          ))
        )}
      </div>
    </section>
  )
}
