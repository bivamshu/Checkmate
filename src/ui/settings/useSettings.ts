import { createContext, useContext } from 'react'
import { DEFAULT_SETTINGS, type Settings } from '../../core/settings/settings'

export const SettingsContext = createContext<{ settings: Settings; change: (part: Partial<Settings>) => void }>({
  settings: DEFAULT_SETTINGS,
  change: () => {},
})
export const useSettings = () => useContext(SettingsContext)
