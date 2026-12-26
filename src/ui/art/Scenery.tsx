import type { ReactNode } from 'react'
import { sceneOf, type SceneName } from './places'
import './art.css'

const box = (x: number, y: number, w: number, h: number, fill: string, r = 0) => <rect x={x} y={y} width={w} height={h} fill={fill} rx={r} />
const lamp = (x: number, y: number, r = 70, o = 0.22) => <circle cx={x} cy={y} r={r} fill="#f2c56b" opacity={o} />
/** A chess table seen from the side, with a few pieces on it. */
const table = (x: number, y: number, s = 1) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {box(0, 0, 70, 5, '#6b4b33')}
    {box(6, 5, 4, 30, '#4a3425')}
    {box(60, 5, 4, 30, '#4a3425')}
    {box(18, -3, 34, 3, '#d9c29a')}
    <path d="M22-3v-9h3v9zM29-3v-6h3v6zM41-3v-7h3v7zM47-3v-11h3v11z" fill="#efe6d8" />
  </g>
)
const window_ = (x: number, y: number, w: number, h: number, sky: string) => (
  <g>
    {box(x, y, w, h, '#d8c7a8')}
    {box(x + 4, y + 4, w - 8, h - 8, sky)}
    {box(x + w / 2 - 1.5, y, 3, h, '#d8c7a8')}
  </g>
)

interface Scene {
  sky: string
  floor: string
  art: ReactNode
}

