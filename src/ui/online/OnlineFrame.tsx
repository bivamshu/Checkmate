import type { ReactNode } from 'react'
import './OnlineFrame.css'

/** Sam's laptop: the online chess site's look around whatever is being played. */
export function OnlineFrame({ site, mode, children }: { site: string; mode: string; children: ReactNode }) {
  return (
    <div className="online">
      <div className="site-bar">
        <strong>{site}</strong>
        <span>{mode}</span>
      </div>
      {children}
    </div>
  )
}
