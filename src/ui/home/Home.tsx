import { episodeAvailability, type EpisodeAvailability } from '../../core/content/catalog'
import type { ContentCatalog, EpisodeManifest } from '../../core/content/types'
import type { SaveData } from '../../core/save/schema'
import './Home.css'

interface HomeProps {
  catalog: ContentCatalog
  save: SaveData
  onEpisode: (episode: EpisodeManifest) => void
  onFreePlay: () => void
}

const LABEL: Record<EpisodeAvailability, string> = {
  available: 'Play',
  completed: 'Play again',
  locked: 'Locked',
  unreleased: 'Coming soon',
}

export function Home({ catalog, save, onEpisode, onFreePlay }: HomeProps) {
  const completed = new Set(save.story.completedEpisodes)
  return (
    <div className="home">
      {catalog.seasons.map(({ manifest, episodes }) => (
        <section key={manifest.id}>
          <h2>
            Season {manifest.number}: {manifest.title}
          </h2>
          <ul>
            {episodes.map((ep) => {
              const state = episodeAvailability(catalog, ep.id, completed, { includeInDevelopment: import.meta.env.DEV })
              const inProgress = state === 'available' && save.story.currentEpisode === ep.id
              return (
                <li key={ep.id} className="panel">
                  <h3>
                    {ep.number}. {ep.title}
                  </h3>
                  {ep.synopsis && <p>{ep.synopsis}</p>}
                  <button
                    className="primary"
                    disabled={state === 'locked' || state === 'unreleased'}
                    onClick={() => onEpisode(ep)}
                  >
                    {inProgress ? 'Continue' : LABEL[state]}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <section>
        <h2>Free play</h2>
        <div className="panel">
          <p>A casual game against Stockfish, from beginner to master.</p>
          <button onClick={onFreePlay}>Play a game</button>
        </div>
      </section>
    </div>
  )
}
