import { newSave, type SaveData } from './schema'
import type { SaveStore } from './SaveStore'

/**
 * Loads the latest save, changes it and writes it back.
 * Returns a message if the player should know about a problem.
 */
export function updateSave(store: SaveStore, change: (save: SaveData) => void): string | null {
  try {
    const loaded = store.load()
    const save = loaded.status === 'ok' ? loaded.data : newSave()
    change(save)
    store.save(save)
    if (loaded.status === 'error') {
      console.warn('Unreadable save kept aside:', loaded.message)
      return 'Your previous save could not be read, so a new one was started. The old one has been kept.'
    }
    if (loaded.status === 'ok' && loaded.recoveredFromBackup) {
      return 'Your latest save could not be read, so your progress was restored from the backup.'
    }
    return null
  } catch (err) {
    console.error(err)
    return 'Your progress could not be saved: browser storage is full or unavailable.'
  }
}

/** The current save, or a fresh one if there is none that can be read. Never writes. */
export function readSave(store: SaveStore): SaveData {
  try {
    const loaded = store.load()
    if (loaded.status === 'ok') return loaded.data
  } catch (err) {
    console.error(err)
  }
  return newSave()
}
