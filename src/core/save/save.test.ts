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
})
