// Vite-specific: discovers content files at build time. Pure logic lives in catalog.ts and story/parse.ts.
import worldFile from '../../../content/world.json'
import { buildStory, parseScene, parseWorld } from '../story/parse'
import type { Story, World } from '../story/types'
import { buildCatalog, ContentError, parseEpisode, parseSeason } from './catalog'
import type { ContentCatalog } from './types'

const seasonFiles = import.meta.glob('/content/seasons/*/manifest.json', { eager: true, import: 'default' })
const episodeFiles = import.meta.glob('/content/seasons/*/episodes/*/episode.json', { eager: true, import: 'default' })
const sceneFiles = import.meta.glob('/content/seasons/*/episodes/*/scenes/*.json', { eager: true, import: 'default' })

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

/** An episode's scenes are the files in the scenes/ folder next to its episode.json. */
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
  const story = buildStory(parseEpisode(path, raw), scenes, loadWorld())
  stories.set(episodeId, story)
  return story
}
