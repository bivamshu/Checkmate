// Vite-specific: discovers content files at build time. Pure logic lives in catalog.ts.
import { buildCatalog, parseEpisode, parseSeason } from './catalog'
import type { ContentCatalog } from './types'

const seasonFiles = import.meta.glob('/content/seasons/*/manifest.json', { eager: true, import: 'default' })
const episodeFiles = import.meta.glob('/content/seasons/*/episodes/*/episode.json', { eager: true, import: 'default' })

let cached: ContentCatalog | null = null

export function loadCatalog(): ContentCatalog {
  cached ??= buildCatalog(
    Object.entries(seasonFiles).map(([path, raw]) => parseSeason(path, raw)),
    Object.entries(episodeFiles).map(([path, raw]) => parseEpisode(path, raw)),
  )
  return cached
}
