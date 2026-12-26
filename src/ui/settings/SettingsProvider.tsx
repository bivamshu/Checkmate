import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadSettings, saveSettings, type Settings } from '../../core/settings/settings'
import { setSound } from '../sound/audio'
import { SettingsContext } from './useSettings'

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => loadSettings(window.localStorage))
  const value = useMemo(
    () => ({
      settings,
      change: (part: Partial<Settings>) => {
        const next = { ...settings, ...part }
        saveSettings(window.localStorage, next)
        setSettings(next)
      },
    }),
    [settings],
  )

  useEffect(() => {
    const root = document.documentElement
    root.dataset.board = settings.board
    root.dataset.text = settings.textSize
    root.dataset.marks = settings.strongMarks ? 'strong' : 'normal'
    root.dataset.motion = settings.reduceMotion ? 'reduced' : 'normal'
    setSound({ effects: settings.sounds, ambience: settings.ambience, music: settings.music })
  }, [settings])

  return <SettingsContext value={value}>{children}</SettingsContext>
}
