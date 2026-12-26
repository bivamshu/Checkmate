import { useEffect, useRef, useState } from 'react'
import type { GameOutcome } from '../../core/chess/types'
import type { EpisodeManifest } from '../../core/content/types'
import { STOCKFISH_LEVELS } from '../../core/engine/StockfishOpponent'
import type { SaveStore } from '../../core/save/SaveStore'
import { readSave, updateSave } from '../../core/save/updateSave'
import { advance, applyToSave, begin, choose, clubRating, currentBeat, fillText, finishMatch, onlineName, onlineRating, type StoryState } from '../../core/story/runtime'
import type { MatchBeat, MatchResult, Story, World } from '../../core/story/types'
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
  episode: EpisodeManifest
  story: Story
  world: World
  store: SaveStore
  onExit: () => void
}

function resultFor(beat: MatchBeat, outcome: GameOutcome): MatchResult {
  if (!('winner' in outcome)) return 'draw'
  return outcome.winner === beat.playerColor ? 'win' : 'loss'
}

export function StoryScreen({ episode, story, world, store, onExit }: StoryScreenProps) {
  const [{ initial, replay }] = useState(() => {
    const save = readSave(store)
    // Replaying a finished episode never changes saved progress.
    return { initial: begin(story, save), replay: save.story.completedEpisodes.includes(story.episodeId) }
  })
  const [state, setState] = useState<StoryState>(initial)
  /** What has already been said in this scene. */
  const [log, setLog] = useState<Line[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const latest = useRef<HTMLDivElement>(null)

  const beat = currentBeat(story, state)
  const { sceneId, beat: beatIndex } = state.position
  const beatKey = `${sceneId}:${beatIndex}`

  useEffect(() => {
    latest.current?.scrollIntoView({ block: 'nearest' })
  }, [beatKey, state.done])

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
        <p className="place">End of episode {episode.number}</p>
        <h2>{episode.title}</h2>
        {notice && <p className="notice">{notice}</p>}
        <button className="primary" autoFocus onClick={onExit}>
          Back to menu
        </button>
      </section>
    )
  }

  const place = <p className="place">{world.locations[story.scenes.get(sceneId)!.location]}</p>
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
    const game = (
      <ChessGame
        key={beatKey}
        level={STOCKFISH_LEVELS.find((l) => l.id === beat.level)!}
        human={beat.playerColor}
        playerName={beat.online ? onlineName(state) : undefined}
        opponentName={world.characters[beat.opponent]}
        book={beat.book}
        start={beat}
        clock={beat.clock}
        online={beat.online && { minutes: beat.online.minutes, playerRating: rating, opponentRating: beat.online.rating }}
        eventName={episode.title}
        allowUndo={false}
        settings={beat.notes && <Notes notes={beat.notes} />}
        onRecord={
          replay
            ? undefined
            : (record) => updateSave(store, (s) => void s.career.games.push({ ...record, episodeId: episode.id }))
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
