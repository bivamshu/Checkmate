import { describe, expect, it } from 'vitest'
import { migrate, SaveError } from './migrate'
import { newSave } from './schema'
import { SaveStore, type KeyValueStorage } from './SaveStore'

class MemoryStorage implements KeyValueStorage {
  map = new Map<string, string>()
  getItem = (k: string) => this.map.get(k) ?? null
  setItem = (k: string, v: string) => void this.map.set(k, v)
  removeItem = (k: string) => void this.map.delete(k)
}

describe('migrate', () => {
  it('passes current saves through', () => {
    const s = newSave()
    expect(migrate(structuredClone(s))).toEqual(s)
  })

  it('upgrades a v1 save without losing anything', () => {
    const v1 = {
      version: 1,
      createdAt: 'a',
      updatedAt: 'b',
      story: { completedEpisodes: ['e0'], currentEpisode: null, flags: { x: true } },
      career: { rating: 850, games: [{ id: 'g', playedAt: 'p', white: 'Sam', black: 'B', result: '1-0', pgn: '1. e4' }] },
      relationships: { mike: { affinity: 5, flags: {} } },
      world: { day: 3, unlockedLocations: ['l'] },
    }
    expect(migrate(structuredClone(v1))).toEqual({
      ...v1,
      version: 3,
      story: { ...v1.story, checkpoint: null },
      career: { ...v1.career, tournament: null, results: [] },
      training: { solved: {} },
    })
  })

  it('applies steps in order up to the target', () => {
    const steps = {
      1: (d: Record<string, unknown>) => ({ ...d, version: 2, a: 1 }),
      2: (d: Record<string, unknown>) => ({ ...d, version: 3, b: (d.a as number) + 1 }),
    }
    expect(migrate({ version: 1 }, steps, 3)).toEqual({ version: 3, a: 1, b: 2 })
  })

  it('refuses saves from the future and garbage', () => {
    expect(() => migrate({ version: 99 })).toThrow(/newer version/)
    expect(() => migrate({ version: 'x' })).toThrow(SaveError)
    expect(() => migrate(null)).toThrow(SaveError)
    expect(() => migrate({ version: 1 }, {}, 2)).toThrow(/No migration/)
  })
})

describe('SaveStore', () => {
  it('round-trips a save', () => {
    const store = new SaveStore(new MemoryStorage())
    expect(store.load()).toEqual({ status: 'empty' })
    const s = newSave()
    s.story.flags.chose_to_stay = true
    store.save(s)
    const r = store.load()
    expect(r.status === 'ok' && r.data.story.flags.chose_to_stay).toBe(true)
  })

  it('recovers from a corrupt main entry using the backup', () => {
    const mem = new MemoryStorage()
    const store = new SaveStore(mem)
    const s = newSave()
    s.career.rating = 900
    store.save(s)
    store.save({ ...s, career: { ...s.career, rating: 950 } })
    mem.setItem('checkmate.save.main', '{"version":1, broken')
    const r = store.load()
    expect(r.status).toBe('ok')
    if (r.status === 'ok') {
      expect(r.recoveredFromBackup).toBe(true)
      expect(r.data.career.rating).toBe(900)
    }
  })

  const KEY = 'checkmate.save.main'
  const kept = (mem: MemoryStorage) => [...mem.map].filter(([k]) => k.includes('.unreadable.')).map(([, v]) => v)

  it('keeps an unreadable main and backup through repeated saves', () => {
    const mem = new MemoryStorage()
    const store = new SaveStore(mem)
    const newer = JSON.stringify({ version: 99, precious: true })
    mem.setItem(KEY, newer)
    mem.setItem(`${KEY}.bak`, 'broken backup')
    expect(store.load().status).toBe('error')
    store.save(newSave())
    store.save(newSave())
    store.save(newSave())
    expect(kept(mem).sort()).toEqual([newer, 'broken backup'].sort())
    expect(store.load()).toMatchObject({ status: 'ok', recoveredFromBackup: false })
  })

  it('does not replace a good backup with a corrupt main', () => {
    const mem = new MemoryStorage()
    const store = new SaveStore(mem)
    const good = JSON.stringify(newSave())
    mem.setItem(KEY, 'broken')
    mem.setItem(`${KEY}.bak`, good)
    store.save(newSave())
    expect(mem.getItem(`${KEY}.bak`)).toBe(good)
    expect(kept(mem)).toEqual(['broken'])
  })
})
