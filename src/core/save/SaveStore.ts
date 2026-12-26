import { KeptGames } from './KeptGames'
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
 * Entries this build cannot read (corrupt, or from a newer version) are never overwritten:
 * save() first copies them to a separate `.unreadable.` key.
 */
export class SaveStore {
  private readonly storage: KeyValueStorage
  private readonly slot: string
  /** Games that aren't finished. */
  readonly games: KeptGames

  constructor(storage: KeyValueStorage, slot = 'main') {
    this.storage = storage
    this.slot = slot
    this.games = new KeptGames(storage, slot)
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
    if (prev !== null) {
      if (this.isReadable(prev)) {
        const bak = this.storage.getItem(this.backupKey)
        if (bak !== null && !this.isReadable(bak)) this.preserve(this.backupKey, bak, now)
        this.storage.setItem(this.backupKey, prev)
      } else {
        // Keep the existing backup: it may be the last good save.
        this.preserve(this.key, prev, now)
      }
    }
    this.storage.setItem(this.key, JSON.stringify(stamped))
    return stamped
  }

  private isReadable(raw: string): boolean {
    try {
      migrate(JSON.parse(raw))
      return true
    } catch {
      return false
    }
  }

  private preserve(key: string, raw: string, now: Date): void {
    this.storage.setItem(`${key}.unreadable.${now.toISOString()}`, raw)
  }

  clear(): void {
    this.storage.removeItem(this.key)
    this.storage.removeItem(this.backupKey)
    this.games.clear()
  }
}
