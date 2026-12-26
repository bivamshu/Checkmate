import { describe, expect, it } from 'vitest'
import { loadCatalog, loadStory } from '../content/loadContent'
import { newSave, type FlagValue } from '../save/schema'
import { buildStory, parseScene } from './parse'
import { advance, applyToSave, begin, choose, currentBeat, finishMatch, onlineRating, ratingAfter, type StoryState } from './runtime'
import type { EpisodeManifest } from '../content/types'
import type { MatchResult, Story } from './types'

const ep: EpisodeManifest = {
  schema: 1, id: 'e1', season: 's1', number: 1, title: 'T', status: 'released', requires: [],
  entryPoint: 'a', completionEvent: 'e1_done', characters: ['sam', 'gared'], locations: ['room'], contentVersion: 1,
}
const world = { characters: { sam: 'Sam', gared: 'Gared' }, locations: { room: 'Room' }, onlineSite: 'site' }
const scene = (id: string, beats: unknown[], next?: string) => parseScene(id, { schema: 1, id, location: 'room', beats, next })
const story = buildStory(ep, [
  scene('a', [
    { type: 'text', text: 'hi' },
    { type: 'choice', options: [{ text: 'A', set: { pick: 'a' }, affinity: { gared: 60 } }, { text: 'B', set: { pick: 'b' } }] },
    { type: 'text', text: 'after A', if: { pick: 'a' } },
    { type: 'text', text: 'after B', if: { pick: 'b' } },
  ], 'b'),
  scene('b', [
    { type: 'match', opponent: 'gared', level: 'hard', playerColor: 'w', flag: 'game' },
    { type: 'text', text: 'you won', if: { game: 'win' } },
  ]),
], world)
const text = (s: Story, st: StoryState) => {
  const b = currentBeat(s, st)
  return b?.type === 'text' ? b.text : b?.type
}

describe('story runtime', () => {
  it('follows choices, skips beats whose conditions fail, and crosses scenes', () => {
    let s = advance(story, begin(story, newSave()))
    expect(advance(story, s)).toBe(s) // a choice cannot be skipped
    s = choose(story, s, 1)
    expect(text(story, s)).toBe('after B')
    s = advance(story, s)
    expect(text(story, s)).toBe('match')
    expect(text(story, finishMatch(story, s, 'win'))).toBe('you won')
    expect(finishMatch(story, s, 'loss')).toMatchObject({ done: true, flags: { game: 'loss', e1_done: true } })
  })

  it('resumes from the save and marks completion', () => {
    const save = newSave()
    let s = choose(story, advance(story, begin(story, save)), 0)
    applyToSave(story, s, save)
    expect(save.relationships.gared.affinity).toBe(60)
    expect(save.story).toMatchObject({ currentEpisode: 'e1', checkpoint: { sceneId: 'a', beat: 2 } })
    s = begin(story, save)
    expect(text(story, s)).toBe('after A')
    s = finishMatch(story, advance(story, s), 'loss')
    applyToSave(story, s, save)
    applyToSave(story, s, save)
    expect(save.story).toMatchObject({ currentEpisode: null, checkpoint: null, completedEpisodes: ['e1'] })
  })

  it('moves the online rating with results', () => {
    expect(ratingAfter(400, 400, 'win')).toBe(420)
    expect(ratingAfter(400, 400, 'draw')).toBe(400)
    expect(ratingAfter(100, 100, 'loss')).toBe(100)
    const online = buildStory(ep, [scene('a', [
      { type: 'match', opponent: 'gared', level: 'easy', playerColor: 'w', flag: 'g', online: { rating: 400, minutes: 10 } },
      { type: 'text', text: 'x' },
    ])], world)
    expect(onlineRating(finishMatch(online, begin(online, newSave()), 'loss'))).toBe(380)
  })

  it('restarts the episode if the saved scene no longer exists', () => {
    const save = newSave()
    save.story.currentEpisode = 'e1'
    save.story.checkpoint = { sceneId: 'deleted', beat: 7 }
    expect(begin(story, save).position).toEqual({ sceneId: 'a', beat: 0 })
  })

  it('rejects broken content', () => {
    expect(() => scene('x', [{ type: 'dance' }])).toThrow(/unknown beat type/)
    const board = (...steps: unknown[]) => () => scene('x', [{ type: 'board', steps }])
    expect(board({ text: 't', move: 'e4' }, { text: 't', move: 'e5' })).not.toThrow()
    expect(board({ text: 't', move: 'e4' }, { text: 't', move: 'e4' })).toThrow(/step 1: "e4" is not legal/)
    expect(board({ text: 't', expect: 'e4' }, { text: 't' })).toThrow(/"hint"/)
    expect(board({ text: 't', expect: 'e4', hint: 'h' })).toThrow(/last step/)
    const match = { type: 'match', opponent: 'gared', level: 'easy', playerColor: 'w', flag: 'g' }
    expect(() => scene('x', [{ ...match, book: ['e4 e5', 'e4 Ke3'] }])).toThrow(/"Ke3" is not legal/)
    expect(() => buildStory(ep, [scene('a', [], 'zzz')], world)).toThrow(/unknown scene/)
    expect(() => buildStory(ep, [scene('a', [{ type: 'text', speaker: 'bob', text: 'x' }])], world)).toThrow(/unlisted character/)
  })
})

