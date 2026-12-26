import { STOCKFISH_LEVELS, type StockfishLevel } from '../engine/StockfishOpponent'
import type { KeyValueStorage } from '../save/SaveStore'

export type Difficulty = 'story' | 'normal' | 'challenge'
export type BoardTheme = 'walnut' | 'club' | 'buttons'

/** How this device shows the game. Kept apart from the save: it is not progress. */
export interface Settings {
  difficulty: Difficulty
  textSize: 'normal' | 'large' | 'larger'
  board: BoardTheme
  pieces: 'classic' | 'flat'
  /** Outlines on highlighted squares, so nothing depends on colour alone. */
  strongMarks: boolean
  reduceMotion: boolean
  sounds: boolean
  ambience: boolean
  music: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  difficulty: 'normal',
  textSize: 'normal',
  board: 'walnut',
  pieces: 'classic',
  strongMarks: false,
  reduceMotion: false,
  sounds: true,
  ambience: false,
  music: false,
}

const ALLOWED: Partial<Record<keyof Settings, readonly string[]>> = {
  difficulty: ['story', 'normal', 'challenge'],
  textSize: ['normal', 'large', 'larger'],
  board: ['walnut', 'club', 'buttons'],
  pieces: ['classic', 'flat'],
}
const KEY = 'checkmate.settings'

/** Reads the settings, ignoring anything unknown or damaged. */
export function loadSettings(storage: KeyValueStorage): Settings {
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS }
  try {
    const raw = JSON.parse(storage.getItem(KEY) ?? '{}') as Record<string, unknown>
    for (const [k, fallback] of Object.entries(DEFAULT_SETTINGS)) {
      const v = raw[k]
      const allowed = ALLOWED[k as keyof Settings]
      if (typeof v === typeof fallback && (!allowed || allowed.includes(v as string))) out[k] = v
    }
  } catch {
    // Damaged or blocked storage: play with the defaults.
  }
  return out as unknown as Settings
}

export function saveSettings(storage: KeyValueStorage, settings: Settings): void {
  try {
    storage.setItem(KEY, JSON.stringify(settings))
  } catch {
    // The settings still apply until the page closes.
  }
}

/** Episodes that have to be finished before a board can be used. */
export const BOARD_UNLOCK: Record<BoardTheme, number> = { walnut: 0, club: 5, buttons: 16 }

/** The strength an opponent plays at: one level down in Story, one up in Challenge. */
export function levelFor(id: string, difficulty: Difficulty): StockfishLevel {
  const at = STOCKFISH_LEVELS.findIndex((l) => l.id === id)
  const shift = { story: -1, normal: 0, challenge: 1 }[difficulty]
  return STOCKFISH_LEVELS[Math.max(0, Math.min(STOCKFISH_LEVELS.length - 1, at + shift))]
}

/** Moves that may be taken back, and hints, in one game that counts. */
export const HELP: Record<Difficulty, { takebacks: number; hints: number }> = {
  story: { takebacks: 3, hints: 10 },
  normal: { takebacks: 0, hints: 3 },
  challenge: { takebacks: 0, hints: 0 },
}
