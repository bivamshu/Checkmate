// Vite-specific: discovers content files at build time. Pure logic lives in catalog.ts and story/parse.ts.
import encounterList from '../../../content/encounters.json'
import encounterScript from '../../../content/encounters.story?raw'
import eventList from '../../../content/events.json'
import peopleFile from '../../../content/people.json'
import puzzleFile from '../../../content/puzzles.json'
import townFile from '../../../content/town.json'
import worldFile from '../../../content/world.json'
import type { ClubEvent } from '../career/events'
import type { People } from '../people/people'
import { buildStory, parseScene, parseWorld } from '../story/parse'
import { compileScript, smartQuotes } from '../story/script'
import type { Story, World } from '../story/types'
import type { Encounter, Place } from '../town/town'
import type { PuzzleSet } from '../training/training'
import { buildCatalog, ContentError, parseEpisode, parseSeason } from './catalog'
import type { ContentCatalog } from './types'

const seasonFiles = import.meta.glob('/content/seasons/*/manifest.json', { eager: true, import: 'default' })
const episodeFiles = import.meta.glob('/content/seasons/*/episodes/*/episode.json', { eager: true, import: 'default' })
const sceneFiles = import.meta.glob('/content/seasons/*/episodes/*/scenes/*.json', { eager: true, import: 'default' })
const scriptFiles = import.meta.glob<string>('/content/seasons/*/episodes/*/script.story', {
  eager: true,
  import: 'default',
  query: '?raw',
})

const recapFiles = import.meta.glob('/content/seasons/*/recaps.json', { eager: true, import: 'default' })

let cached: ContentCatalog | null = null

export function loadCatalog(): ContentCatalog {
  cached ??= buildCatalog(
    Object.entries(seasonFiles).map(([path, raw]) => parseSeason(path, raw)),
    Object.entries(episodeFiles).map(([path, raw]) => parseEpisode(path, raw)),
  )
  return cached
}

export function loadWorld(): World {
  return parseWorld('/content/world.json', worldFile)
}

const stories = new Map<string, Story>()

/** An episode's scenes are in script.story, or in the scenes/ folder, next to its episode.json. */
export function loadStory(episodeId: string): Story {
  const known = stories.get(episodeId)
  if (known) return known
  const entry = Object.entries(episodeFiles).find(([path, raw]) => parseEpisode(path, raw).id === episodeId)
  if (!entry) throw new ContentError(`Unknown episode "${episodeId}"`)
  const [path, raw] = entry
  const folder = path.replace(/episode\.json$/, 'scenes/')
  const scenes = Object.entries(sceneFiles)
    .filter(([p]) => p.startsWith(folder))
    .map(([p, s]) => parseScene(p, s))
  const scriptPath = path.replace(/episode\.json$/, 'script.story')
  if (scriptFiles[scriptPath]) {
    scenes.push(...compileScript(scriptPath, scriptFiles[scriptPath], parseEpisode(path, raw).completionEvent.split('_')[0]).map((s) => parseScene(`${scriptPath} ${String(s.id)}`, s)))
  }
  const story = buildStory(parseEpisode(path, raw), scenes, loadWorld())
  stories.set(episodeId, story)
  return story
}

/** Curls the quotes in every text of a content file. Ids and moves have none. */
function curl<T>(v: unknown): T {
  if (typeof v === 'string') return smartQuotes(v) as T
  if (Array.isArray(v)) return v.map((x) => curl(x)) as T
  if (typeof v === 'object' && v !== null) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, curl(x)])) as T
  return v as T
}
const once = <T,>(make: () => T) => {
  let value: T | undefined
  return () => (value ??= make())
}

export const loadPeople = once(() => curl<People>(peopleFile))
export const loadTown = once(() => curl<Place[]>(townFile))
export const loadEvents = once(() => curl<ClubEvent[]>(eventList))
export const loadPuzzles = once(() => curl<PuzzleSet[]>(puzzleFile))
export const loadEncounters = once(() => encounterList as (Encounter & { place: string })[])

export interface Recap {
  recap: string
  /** A line for Sam's career page. */
  milestone?: string
}
/** What happened, by episode id. */
export const loadRecaps = once(() => {
  const out = new Map<string, Recap>()
  for (const [path, list] of Object.entries(recapFiles)) {
    const season = path.split('/').at(-2)!
    curl<Recap[]>(list).forEach((r, i) => out.set(`${season}-episode-${String(i + 1).padStart(2, '0')}`, r))
  }
  return out
})

/** Each side scene is a story of its own, with one scene. Finishing it sets the flag `enc.<id>`. */
export const loadEncounterStories = once(() => {
  const world = loadWorld()
  return new Map(
    compileScript('/content/encounters.story', encounterScript, 'enc').map((raw): [string, Story] => {
      const scene = parseScene(`/content/encounters.story ${String(raw.id)}`, { ...raw, next: undefined })
      const manifest = {
        schema: 1 as const, id: `enc.${scene.id}`, season: '', number: 0, title: '', status: 'released' as const, requires: [],
        entryPoint: scene.id, completionEvent: `enc.${scene.id}`, characters: Object.keys(world.characters), locations: [scene.location], contentVersion: 1,
      }
      return [scene.id, { ...buildStory(manifest, [scene], world), side: true }]
    }),
  )
})

/** Everything Sam has been told about chess in the episodes he has finished, in order. */
export function lessonsFrom(completed: readonly string[]): string[] {
  const out = new Set<string>()
  for (const id of completed) {
    if (!loadCatalog().episodesById.has(id)) continue
    for (const scene of loadStory(id).scenes.values()) {
      for (const b of scene.beats) {
        if (b.type === 'board') b.steps.forEach((s) => s.note && out.add(s.note))
        if (b.type === 'match') b.notes?.forEach((n) => out.add(n))
      }
    }
  }
  return [...out]
}
