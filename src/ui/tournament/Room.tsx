import { tidy } from '../../core/career/day'
import { glance, type LiveBoard } from '../../core/career/room'
import { Prose } from '../story/Prose'
import { MiniBoard } from './MiniBoard'

export function News({ lines }: { lines: string[] }) {
  return (
    <div className="news" role="log" aria-label="The rest of the room">
      {lines.map((l, i) => (
        <p key={`${l}${i}`}>
          <Prose text={l} />
        </p>
      ))}
    </div>
  )
}

interface BoardsProps {
  boards: LiveBoard[]
  name: (id: string) => string
  chosen?: number
  onChoose?: (board: number) => void
}

/** Every other board in the room. */
export function Boards({ boards, name, chosen, onChoose }: BoardsProps) {
  return (
    <ul className="boards">
      {boards.map((b) => {
        const inside = (
          <>
            <span className="names">
              <small>Board {b.board}</small> {name(b.white)} v {tidy(`v ${name(b.black)}`).slice(2)}
            </span>
            <MiniBoard fen={b.fen} />
            <small>{tidy(glance(b, name))}</small>
          </>
        )
        return (
          <li key={b.board} className={b.result === '*' ? '' : 'over'}>
            {onChoose ? (
              <button aria-pressed={chosen === b.board} onClick={() => onChoose(b.board)}>
                {inside}
              </button>
            ) : (
              <div>{inside}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
