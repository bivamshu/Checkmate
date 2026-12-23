import type { Piece } from '../../core/chess/types'

export type PieceSet = 'classic' | 'flat'

const GLYPH: Record<Piece['type'], string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }

const BASE = <rect x="10.5" y="34" width="24" height="5.5" rx="2" />
const FLAT: Record<Piece['type'], React.ReactNode> = {
  p: (
    <>
      <path d="M19 19h7l3.5 15h-14z" />
      <circle cx="22.5" cy="14.5" r="6.2" />
    </>
  ),
  r: <path d="M12 9h5v4h3.2V9h4.6v4H28V9h5v9l-3.2 3v13H15.2V21L12 18z" />,
  n: <path d="M14 34c0-8 7-10 7.5-15-3 .8-4.5 4-8 3.6-2.6-.4-3.3-3-2-5L17.5 10l.8-4.5 4.2 3.2C31 9.5 33 18 32 34z" />,
  b: (
    <>
      <path d="M22.5 9c5.5 4 7.5 8 7.5 12 0 3.5-2 5.5-3.5 6.5l1.5 6.5H17l1.5-6.5C17 26.5 15 24.5 15 21c0-4 2-8 7.5-12z" />
      <circle cx="22.5" cy="7.5" r="2.6" />
      <path d="M24.5 15l-3 6" fill="none" />
    </>
  ),
  q: (
    <>
      <path d="M8.5 14l6.5 8 2.5-12 5 10.5 5-10.5L30 22l6.5-8-4 20h-20z" />
      <circle cx="8.5" cy="12.5" r="2.3" />
      <circle cx="17.5" cy="8.5" r="2.3" />
      <circle cx="27.5" cy="8.5" r="2.3" />
      <circle cx="36.5" cy="12.5" r="2.3" />
    </>
  ),
  k: (
    <>
      <path d="M20.7 4h3.6v3h3v3.4h-3V15h-3.6v-4.6h-3V7h3z" />
      <path d="M22.5 19c2.5-5.5 12.5-5.5 12.5 1.5 0 5.5-4.5 8-4.5 13.5h-16c0-5.5-4.5-8-4.5-13.5 0-7 10-7 12.5-1.5z" />
    </>
  ),
}

export function PieceIcon({ piece, set }: { piece: Piece; set: PieceSet }) {
  const side = piece.color === 'w' ? 'white' : 'black'
  if (set === 'classic') return <span className={`piece ${side}`}>{GLYPH[piece.type]}</span>
  return (
    <svg className={`piece-flat ${side}`} viewBox="0 0 45 45" aria-hidden="true">
      {FLAT[piece.type]}
      {BASE}
      {piece.type === 'n' && <circle className="eye" cx="19" cy="14" r="1.4" />}
    </svg>
  )
}
