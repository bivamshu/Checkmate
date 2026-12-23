import { useState } from 'react'
import type { ChessMatch } from '../../core/chess/ChessMatch'
import type { Color, MoveInput, Piece, PromotionPiece, Square } from '../../core/chess/types'
import './Board.css'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
const GLYPH: Record<Piece['type'], string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
const NAME: Record<Piece['type'], string> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }
const PROMOTIONS: PromotionPiece[] = ['q', 'r', 'b', 'n']

interface BoardProps {
  match: ChessMatch
  orientation: Color
  /** Which side(s) the human may move. */
  interactive: Color | 'both' | 'none'
  onMove: (move: MoveInput) => void
}

export function Board({ match, orientation, interactive, onMove }: BoardProps) {
  const [selected, setSelected] = useState<Square | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null)

  const canMove = interactive === 'both' || interactive === match.turn
  const targets = selected && canMove ? match.legalTargets(selected) : []
  const last = match.lastMove
  const checkedKing = match.inCheck ? match.kingSquare(match.turn) : null

  const ranks = orientation === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8]
  const files = orientation === 'w' ? FILES : [...FILES].reverse()

  function handleClick(sq: Square) {
    if (!canMove || pendingPromotion) return
    const piece = match.pieceAt(sq)
    if (selected && targets.includes(sq)) {
      if (match.isPromotion(selected, sq)) setPendingPromotion({ from: selected, to: sq })
      else onMove({ from: selected, to: sq })
      setSelected(null)
      return
    }
    setSelected(piece && piece.color === match.turn && sq !== selected ? sq : null)
  }

  return (
    <div className="board-wrap">
      <div className="board" role="grid" aria-label="Chess board">
        {ranks.map((rank, r) =>
          files.map((file, f) => {
            const sq = `${file}${rank}` as Square
            const piece = match.pieceAt(sq)
            const dark = (FILES.indexOf(file) + rank) % 2 === 1
            const classes = [
              'sq',
              dark ? 'dark' : 'light',
              sq === selected && 'selected',
              last && (sq === last.from || sq === last.to) && 'last',
              sq === checkedKing && 'check',
              targets.includes(sq) && (piece ? 'target capture' : 'target'),
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={sq}
                className={classes}
                onClick={() => handleClick(sq)}
                aria-label={piece ? `${sq}, ${piece.color === 'w' ? 'white' : 'black'} ${NAME[piece.type]}` : sq}
                aria-pressed={sq === selected}
              >
                {piece && <span className={`piece ${piece.color === 'w' ? 'white' : 'black'}`}>{GLYPH[piece.type]}</span>}
                {f === 0 && <span className="coord rank">{rank}</span>}
                {r === 7 && <span className="coord file">{file}</span>}
              </button>
            )
          }),
        )}
      </div>
      {pendingPromotion && (
        <div className="promotion" role="dialog" aria-label="Choose promotion piece">
          {PROMOTIONS.map((p) => (
            <button
              key={p}
              aria-label={`Promote to ${NAME[p]}`}
              onClick={() => {
                onMove({ ...pendingPromotion, promotion: p })
                setPendingPromotion(null)
              }}
            >
              <span className={`piece ${match.turn === 'w' ? 'white' : 'black'}`}>{GLYPH[p]}</span>
            </button>
          ))}
          <button className="cancel" onClick={() => setPendingPromotion(null)}>
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
