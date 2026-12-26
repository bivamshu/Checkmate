import type { ReactNode } from 'react'
import type { Look } from '../../core/people/people'
import './art.css'

export type Face = 'calm' | 'happy' | 'sad'

const HAIR: Record<Look['hairStyle'], ReactNode> = {
  mess: <path d="M27 44c-3-14 6-26 23-26 6-5 9 0 9 2 11 2 17 12 14 25-3-4-4-9-7-12-6 4-22 5-31 0-3 3-5 7-8 11z" />,
  short: <path d="M28 43c-2-15 8-23 22-23s24 8 22 23c-2-6-5-10-8-12-9 3-19 3-28 0-3 2-6 6-8 12z" />,
  neat: <path d="M28 42c-2-15 8-22 22-22 15 0 24 8 22 22-2-5-4-8-7-10-12 1-22-1-29-4-3 4-6 8-8 14z" />,
  tied: (
    <>
      <circle cx="68" cy="24" r="8" />
      <path d="M28 45c-3-17 8-25 22-25s25 8 22 25c-2-7-6-12-10-15-10 4-20 3-26 0-4 3-6 8-8 15z" />
    </>
  ),
  crop: <path d="M29 40c-1-13 8-19 21-19s22 6 21 19c-3-6-7-8-10-9l-4 2-4-3-4 3-5-3-4 3c-4 0-8 2-11 7z" />,
  bald: <path d="M28 48c-3-3-3-9-1-13 1 4 2 7 3 9zM72 48c3-3 3-9 1-13-1 4-2 7-3 9z" />,
  bun: (
    <>
      <circle cx="50" cy="14" r="9" />
      <path d="M28 45c-3-17 8-25 22-25s25 8 22 25c-3-9-9-14-22-14s-19 5-22 14z" />
    </>
  ),
  plaits: (
    <>
      <path d="M28 45c-3-17 8-25 22-25s25 8 22 25c-3-9-10-13-22-17-12 4-19 8-22 17z" />
      <path d="M24 46h7v28h-7zM69 46h7v28h-7z" />
    </>
  ),
  long: <path d="M25 74c-2-18-2-30 1-38 4-11 13-16 24-16s20 5 24 16c3 8 3 20 1 38h-8c3-14 2-28-3-38-8 0-19-2-24-6-6 5-9 26-7 44z" />,
}
const MOUTH: Record<Face, string> = {
  calm: 'M44 60h12',
  happy: 'M42 58q8 8 16 0',
  sad: 'M43 62q7-5 14 0',
}

/** A head and shoulders in flat colours. Purely decorative: the name is always written next to it. */
export function Portrait({ look, period = 0, face = 'calm', size = 64 }: { look: Look; period?: number; face?: Face; size?: number }) {
  const style = look.later && period >= look.later.after ? look.later.hairStyle : look.hairStyle
  const has = (x: string) => look.extra.includes(x)
  return (
    <svg className="portrait" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="50" fill="#40352b" />
      <g transform={has('small') ? 'translate(9 16) scale(0.82)' : undefined}>
        <path d="M14 104c2-20 14-28 36-28s34 8 36 28z" fill={look.top} />
        {has('cardigan') && <path d="M42 76l8 26 8-26-3 28h-10z" fill="#e8dcc4" />}
        {has('suit') && <path d="M42 76l8 14 8-14 2 28H40zM49 86h3l1 16h-5z" fill="#e4e2de" stroke="#3d4048" strokeWidth="2" />}
        {has('tie') && <path d="M48 78h5l2 22h-9z" fill="#9c4238" />}
        {has('wool') && <circle cx="26" cy="92" r="9" fill="#c2553f" />}
        {has('gloves') && <path d="M66 88h16v12H66z" fill="#e9d04f" />}
        <path d="M43 66h14v12q-7 5-14 0z" fill={look.skin} filter="brightness(0.9)" />
        {has('ears') && (
          <g fill={look.skin}>
            <circle cx="27" cy="49" r="6" />
            <circle cx="73" cy="49" r="6" />
          </g>
        )}
        <ellipse cx="50" cy="48" rx="21" ry="24" fill={look.skin} />
        <g fill={look.hair}>{HAIR[style]}</g>
        <g fill="#2b211c">
          <circle cx="42" cy="48" r="2.1" />
          <circle cx="58" cy="48" r="2.1" />
        </g>
        <path d="M50 50l-2 6h3" fill="none" stroke="#2b211c" strokeOpacity="0.35" strokeWidth="1.5" />
        <path d={MOUTH[face]} fill="none" stroke="#2b211c" strokeWidth="2" strokeLinecap="round" />
        {has('rednose') && <circle cx="50" cy="54" r="4" fill="#d5604c" opacity="0.8" />}
        {has('moustache') && <path d="M40 58q10-7 20 0-10 2-20 0z" fill={look.hair} />}
        {has('glasses') && (
          <g fill="none" stroke="#2b211c" strokeWidth="1.6">
            <circle cx="42" cy="48" r="6" />
            <circle cx="58" cy="48" r="6" />
            <path d="M48 48h4" />
          </g>
        )}
        {has('pin') && <path d="M44 60h9" stroke="#d9dde0" strokeWidth="1.4" />}
      </g>
    </svg>
  )
}
