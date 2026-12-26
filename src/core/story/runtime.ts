// Pure story state machine. The UI shows currentBeat() and calls one of the transitions.
import type { FlagValue, SaveData, StoryCheckpoint } from '../save/schema'
import type { Beat, MatchResult, Story } from './types'

export interface StoryState {
  position: StoryCheckpoint
  flags: Record<string, FlagValue>
  affinity: Record<string, number>
  done: boolean
}

const RATING_FLAG = 'online.rating'
const NAME_FLAG = 'online.name'
const START_RATING = 400
/** Sam's tournament rating. Unset until he has one. */
const CLUB_FLAG = 'club.rating'

export function onlineRating(state: StoryState): number {
  const r = state.flags[RATING_FLAG]
  return typeof r === 'number' ? r : START_RATING
}

export function clubRating(state: Pick<StoryState, 'flags'>): number | null {
  const r = state.flags[CLUB_FLAG]
  return typeof r === 'number' ? r : null
}

/** Fills {rating} and {online} in authored text with Sam's current numbers. */
export function fillText(state: StoryState, text: string): string {
  return text
    .replaceAll('{rating}', String(clubRating(state) ?? 'unrated'))
    .replaceAll('{online}', String(onlineRating(state)))
    .replaceAll('{username}', onlineName(state))
}

/** Sam's username on the online site, chosen in the story. */
export function onlineName(state: StoryState): string {
  const n = state.flags[NAME_FLAG]
  return typeof n === 'string' ? n : 'Sam'
}

/** Elo update with K = 40, like a new account whose rating still moves quickly. */
export function ratingAfter(mine: number, theirs: number, result: MatchResult): number {
  const score = { win: 1, draw: 0.5, loss: 0 }[result]
  return Math.max(100, Math.round(mine + 40 * (score - 1 / (1 + 10 ** ((theirs - mine) / 400)))))
}

const clamp = (n: number) => Math.max(-100, Math.min(100, n))

/** Moves past beats whose conditions fail and across scene ends, until a playable beat or the end. */
function settle(story: Story, state: StoryState): StoryState {
  let { sceneId, beat } = state.position
  const visited = new Set<string>()
  for (;;) {
    const scene = story.scenes.get(sceneId)
    if (!scene) throw new Error(`Unknown scene "${sceneId}"`)
    for (; beat < scene.beats.length; beat++) {
      const b = scene.beats[beat]
      const holds = ([k, v]: [string, FlagValue | FlagValue[]]) =>
        Array.isArray(v) ? v.includes(state.flags[k]) : state.flags[k] === v
      if (!Object.entries(b.if ?? {}).every(holds)) continue
      if (b.type !== 'set') return { ...state, position: { sceneId, beat } }
      const flags = { ...state.flags, ...b.set }
      for (const [k, by] of Object.entries(b.add ?? {})) flags[k] = (typeof flags[k] === 'number' ? flags[k] : 0) + by
      state = { ...state, flags }
    }
    if (!scene.next) {
      return { ...state, position: { sceneId, beat }, done: true, flags: { ...state.flags, [story.completionEvent]: true } }
    }
    if (visited.has(sceneId)) throw new Error(`Scenes loop without a playable beat at "${sceneId}"`)
    visited.add(sceneId)
    sceneId = scene.next
    beat = 0
  }
}

/** Starts the episode, or resumes it if the save has a checkpoint in it that still exists. */
export function begin(story: Story, save: SaveData): StoryState {
  const cp = save.story.currentEpisode === story.episodeId ? save.story.checkpoint : null
  const scene = cp && story.scenes.get(cp.sceneId)
  const position = scene ? { sceneId: scene.id, beat: cp.beat < scene.beats.length ? cp.beat : 0 } : { sceneId: story.entryPoint, beat: 0 }
  const affinity = Object.fromEntries(Object.entries(save.relationships).map(([id, r]) => [id, r.affinity]))
  return settle(story, { position, flags: { ...save.story.flags }, affinity, done: false })
}

export function currentBeat(story: Story, state: StoryState): Beat | null {
  if (state.done) return null
  return story.scenes.get(state.position.sceneId)?.beats[state.position.beat] ?? null
}

function step(story: Story, state: StoryState): StoryState {
  return settle(story, { ...state, position: { ...state.position, beat: state.position.beat + 1 } })
}

/** Continues past a text or board beat. */
export function advance(story: Story, state: StoryState): StoryState {
  const b = currentBeat(story, state)
  return b?.type === 'text' || b?.type === 'board' ? step(story, state) : state
}

export function choose(story: Story, state: StoryState, index: number): StoryState {
  const b = currentBeat(story, state)
  const option = b?.type === 'choice' ? b.options[index] : undefined
  if (!option) return state
  const affinity = { ...state.affinity }
  for (const [id, n] of Object.entries(option.affinity ?? {})) affinity[id] = clamp((affinity[id] ?? 0) + n)
  return step(story, { ...state, affinity, flags: { ...state.flags, ...option.set } })
}

export function finishMatch(story: Story, state: StoryState, result: MatchResult): StoryState {
  const b = currentBeat(story, state)
  if (b?.type !== 'match') return state
  const flags = { ...state.flags, [b.flag]: result }
  if (b.online) flags[RATING_FLAG] = ratingAfter(onlineRating(state), b.online.rating, result)
  const club = clubRating(state)
  if (b.rated && club !== null) flags[CLUB_FLAG] = ratingAfter(club, b.rated, result)
  return step(story, { ...state, flags })
}

/** Writes story progress into a save. */
export function applyToSave(story: Story, state: StoryState, save: SaveData): void {
  Object.assign(save.story.flags, state.flags)
  for (const [id, affinity] of Object.entries(state.affinity)) {
    save.relationships[id] = { ...(save.relationships[id] ?? { flags: {} }), affinity }
  }
  if (story.side) return
  save.story.currentEpisode = state.done ? null : story.episodeId
  save.story.checkpoint = state.done ? null : state.position
  if (state.done && !save.story.completedEpisodes.includes(story.episodeId)) save.story.completedEpisodes.push(story.episodeId)
}
