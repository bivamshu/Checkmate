import type { ChessMatch } from '../../core/chess/ChessMatch'
import { lostPieces, materialLead } from '../../core/chess/material'
import { opposite, type Color } from '../../core/chess/types'
import { PieceIcon, type PieceSet } from './PieceIcon'

const NAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }

interface PlayerBarProps {
  match: ChessMatch
  color: Color
  name: string
  rating?: number
  clockMs?: number
  pieces: PieceSet
}

function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** A player's name and the pieces they have taken. */
export function PlayerBar({ match, color, name, rating, clockMs, pieces }: PlayerBarProps) {
  const taken = lostPieces(match, opposite(color))
  const lead = materialLead(match, color)
  return (
    <div className="player-bar">
      <span className="player-name">
        {name}
        {rating !== undefined && <span className="rating"> ({rating})</span>}
      </span>
      <span
        className="taken"
        role="img"
        aria-label={`${name} has taken: ${taken.length > 0 ? taken.map((t) => NAME[t]).join(', ') : 'nothing'}`}
      >
        {taken.map((type, i) => (
          <PieceIcon key={i} piece={{ type, color: opposite(color) }} set={pieces} />
        ))}
        {lead > 0 && <span className="lead">+{lead}</span>}
      </span>
      {clockMs !== undefined && <span className={`clock ${match.turn === color ? 'running' : ''}`}>{formatClock(clockMs)}</span>}
    </div>
  )
}
