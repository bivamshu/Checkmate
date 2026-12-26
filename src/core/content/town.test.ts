import { describe, expect, it } from 'vitest'
import { PLACES } from '../../ui/art/places'
import { fieldFor, isOn, teamsFor } from '../career/events'
import { SAM } from '../career/tournament'
import { ChessMatch, startingPosition } from '../chess/ChessMatch'
import { STOCKFISH_LEVELS } from '../engine/StockfishOpponent'
import { newSave } from '../save/schema'
import { advance, applyToSave, begin, choose, currentBeat, finishMatch, type StoryState } from '../story/runtime'
import { DAYS, encounterAt, placeNow, placesAt } from '../town/town'
import { current } from './ranges'
import { lineLength, puzzleAt } from '../training/training'
import { lessonsFrom, loadCatalog, loadEncounters, loadEncounterStories, loadEvents, loadPeople, loadPuzzles, loadRecaps, loadTown, loadWorld } from './loadContent'

const people = loadPeople()
const world = loadWorld()
const town = loadTown()
const periods = Array.from({ length: 23 }, (_, i) => i)
const unique = (ids: string[]) => expect(new Set(ids).size).toBe(ids.length)

describe('people', () => {
  it.each(Object.entries(people))('%s has a name, legal openings, known levels and notes in order', (id, p) => {
    expect(world.characters[id]).toBeTruthy()
    for (const line of [...p.openings.w, ...p.openings.b]) expect(() => startingPosition({ moves: line })).not.toThrow()
    for (const [, l] of p.level) expect(STOCKFISH_LEVELS.map((x) => x.id)).toContain(l)
    const after = p.notes.map((n) => n.after)
    expect(after).toEqual([...after].sort((a, b) => a - b))
    expect(after[0]).toBeLessThanOrEqual(p.met)
    // Met in a side scene, or across a board at a tournament.
    if (p.metBy?.startsWith('met.')) expect(loadEvents().some((e) => e.visitors?.includes(id) || e.against?.team.includes(id))).toBe(true)
    else if (p.metBy) expect(loadEncounterStories().has(p.metBy.replace('enc.', ''))).toBe(true)
  })
})

describe('town', () => {
  it('names only known places and people, and has a picture of every place', () => {
    unique(town.map((p) => p.id))
    for (const id of Object.keys(world.locations)) expect(PLACES, id).toHaveProperty(id)
    for (const p of town) {
      expect(world.locations[p.id], p.id).toBeTruthy()
      for (const v of p.people) {
        expect(world.characters[v.id], v.id).toBeTruthy()
        if (v.plays) expect(people[v.id], `${v.id} plays at ${p.id}`).toBeTruthy()
      }
      for (const a of p.activities) {
        expect(a.lines.length).toBeGreaterThan(0)
        for (const id of Object.keys(a.affinity ?? {})) expect(world.characters[id], id).toBeTruthy()
      }
    }
  })

  it('always has somewhere to go, something to see there, and nobody before Sam has met them', () => {
    for (const period of periods.slice(1)) {
      const places = placesAt(town, period)
      expect(places.length).toBeGreaterThan(1)
      for (const day of DAYS) {
        for (const p of places) {
          const now = placeNow(p, period, day)
          expect(now.closed ?? now.look, `${p.id} in ${period}`).not.toBe('')
          for (const v of now.people) if (v.plays) expect(people[v.id].met, `${v.id} at ${p.id} in ${period}`).toBeLessThanOrEqual(period)
        }
      }
    }
  })

  it('has a time when every side scene can happen', () => {
    const list = loadEncounters()
    expect([...loadEncounterStories().keys()].sort()).toEqual(list.map((e) => e.id).sort())
    for (const e of list) {
      const place = town.find((p) => p.id === e.place)!
      const seen = periods.some((period) => placesAt(town, period).includes(place)
        && DAYS.some((day) => encounterAt([e], place, { flags: {}, affinity: () => 100 }, period, day) === e.id))
      expect(seen, e.id).toBe(true)
      expect(encounterAt([e], place, { flags: { [`enc.${e.id}`]: true }, affinity: () => 100 }, e.from ?? 0, 'Thu')).toBeNull()
    }
  })

  it.each([...loadEncounterStories()])('side scene %s finishes on every path and leaves the episode alone', (id, story) => {
    const todo: StoryState[] = [begin(story, newSave())]
    let endings = 0
    while (todo.length > 0) {
      const st = todo.pop()!
      const b = currentBeat(story, st)
      if (!b) {
        endings++
        const save = newSave()
        save.story.currentEpisode = 'season-01-episode-07'
        applyToSave(story, st, save)
        expect(save.story).toMatchObject({ currentEpisode: 'season-01-episode-07', completedEpisodes: [], flags: { [`enc.${id}`]: true } })
      } else if (b.type === 'choice') b.options.forEach((_, i) => todo.push(choose(story, st, i)))
      else if (b.type === 'match') for (const r of ['win', 'loss', 'draw'] as const) todo.push(finishMatch(story, st, r))
      else todo.push(advance(story, st))
    }
    expect(endings).toBeGreaterThan(0)
  })
})

describe('events', () => {
  it('have enough different players in every period, all of them people Sam can play', () => {
    for (const e of loadEvents()) {
      expect(town.some((p) => p.id === e.place)).toBe(true)
      if (e.venue) expect(world.locations[e.venue]).toBeTruthy()
      expect(periods.some((n) => isOn(e, n))).toBe(true)
      for (const period of periods.filter((n) => isOn(e, n))) {
        const field = fieldFor(e, people, period, {}, 1000).map((p) => p.id)
        unique(field)
        for (const id of field) expect(world.characters[id], id).toBeTruthy()
        expect(current(e.arrive, period)?.text, `${e.id} in ${period}`).toBeTruthy()
        const teams = teamsFor(e, period)
        if (teams) {
          expect(teams[0]).toHaveLength(teams[1].length)
          expect(teams[0]).toContain(SAM)
          continue
        }
        expect(field.length, `${e.id} in ${period}`).toBeGreaterThanOrEqual(e.rounds + 2)
      }
    }
  })
})

describe('puzzles', () => {
  const all = loadPuzzles().flatMap((s) => s.puzzles)
  it('have ids of their own', () => unique([...all.map((p) => p.id), ...loadPuzzles().map((s) => s.id)]))
  it.each(all.map((p) => [p.id, p] as const))('%s is legal and ends with Sam’s move', (_, p) => {
    expect(lineLength(p) % 2).toBe(1)
    const end = puzzleAt(p, lineLength(p))
    expect(end.history).toHaveLength(lineLength(p) + (p.start?.split(' ').length ?? 0))
    if (p.line.endsWith('#')) expect(end.outcome().status).toBe('checkmate')
    // The side that has just moved is never left in check.
    expect(() => new ChessMatch(puzzleAt(p, 0).fen).legalMoves()).not.toThrow()
  })
})

describe('the red book', () => {
  it('has a recap for every episode, and more lessons as the story goes on', () => {
    const ids = loadCatalog().seasons.flatMap((s) => s.episodes.map((e) => e.id))
    expect([...loadRecaps().keys()].sort()).toEqual([...ids].sort())
    expect(lessonsFrom([])).toEqual([])
    expect(lessonsFrom(ids.slice(0, 3)).length).toBeGreaterThan(lessonsFrom(ids.slice(0, 1)).length)
  })
})
