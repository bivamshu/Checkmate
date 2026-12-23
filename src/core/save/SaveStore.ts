import { migrate } from './migrate'
import type { SaveData } from './schema'

/** Minimal key-value storage, so the store can run on localStorage now and a server (Supabase) later. */
export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export type LoadResult =
  | { status: 'empty' }
  | { status: 'ok'; data: SaveData; recoveredFromBackup: boolean }
  | { status: 'error'; message: string }

/**
 * One save slot with a backup of the previous good write.
 * If the main entry is corrupt (e.g. an interrupted write), loading falls back to the backup.
 */
export class SaveStore {
  private readonly storage: KeyValueStorage
  private readonly slot: string

  constructor(storage: KeyValueStorage, slot = 'main') {
    this.storage = storage
    this.slot = slot
  }

  private get key() {
    return `checkmate.save.${this.slot}`
  }
  private get backupKey() {
    return `${this.key}.bak`
  }

  load(): LoadResult {
    const main = this.storage.getItem(this.key)
    if (main === null) return { status: 'empty' }
    try {
      return { status: 'ok', data: migrate(JSON.parse(main)), recoveredFromBackup: false }
    } catch (err) {
      const bak = this.storage.getItem(this.backupKey)
      if (bak !== null) {
        try {
          return { status: 'ok', data: migrate(JSON.parse(bak)), recoveredFromBackup: true }
        } catch {
          /* fall through to report the original error */
        }
      }
      return { status: 'error', message: err instanceof Error ? err.message : String(err) }
    }
  }

  save(data: SaveData, now = new Date()): SaveData {
    const stamped = { ...data, updatedAt: now.toISOString() }
    const prev = this.storage.getItem(this.key)
    if (prev !== null) this.storage.setItem(this.backupKey, prev)
    this.storage.setItem(this.key, JSON.stringify(stamped))
    return stamped
  }

  clear(): void {
    this.storage.removeItem(this.key)
    this.storage.removeItem(this.backupKey)
  }
}
