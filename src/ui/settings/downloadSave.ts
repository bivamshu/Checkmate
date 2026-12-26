import type { SaveStore } from '../../core/save/SaveStore'
import { readSave } from '../../core/save/updateSave'

/** Hands the player their progress as a file. */
export function downloadSave(store: SaveStore): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(readSave(store), null, 1)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `checkmate-save-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}
