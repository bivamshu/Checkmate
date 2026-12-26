import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { ChessMatch } from '../../core/chess/ChessMatch'
import type { Color, MoveInput, Piece, PromotionPiece, Square } from '../../core/chess/types'
import { PieceIcon, type PieceSet } from './PieceIcon'
import './Board.css'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
const NAME: Record<Piece['type'], string> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }
const PROMOTIONS: PromotionPiece[] = ['q', 'r', 'b', 'n']
/** How far the pointer has to travel before a press becomes a drag. */
const DRAG_PX = 6

interface BoardProps {
  match: ChessMatch
  orientation: Color
  /** Which side(s) the human may move. */
  interactive: Color | 'both' | 'none'
  onMove: (move: MoveInput) => void
  pieces?: PieceSet
}

/** What a screen reader hears after a move. */
function describeMove(match: ChessMatch): string {
  const m = match.lastMove
  if (!m) return ''
  const who = m.color === 'w' ? 'White' : 'Black'
  const over = match.outcome().status === 'checkmate' ? ' Checkmate.' : match.inCheck ? ' Check.' : ''
  if (m.san.startsWith('O-O')) return `${who} castles ${m.san.startsWith('O-O-O') ? 'queenside' : 'kingside'}.${over}`
  const takes = m.captured ? ` takes ${NAME[m.captured]} on` : ' to'
  const becomes = m.promotion ? `, and becomes a ${NAME[m.promotion]}` : ''
  return `${who} ${NAME[m.piece]} from ${m.from}${takes} ${m.to}${becomes}.${over}`
}

export function Board({ match, orientation, interactive, onMove, pieces = 'classic' }: BoardProps) {
  const [selected, setSelected] = useState<Square | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null)
  const [cursor, setCursor] = useState<Square>(orientation === 'w' ? 'e2' : 'e7')
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number } | null>(null)
  const press = useRef<{ from: Square; x: number; y: number; id: number } | null>(null)
  const justDragged = useRef(false)
  const grid = useRef<HTMLDivElement>(null)

  const canMove = interactive === 'both' || interactive === match.turn
  const targets = selected && canMove ? match.legalTargets(selected) : []
  const last = match.lastMove
  const checkedKing = match.inCheck ? match.kingSquare(match.turn) : null

  const ranks = orientation === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8]
  const files = orientation === 'w' ? FILES : [...FILES].reverse()
  const isOwn = (sq: Square) => canMove && match.pieceAt(sq)?.color === match.turn

  function tryMove(from: Square, to: Square): boolean {
    if (!match.legalTargets(from).includes(to)) return false
    if (match.isPromotion(from, to)) setPendingPromotion({ from, to })
    else onMove({ from, to })
    setSelected(null)
    return true
  }

  function handleClick(sq: Square) {
    if (justDragged.current) {
      justDragged.current = false
      return
    }
    setCursor(sq)
    if (!canMove || pendingPromotion) return
    if (selected && tryMove(selected, sq)) return
    setSelected(isOwn(sq) && sq !== selected ? sq : null)
  }

  function handleDown(e: PointerEvent, sq: Square) {
    justDragged.current = false
    if (e.button === 0 && !pendingPromotion && isOwn(sq)) press.current = { from: sq, x: e.clientX, y: e.clientY, id: e.pointerId }
  }

  function handlePointerMove(e: PointerEvent) {
    const p = press.current
    if (!p || p.id !== e.pointerId) return
    if (!drag) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_PX) return
      grid.current?.setPointerCapture(e.pointerId)
      setSelected(p.from)
    }
    const el = grid.current!
    const box = el.getBoundingClientRect()
    setDrag({ from: p.from, x: e.clientX - box.left - el.clientLeft, y: e.clientY - box.top - el.clientTop })
  }

  function handleUp(e: PointerEvent) {
    press.current = null
    if (!drag) return
    setDrag(null)
    justDragged.current = true
    // A click after the drag, if there is one, arrives before this runs.
    setTimeout(() => (justDragged.current = false), 0)
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-sq]')?.dataset.sq as Square | undefined
    if (!under || !grid.current?.contains(document.elementFromPoint(e.clientX, e.clientY))) return setSelected(null)
    if (under !== drag.from && !tryMove(drag.from, under)) setSelected(null)
  }

  function handleKey(e: KeyboardEvent) {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]
    if (e.key === 'Escape') setSelected(null)
    if (!step) return
    e.preventDefault()
    const r = ranks.indexOf(Number(cursor[1])) + step[0]
    const f = files.indexOf(cursor[0] as (typeof FILES)[number]) + step[1]
    if (r < 0 || r > 7 || f < 0 || f > 7) return
    const next = `${files[f]}${ranks[r]}` as Square
    setCursor(next)
    grid.current?.querySelector<HTMLElement>(`[data-sq="${next}"]`)?.focus()
  }

  const dragged = drag && match.pieceAt(drag.from)
  return (
    <div className="board-wrap">
      <div
        ref={grid}
        className="board"
        role="group"
        aria-label="Chess board. Arrow keys move around it."
        onKeyDown={handleKey}
        onPointerMove={handlePointerMove}
        onPointerUp={handleUp}
        onPointerCancel={() => {
          press.current = null
          setDrag(null)
        }}
      >
        {ranks.map((rank, r) =>
          files.map((file, f) => {
            const sq = `${file}${rank}` as Square
            const piece = match.pieceAt(sq)
            const dark = (FILES.indexOf(file) + rank) % 2 === 1
            const classes = [
              'sq',
              dark ? 'dark' : 'light',
              isOwn(sq) && 'own',
              sq === selected && 'selected',
              last && (sq === last.from || sq === last.to) && 'last',
              sq === checkedKing && 'check',
              targets.includes(sq) && (piece ? 'target capture' : 'target'),
              drag?.from === sq && 'lifted',
            ]
              .filter(Boolean)
              .join(' ')
            const label = piece ? `${sq}, ${piece.color === 'w' ? 'white' : 'black'} ${NAME[piece.type]}` : sq
            return (
              <button
                key={sq}
                data-sq={sq}
                className={classes}
                tabIndex={sq === cursor ? 0 : -1}
                onClick={() => handleClick(sq)}
                onPointerDown={(e) => handleDown(e, sq)}
                aria-label={targets.includes(sq) ? `${label}, can move here` : label}
                aria-pressed={sq === selected}
              >
                {piece && <PieceIcon piece={piece} set={pieces} />}
                {f === 0 && <span className="coord rank">{rank}</span>}
                {r === 7 && <span className="coord file">{file}</span>}
              </button>
            )
          }),
        )}
        {drag && dragged && (
          <div className="dragged" style={{ left: drag.x, top: drag.y }}>
            <PieceIcon piece={dragged} set={pieces} />
          </div>
        )}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {describeMove(match)}
      </p>
      {pendingPromotion && (
        <div className="promotion" role="dialog" aria-label="Choose promotion piece">
          {PROMOTIONS.map((p) => (
            <button
              key={p}
              autoFocus={p === 'q'}
              aria-label={`Promote to ${NAME[p]}`}
              onClick={() => {
                onMove({ ...pendingPromotion, promotion: p })
                setPendingPromotion(null)
              }}
            >
              <PieceIcon piece={{ type: p, color: match.turn }} set={pieces} />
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
