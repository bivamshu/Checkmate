import { useEffect, useMemo, useState } from 'react'
import { loadCatalog, loadPeople, loadRecaps, loadStory, loadWorld } from './core/content/loadContent'
import type { EpisodeManifest } from './core/content/types'
import { SaveStore } from './core/save/SaveStore'
import { readSave } from './core/save/updateSave'
import { CrashScreen } from './ui/CrashScreen'
import { Home } from './ui/home/Home'
import { Notebook } from './ui/notebook/Notebook'
import { FreePlay } from './ui/play/FreePlay'
import { SettingsProvider } from './ui/settings/SettingsProvider'
import { SettingsScreen } from './ui/settings/SettingsScreen'
import { listenForTouch } from './ui/sound/audio'
import { StoryScreen } from './ui/story/StoryScreen'
import { Town } from './ui/town/Town'
import { Training } from './ui/training/Training'
import './App.css'
import './ui/art/art.css'
import './ui/screens.css'

const NAV = [
  ['home', 'Story'],
  ['town', 'Town'],
  ['notebook', 'Red book'],
  ['training', 'Practice'],
  ['free-play', 'Free play'],
  ['settings', 'Settings'],
] as const
type Screen = { name: (typeof NAV)[number][0] } | { name: 'episode'; episode: EpisodeManifest }

export default function App() {
  return (
    <SettingsProvider>
      <Game />
    </SettingsProvider>
  )
}

function Game() {
  const store = useMemo(() => new SaveStore(window.localStorage), [])
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  /** Counts presses in the menu, so that pressing the current page starts it afresh. */
  const [visit, setVisit] = useState(0)
  useEffect(listenForTouch, [])

  function open(next: Screen) {
    setScreen(next)
    setVisit((n) => n + 1)
    window.scrollTo(0, 0)
  }

  /** The recap of the episode before this one in its season. */
  function previously(episode: EpisodeManifest) {
    const { episodes } = loadCatalog().seasons.find((s) => s.manifest.id === episode.season)!
    const before = episodes[episodes.indexOf(episode) - 1]
    return before && loadRecaps().get(before.id)?.recap
  }

  return (
    <main className="app">
      <header className="top">
        <h1>Checkmate</h1>
        {screen.name === 'episode' ? (
          <button onClick={() => open({ name: 'home' })}>Menu</button>
        ) : (
          <nav className="tabs" aria-label="Main menu">
            {NAV.map(([name, label]) => (
              <button key={name} aria-current={screen.name === name ? 'page' : undefined} onClick={() => open({ name })}>
                {label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <CrashScreen key={visit} store={store} onMenu={() => open({ name: 'home' })}>
      {screen.name === 'home' && <Home catalog={loadCatalog()} save={readSave(store)} onEpisode={(episode) => open({ name: 'episode', episode })} />}
      {screen.name === 'town' && <Town key={visit} store={store} onTraining={() => open({ name: 'training' })} />}
      {screen.name === 'notebook' && <Notebook key={visit} store={store} />}
      {screen.name === 'training' && <Training key={visit} store={store} />}
      {screen.name === 'free-play' && <FreePlay key={visit} store={store} />}
      {screen.name === 'settings' && <SettingsScreen store={store} />}
      {screen.name === 'episode' && (
        <StoryScreen
          episode={screen.episode}
          story={loadStory(screen.episode.id)}
          world={loadWorld()}
          people={loadPeople()}
          store={store}
          previously={previously(screen.episode)}
          recap={loadRecaps().get(screen.episode.id)}
          onExit={() => open({ name: 'home' })}
        />
      )}
      </CrashScreen>
    </main>
  )
}