const night = '#24303f'
const SCENES: Record<SceneName, Scene> = {
  kitchen: {
    sky: '#5d4a3a', floor: '#3e3027',
    art: (
      <>
        {lamp(200, 30, 100)}
        {window_(40, 24, 70, 50, night)}
        {box(300, 30, 56, 110, '#cfc6b4', 4)}
        {box(308, 40, 30, 22, '#f5f1e8')}
        <path d="M311 58h24M317 58v-6h6v-4h6v8" stroke="#8a4d3a" strokeWidth="2" fill="none" />
        {box(150, 106, 110, 7, '#8a6242')}
        {box(160, 113, 5, 34, '#5f432e')}
        {box(245, 113, 5, 34, '#5f432e')}
        {[132, 262].map((x) => <path key={x} d={`M${x} 88v58M${x} 116h16v30`} stroke="#6d4c34" strokeWidth="5" fill="none" />)}
        {[176, 200, 224].map((x) => <ellipse key={x} cx={x} cy="104" rx="9" ry="2.5" fill="#efe6d8" />)}
        <path d="M200 0v26" stroke="#2b2118" strokeWidth="2" />
        <path d="M186 34q14-16 28 0z" fill="#b9793a" />
      </>
    ),
  },
  bedroom: {
    sky: '#39404a', floor: '#2a2724',
    art: (
      <>
        {window_(56, 22, 80, 62, '#1d2735')}
        <circle cx="112" cy="42" r="7" fill="#e8dcb8" />
        {box(200, 104, 150, 22, '#5b6675', 5)}
        {box(196, 88, 8, 54, '#4a3829')}
        {box(208, 94, 34, 14, '#cfd3d6', 5)}
        <path d="M206 121h140l-6 14H212z" fill="#475261" />
        {box(158, 112, 26, 34, '#4a3829')}
        {box(162, 107, 18, 5, '#a63f35')}
      </>
    ),
  },
  room: {
    sky: '#5a4c44', floor: '#3a302a',
    art: (
      <>
        {lamp(110, 70, 80)}
        {window_(250, 24, 70, 56, '#8a5b46')}
        {[34, 44, 54, 64].map((y) => <path key={y} d={`M254 ${y}h62`} stroke="#6d4433" />)}
        {box(256, 72, 12, 8, '#a63f35')}
        {box(60, 104, 150, 24, '#7a5c74', 5)}
        <path d="M62 104h146v12H62zM98 104v12M134 104v12M170 104v12" fill="#a8785a" stroke="#5f4456" />
        {box(56, 90, 8, 54, '#4a3829')}
        <circle cx="350" cy="96" r="4" fill="#d9a441" />
        <path d="M350 100v16M350 110h5" stroke="#d9a441" strokeWidth="2.5" />
      </>
    ),
  },
  shop: {
    sky: '#6a5a55', floor: '#40342f',
    art: (
      <>
        {lamp(200, 50, 90)}
        <path d="M30 34h130" stroke="#cbb9a0" strokeWidth="3" />
        {['#54677a', '#7d5360', '#5f6b4a', '#8a6a48'].map((c, i) => <path key={c} d={`M${44 + i * 28} 34v6l-10 8v40h20V48z`} fill={c} />)}
        {box(180, 104, 150, 8, '#8a6242')}
        {box(192, 112, 6, 34, '#5f432e')}
        {box(312, 112, 6, 34, '#5f432e')}
        {box(220, 99, 60, 5, '#8c8f92')}
        <path d="M236 99v-10h9v10zM256 99v-10h9v10z" fill="#efe6d8" />
        {box(290, 40, 66, 4, '#5f432e')}
        <path d="M312 40V26h18v14M308 28q-4 6 4 8M334 28q4 6-4 8" fill="#c9a24b" stroke="#c9a24b" strokeWidth="2" />
      </>
    ),
  },
  club: {
    sky: '#5a6058', floor: '#3f3a31',
    art: (
      <>
        {[70, 200, 330].map((x) => <g key={x}>{box(x - 30, 12, 60, 4, '#f1eedd')}</g>)}
        {[70, 200, 330].map((x) => <g key={x}>{lamp(x, 20, 46, 0.12)}</g>)}
        {box(156, 34, 88, 26, '#e9e2cf')}
        <text x="200" y="46" textAnchor="middle" fontSize="9" fill="#3c342b" fontWeight="700">CHESS CLUB</text>
        <text x="200" y="56" textAnchor="middle" fontSize="7" fill="#8a4d3a" fontStyle="italic">NOT YOGA</text>
        {table(40, 108)}
        {table(160, 114, 1.1)}
        {table(290, 108)}
      </>
    ),
  },
  hall: {
    sky: '#6b6554', floor: '#4b4131',
    art: (
      <>
        {[50, 130, 210, 290].map((x) => <g key={x}>{window_(x, 14, 50, 42, '#9fb0b5')}</g>)}
        {[0, 1, 2, 3, 4].map((i) => <g key={i}>{table(12 + i * 78, 88, 0.7)}</g>)}
        {[0, 1, 2, 3].map((i) => <g key={i}>{table(20 + i * 96, 114, 1)}</g>)}
      </>
    ),
  },
  city: {
    sky: '#7a8a96', floor: '#4a4640',
    art: (
      <>
        <path d="M0 90Q200-70 400 90" fill="#93a6b1" stroke="#4c565d" strokeWidth="4" />
        {[60, 110, 155, 200, 245, 290, 340].map((x) => <path key={x} d={`M${x} 92L${200 + (x - 200) * 0.55} 12`} stroke="#4c565d" strokeWidth="2" />)}
        {['#a63f35', '#5a7d5a', '#d9a441', '#54677a'].map((c, i) => <path key={c} d={`M${70 + i * 80} 60v26l12-6-12-6`} stroke={c} fill={c} strokeWidth="2" />)}
        {[0, 1, 2, 3, 4, 5].map((i) => <g key={i}>{table(8 + i * 66, 96, 0.55)}</g>)}
        {[0, 1, 2, 3, 4].map((i) => <g key={i}>{table(10 + i * 80, 118, 0.85)}</g>)}
      </>
    ),
  },
  street: {
    sky: '#2f3b4c', floor: '#2b2c30',
    art: (
      <>
        {[0, 72, 144, 216, 288, 360].map((x, i) => (
          <g key={x}>
            <path d={`M${x} 138V74l34-22 34 22v64z`} fill={i % 2 ? '#4b4650' : '#564b4a'} />
            {box(x + 12, 84, 14, 16, i === 3 ? '#f2c56b' : '#252d38')}
            {box(x + 42, 84, 14, 16, '#252d38')}
          </g>
        ))}
        {lamp(260, 92, 34)}
        <path d="M130 140V50q0-8 10-8" stroke="#1d1f22" strokeWidth="4" fill="none" />
        {lamp(142, 46, 30, 0.35)}
        {box(320, 116, 14, 24, '#a63f35', 3)}
      </>
    ),
  },
  green: {
    sky: '#93aebb', floor: '#5f7a4c',
    art: (
      <>
        {box(230, 50, 120, 90, '#a5765a')}
        <path d="M224 50h132l-66-30z" fill="#7c5644" />
        {[246, 280, 314].map((x) => <g key={x}>{box(x, 72, 18, 30, '#4a5a66')}</g>)}
        <circle cx="70" cy="60" r="34" fill="#54733f" />
        {box(66, 86, 8, 54, '#5f432e')}
        {box(110, 118, 80, 6, '#6b4b33')}
        {box(110, 104, 80, 5, '#6b4b33')}
        <path d="M118 124v18M182 124v18" stroke="#3b2c20" strokeWidth="4" />
      </>
    ),
  },
  college: {
    sky: '#8b9aa3', floor: '#565551',
    art: (
      <>
        {Array.from({ length: 28 }, (_, i) => <g key={i}>{box(54 + (i % 7) * 42, 14 + Math.floor(i / 7) * 26, 38, 22, i % 5 === 0 ? '#e9d9a8' : '#64798a')}</g>)}
        <path d="M130 146l40-20h60l40 20z" fill="#7d7a72" />
        {box(176, 96, 48, 50, '#38444d')}
      </>
    ),
  },
  services: {
    sky: '#3b4550', floor: '#2f3338',
    art: (
      <>
        {[60, 200, 340].map((x) => <g key={x}>{box(x - 34, 14, 68, 5, '#eef0e2')}</g>)}
        {box(20, 104, 360, 10, '#80868c')}
        {box(20, 114, 360, 6, '#50565c')}
        {[40, 104, 168, 232, 296].map((x, i) => (
          <g key={x}>
            {box(x, 97, 46, 7, i % 2 ? '#9a5a42' : '#5c7864', 2)}
            <ellipse cx={x + 16} cy="96" rx="9" ry="2.5" fill="#efe6d8" />
          </g>
        ))}
        {box(320, 34, 44, 40, '#1f2831')}
        <path d="M342 54V42M342 54h9" stroke="#eef0e2" strokeWidth="2.5" />
      </>
    ),
  },
  car: {
    sky: '#1f2733', floor: '#17191d',
    art: (
      <>
        <path d="M0 150L150 60h100l150 90z" fill="#2b2e34" />
        <path d="M200 64v10M200 84v14M200 110v22" stroke="#d8c98f" strokeWidth="4" />
        <circle cx="70" cy="46" r="4" fill="#f2c56b" />
        <circle cx="110" cy="52" r="3" fill="#f2c56b" />
        <circle cx="318" cy="48" r="4" fill="#f2c56b" />
        <path d="M0 160Q200 108 400 160z" fill="#0f1114" />
        <circle cx="120" cy="150" r="30" fill="none" stroke="#38312a" strokeWidth="8" />
        {box(196, 132, 36, 10, '#d9a441', 2)}
      </>
    ),
  },
}


/** A flat-colour picture of a place. Decorative: the place is always named beside it. */
export function Scenery({ location, small }: { location: string; small?: boolean }) {
  const s = SCENES[sceneOf(location)]
  return (
    <svg className={`scenery ${small ? 'small' : ''}`} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {box(0, 0, 400, 160, s.sky)}
      {box(0, 138, 400, 22, s.floor)}
      {s.art}
    </svg>
  )
}
