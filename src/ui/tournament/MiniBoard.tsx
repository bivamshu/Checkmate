import { useMemo } from 'react'
import { ChessMatch } from '../../core/chess/ChessMatch'
import { PieceIcon } from '../board/PieceIcon'

/** Somebody else's board, seen from a few steps away. */
export function MiniBoard({ fen }: { fen: string }) {
  const rows = useMemo(() => new ChessMatch(fen).board(), [fen])
  return (
    <div className="mini" aria-hidden="true">
      {rows.flatMap((row, r) =>
        row.map((p, c) => (
          <span key={`${r}${c}`} className={(r + c) % 2 ? 'dark' : 'light'}>
            {p && <PieceIcon piece={p} set="flat" />}
          </span>
        )),
      )}
    </div>
  )
}
