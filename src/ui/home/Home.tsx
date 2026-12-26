import { episodeAvailability, type EpisodeAvailability } from '../../core/content/catalog'
import { loadStory } from '../../core/content/loadContent'
import type { ContentCatalog, EpisodeManifest } from '../../core/content/types'
import type { SaveData } from '../../core/save/schema'
import { Scenery } from '../art/Scenery'
import './Home.css'

interface HomeProps {
  catalog: ContentCatalog
  save: SaveData
  onEpisode: (episode: EpisodeManifest) => void
}

const LABEL: Record<EpisodeAvailability, string> = {
  available: 'Play',
  completed: 'Play again',
  locked: 'Locked',
  unreleased: 'Coming soon',
}

export function Home({ catalog, save, onEpisode }: HomeProps) {
  const completed = new Set(save.story.completedEpisodes)
  const all = catalog.seasons.flatMap((s) => s.episodes)
  const stateOf = (ep: EpisodeManifest) => episodeAvailability(catalog, ep.id, completed, { includeInDevelopment: import.meta.env.DEV })
  const next = all.find((ep) => stateOf(ep) === 'available')
  return (
    <div className="home">
      {next && (
        <section className="next">
          <Scenery location={loadStory(next.id).scenes.get(next.entryPoint)!.location} />
          <p className="place">Episode {next.number}</p>
          <h2>{next.title}</h2>
          {next.synopsis && <p>{next.synopsis}</p>}
          <button className="primary" autoFocus onClick={() => onEpisode(next)}>
            {completed.size === 0 && !save.story.currentEpisode ? 'Begin' : save.story.currentEpisode === next.id ? 'Continue' : 'Start the next episode'}
          </button>
        </section>
      )}
      {catalog.seasons.map(({ manifest, episodes }) => (
        <section key={manifest.id}>
          <h2>
            Season {manifest.number}: {manifest.title}
          </h2>
          <ul>
            {episodes.map((ep) => {
              const state = stateOf(ep)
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
    </div>
  )
}