describe('shipped episodes', () => {
  const episodes = [...loadCatalog().episodesById.values()]
  const beatsOf = (s: Story) => [...s.scenes.values()].flatMap((sc) => sc.beats)

  /** Every value each flag can be given in a story. */
  function settable(s: Story): Map<string, Set<FlagValue>> {
    const out = new Map<string, Set<FlagValue>>()
    const add = (k: string, v: FlagValue) => out.set(k, (out.get(k) ?? new Set()).add(v))
    for (const b of beatsOf(s)) {
      if (b.type === 'match') for (const r of ['win', 'loss', 'draw']) add(b.flag, r)
      const sets = b.type === 'choice' ? b.options.map((o) => o.set ?? {}) : b.type === 'set' ? [b.set ?? {}] : []
      for (const set of sets) Object.entries(set).forEach(([k, v]) => add(k, v))
    }
    return out
  }

  /** Every combination of the earlier episodes' flags that this one looks at. */
  function carriedFlags(s: Story): Record<string, FlagValue>[] {
    const own = settable(s)
    const number = (id: string) => loadCatalog().episodesById.get(id)!.number
    const earlier = episodes.filter((e) => e.number < number(s.episodeId)).map((e) => settable(loadStory(e.id)))
    const checked = new Set(beatsOf(s).flatMap((b) => Object.keys(b.if ?? {})).filter((k) => !own.has(k)))
    return [...checked].reduce<Record<string, FlagValue>[]>((all, k) => {
      const values = new Set(earlier.flatMap((m) => [...(m.get(k) ?? [])]))
      expect(values.size, `${s.episodeId} checks "${k}", which nothing sets`).toBeGreaterThan(0)
      return all.flatMap((flags) => [...values].map((v) => ({ ...flags, [k]: v })))
    }, [{}])
  }

  it.each(episodes.map((e) => [e.id]))('%s can be finished with every choice and result', (id) => {
    const s = loadStory(id)
    const seen = new Set<string>()
    const results: MatchResult[] = ['win', 'loss', 'draw']
    // Explore every distinct situation. Only flags that a later beat checks can make a difference,
    // so states that differ in anything else are the same one.
    const checkedFrom = (sceneId: string, beat: number) => {
      const flags = new Set<string>()
      let from = beat
      for (let sc = s.scenes.get(sceneId); sc; sc = sc.next ? s.scenes.get(sc.next) : undefined) {
        sc.beats.slice(from).forEach((b) => Object.keys(b.if ?? {}).forEach((f) => flags.add(f)))
        from = 0
      }
      return [...flags]
    }
    const visited = new Set<string>()
    const todo = carriedFlags(s).map((flags) => {
      const save = newSave()
      Object.assign(save.story.flags, flags)
      return begin(s, save)
    })
    let endings = 0
    while (todo.length > 0) {
      const st = todo.pop()!
      const key = JSON.stringify([st.position, checkedFrom(st.position.sceneId, st.position.beat).map((f) => st.flags[f])])
      if (visited.has(key)) continue
      visited.add(key)
      const b = currentBeat(s, st)
      if (!b) {
        endings++
        continue
      }
      seen.add(`${st.position.sceneId}:${st.position.beat}`)
      if (b.type === 'choice') b.options.forEach((_, i) => todo.push(choose(s, st, i)))
      else if (b.type === 'match') results.forEach((r) => todo.push(finishMatch(s, st, r)))
      else todo.push(advance(s, st))
    }
    expect(endings).toBeGreaterThan(0)
    // Every written beat is reachable: catches typos in flag names and orphaned scenes.
    const all = [...s.scenes.values()].flatMap((sc) => sc.beats.flatMap((b, i) => (b.type === 'set' ? [] : `${sc.id}:${i}`)))
    expect(all.filter((k) => !seen.has(k))).toEqual([])
  })
})
