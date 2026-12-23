import { describe, expect, it } from 'vitest'
import { buildCatalog, ContentError, episodeAvailability, parseEpisode, parseSeason } from './catalog'
import type { EpisodeManifest, SeasonManifest } from './types'

const season = (id: string, number: number): SeasonManifest => ({ schema: 1, id, number, title: id, status: 'released' })
const ep = (id: string, over: Partial<EpisodeManifest> = {}): EpisodeManifest => ({
  schema: 1,
  id,
  season: 's1',
  number: 1,
  title: id,
  status: 'released',
  requires: [],
  entryPoint: 'scene_001',
  completionEvent: `${id}_done`,
  characters: [],
  locations: [],
  contentVersion: 1,
  ...over,
})

describe('content catalog', () => {
  it('sorts seasons and episodes by number', () => {
    const c = buildCatalog([season('s2', 2), season('s1', 1)], [ep('b', { number: 2 }), ep('a', { number: 1 })])
    expect(c.seasons.map((s) => s.manifest.id)).toEqual(['s1', 's2'])
    expect(c.seasons[0].episodes.map((e) => e.id)).toEqual(['a', 'b'])
  })

  it('rejects dangling references and duplicates', () => {
    expect(() => buildCatalog([season('s1', 1)], [ep('a', { season: 'nope' })])).toThrow(ContentError)
    expect(() => buildCatalog([season('s1', 1)], [ep('a', { requires: ['ghost'] })])).toThrow(/unknown episode/)
    expect(() => buildCatalog([season('s1', 1)], [ep('a'), ep('a')])).toThrow(/Duplicate/)
  })

  it('computes availability from dependencies and release status', () => {
    const c = buildCatalog(
      [season('s1', 1)],
      [ep('e1'), ep('e2', { number: 2, requires: ['e1'] }), ep('e3', { number: 3, status: 'in-development' })],
    )
    const none = new Set<string>()
    expect(episodeAvailability(c, 'e1', none)).toBe('available')
    expect(episodeAvailability(c, 'e2', none)).toBe('locked')
    expect(episodeAvailability(c, 'e2', new Set(['e1']))).toBe('available')
    expect(episodeAvailability(c, 'e1', new Set(['e1']))).toBe('completed')
    expect(episodeAvailability(c, 'e3', none)).toBe('unreleased')
    expect(episodeAvailability(c, 'e3', none, { includeInDevelopment: true })).toBe('available')
    expect(episodeAvailability(c, 'missing', none)).toBe('unreleased')
  })

  it('validates manifests with readable errors', () => {
    expect(() => parseSeason('x.json', { schema: 1, id: 's', number: 1, title: 'T', status: 'live' })).toThrow(
      /x.json: "status"/,
    )
    expect(() => parseEpisode('y.json', { ...ep('a'), requires: 'e0' })).toThrow(/y.json: "requires"/)
    expect(parseEpisode('z.json', ep('a')).id).toBe('a')
  })
})
