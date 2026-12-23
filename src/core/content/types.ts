// Static, authored game content. Player progress never lives here (see core/save).

export type ReleaseStatus = 'released' | 'in-development' | 'planned'

export interface SeasonManifest {
  schema: 1
  id: string
  number: number
  title: string
  theme?: string
  status: ReleaseStatus
}

export interface EpisodeManifest {
  schema: 1
  id: string
  /** Season id this episode belongs to. */
  season: string
  number: number
  title: string
  synopsis?: string
  status: ReleaseStatus
  /** Episode ids that must be completed first. */
  requires: string[]
  /** Scene id the narrative runtime starts from. */
  entryPoint: string
  /** Story event that marks the episode complete. */
  completionEvent: string
  characters: string[]
  locations: string[]
  contentVersion: number
}

export interface SeasonEntry {
  manifest: SeasonManifest
  episodes: EpisodeManifest[]
}

export interface ContentCatalog {
  seasons: SeasonEntry[]
  episodesById: ReadonlyMap<string, EpisodeManifest>
}
