import type { ContentCatalog, EpisodeManifest, ReleaseStatus, SeasonManifest } from './types'

export class ContentError extends Error {}

const STATUSES: ReleaseStatus[] = ['released', 'in-development', 'planned']

type Obj = Record<string, unknown>
export const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

export function req<T>(src: string, o: Obj, key: string, check: (v: unknown) => boolean, kind: string): T {
  if (!check(o[key])) throw new ContentError(`${src}: "${key}" must be ${kind}`)
  return o[key] as T
}
export const str = (v: unknown) => typeof v === 'string' && v.length > 0
const int = (v: unknown) => Number.isInteger(v)
export const strArr = (v: unknown) => Array.isArray(v) && v.every(str)
const status = (v: unknown) => STATUSES.includes(v as ReleaseStatus)

export function parseSeason(src: string, raw: unknown): SeasonManifest {
  if (!isObj(raw)) throw new ContentError(`${src}: not an object`)
  if (raw.schema !== 1) throw new ContentError(`${src}: unsupported schema ${String(raw.schema)}`)
  return {
    schema: 1,
    id: req(src, raw, 'id', str, 'a non-empty string'),
    number: req(src, raw, 'number', int, 'an integer'),
    title: req(src, raw, 'title', str, 'a non-empty string'),
    theme: typeof raw.theme === 'string' ? raw.theme : undefined,
    status: req(src, raw, 'status', status, `one of ${STATUSES.join(', ')}`),
  }
}

export function parseEpisode(src: string, raw: unknown): EpisodeManifest {
  if (!isObj(raw)) throw new ContentError(`${src}: not an object`)
  if (raw.schema !== 1) throw new ContentError(`${src}: unsupported schema ${String(raw.schema)}`)
  return {
    schema: 1,
    id: req(src, raw, 'id', str, 'a non-empty string'),
    season: req(src, raw, 'season', str, 'a season id'),
    number: req(src, raw, 'number', int, 'an integer'),
    title: req(src, raw, 'title', str, 'a non-empty string'),
    synopsis: typeof raw.synopsis === 'string' ? raw.synopsis : undefined,
    status: req(src, raw, 'status', status, `one of ${STATUSES.join(', ')}`),
    requires: req(src, raw, 'requires', strArr, 'an array of episode ids'),
    entryPoint: req(src, raw, 'entryPoint', str, 'a scene id'),
    completionEvent: req(src, raw, 'completionEvent', str, 'an event id'),
    characters: req(src, raw, 'characters', strArr, 'an array of character ids'),
    locations: req(src, raw, 'locations', strArr, 'an array of location ids'),
    contentVersion: req(src, raw, 'contentVersion', int, 'an integer'),
  }
}

/** Builds a validated, sorted catalog. Throws ContentError on duplicates or dangling references. */
export function buildCatalog(seasons: SeasonManifest[], episodes: EpisodeManifest[]): ContentCatalog {
  const seasonIds = new Set<string>()
  for (const s of seasons) {
    if (seasonIds.has(s.id)) throw new ContentError(`Duplicate season id "${s.id}"`)
    seasonIds.add(s.id)
  }
  const episodesById = new Map<string, EpisodeManifest>()
  for (const e of episodes) {
    if (episodesById.has(e.id)) throw new ContentError(`Duplicate episode id "${e.id}"`)
    if (!seasonIds.has(e.season)) throw new ContentError(`Episode "${e.id}" references unknown season "${e.season}"`)
    episodesById.set(e.id, e)
  }
  for (const e of episodes) {
    for (const r of e.requires) {
      if (!episodesById.has(r)) throw new ContentError(`Episode "${e.id}" requires unknown episode "${r}"`)
    }
  }
  return {
    seasons: [...seasons]
      .sort((a, b) => a.number - b.number)
      .map((manifest) => ({
        manifest,
        episodes: episodes.filter((e) => e.season === manifest.id).sort((a, b) => a.number - b.number),
      })),
    episodesById,
  }
}

export interface AvailabilityOptions {
  /** Dev builds may play content that is still in development. */
  includeInDevelopment?: boolean
}

export type EpisodeAvailability = 'completed' | 'available' | 'locked' | 'unreleased'

export function episodeAvailability(
  catalog: ContentCatalog,
  episodeId: string,
  completed: ReadonlySet<string>,
  opts: AvailabilityOptions = {},
): EpisodeAvailability {
  const ep = catalog.episodesById.get(episodeId)
  if (!ep) return 'unreleased'
  if (completed.has(ep.id)) return 'completed'
  const playable = ep.status === 'released' || (opts.includeInDevelopment && ep.status === 'in-development')
  if (!playable) return 'unreleased'
  return ep.requires.every((r) => completed.has(r)) ? 'available' : 'locked'
}
