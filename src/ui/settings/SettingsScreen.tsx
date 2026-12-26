import { useRef, useState } from 'react'
import { migrate } from '../../core/save/migrate'
import type { SaveStore } from '../../core/save/SaveStore'
import { readSave } from '../../core/save/updateSave'
import { BOARD_UNLOCK, type BoardTheme, type Difficulty, type Settings } from '../../core/settings/settings'
import { periodOf } from '../../core/town/town'
import { useSettings } from './useSettings'

const DIFFICULTY: [Difficulty, string, string][] = [
  ['story', 'Story', 'Easier opponents, three moves to take back in games without a clock, and plenty of hints.'],
  ['normal', 'Normal', 'The game as it was written, with three hints a game.'],
  ['challenge', 'Challenge', 'Stronger opponents, and no help.'],
]
const BOARDS: [BoardTheme, string][] = [
  ['walnut', 'Gared’s kitchen'],
  ['club', 'The club'],
  ['buttons', 'Grey felt'],
]
const SWITCHES: [keyof Settings, string][] = [
  ['sounds', 'Pieces and clocks'],
  ['ambience', 'The sound of the place'],
  ['music', 'A few slow notes'],
]

export function SettingsScreen({ store }: { store: SaveStore }) {
  const { settings, change } = useSettings()
  const [message, setMessage] = useState<string | null>(null)
  const [erasing, setErasing] = useState(false)
  const [period, setPeriod] = useState(() => periodOf(readSave(store)))
  const file = useRef<HTMLInputElement>(null)

  function exportSave() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(readSave(store), null, 1)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `checkmate-save-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage('Saved to a file.')
  }

  async function importSave(f: File) {
    try {
      const save = migrate(JSON.parse(await f.text()))
      if (!Array.isArray(save.story?.completedEpisodes) || !Array.isArray(save.career?.games)) throw new Error('Not a Checkmate save')
      store.save(save)
      setPeriod(periodOf(save))
      setMessage('That’s loaded.')
    } catch (err) {
      console.error(err)
      setMessage('That file isn’t a Checkmate save, so nothing was changed.')
    }
  }

  const radio = <K extends keyof Settings>(key: K, value: Settings[K], label: string, note?: string, disabled?: boolean) => (
    <label key={String(value)} className={disabled ? 'off' : ''}>
      <input type="radio" name={key} checked={settings[key] === value} disabled={disabled} onChange={() => change({ [key]: value })} />
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
    </label>
  )
  const check = (key: keyof Settings, label: string) => (
    <label key={key}>
      <input type="checkbox" checked={settings[key] === true} onChange={(e) => change({ [key]: e.target.checked })} />
      <span>{label}</span>
    </label>
  )

  return (
    <div className="screen settings">
      <h2>Settings</h2>
      <fieldset>
        <legend>Difficulty</legend>
        {DIFFICULTY.map(([v, label, note]) => radio('difficulty', v, label, note))}
      </fieldset>
      <fieldset>
        <legend>Board</legend>
        {BOARDS.map(([v, label]) => radio('board', v, label, period < BOARD_UNLOCK[v] ? `After episode ${BOARD_UNLOCK[v]}` : undefined, period < BOARD_UNLOCK[v]))}
      </fieldset>
      <fieldset>
        <legend>Pieces</legend>
        {radio('pieces', 'classic', 'Classic')}
        {radio('pieces', 'flat', 'Flat')}
      </fieldset>
      <fieldset>
        <legend>Sound</legend>
        {SWITCHES.map(([k, label]) => check(k, label))}
      </fieldset>
      <fieldset>
        <legend>Reading and seeing</legend>
        {radio('textSize', 'normal', 'Normal text')}
        {radio('textSize', 'large', 'Large text')}
        {radio('textSize', 'larger', 'Larger text')}
        {check('strongMarks', 'Outline the marked squares, as well as colouring them')}
        {check('reduceMotion', 'Keep things still')}
      </fieldset>
      <fieldset>
        <legend>Your save</legend>
        <p className="dim">Progress is kept in this browser. Save it to a file to move it, or to be safe.</p>
        <div className="choices">
          <button onClick={exportSave}>Save to a file</button>
          <button onClick={() => file.current?.click()}>Load from a file</button>
          <button onClick={() => setErasing(true)}>Start again</button>
        </div>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void importSave(f)
          }}
        />
        {erasing && (
          <div role="alertdialog" aria-label="Start again" className="panel">
            <p>This erases the story, the games and the red book. It can’t be undone.</p>
            <div className="choices">
              <button
                onClick={() => {
                  store.clear()
                  setErasing(false)
                  setPeriod(0)
                  change({ board: 'walnut' })
                  setMessage('Erased. It’s the first evening again.')
                }}
              >
                Erase everything
              </button>
              <button className="primary" autoFocus onClick={() => setErasing(false)}>
                Keep it
              </button>
            </div>
          </div>
        )}
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
      </fieldset>
    </div>
  )
}
