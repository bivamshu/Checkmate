import { useMemo, useState } from 'react'
import { loadCatalog, loadStory, loadWorld } from './core/content/loadContent'
import type { EpisodeManifest } from './core/content/types'
import { SaveStore } from './core/save/SaveStore'
import { readSave } from './core/save/updateSave'
import { Home } from './ui/home/Home'
import { FreePlay } from './ui/play/FreePlay'
import { StoryScreen } from './ui/story/StoryScreen'
import './App.css'

type Screen = { name: 'home' } | { name: 'free-play' } | { name: 'episode'; episode: EpisodeManifest }

export default function App() {
  const store = useMemo(() => new SaveStore(window.localStorage), [])
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const goHome = () => setScreen({ name: 'home' })

  return (
    <main className="app">
      <header className="top">
        <h1>Checkmate</h1>
        {screen.name !== 'home' && <button onClick={goHome}>Menu</button>}
      </header>

      {screen.name === 'home' && (
        <Home
          catalog={loadCatalog()}
          save={readSave(store)}
          onEpisode={(episode) => setScreen({ name: 'episode', episode })}
          onFreePlay={() => setScreen({ name: 'free-play' })}
        />
      )}
      {screen.name === 'free-play' && <FreePlay store={store} />}
      {screen.name === 'episode' && (
        <StoryScreen
          episode={screen.episode}
          story={loadStory(screen.episode.id)}
          world={loadWorld()}
          store={store}
          onExit={goHome}
        />
      )}
    </main>
  )
}
