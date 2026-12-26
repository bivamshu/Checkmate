// Every sound is made here with the Web Audio API, so there are no recordings to load or license.

export type Effect = 'move' | 'capture' | 'check' | 'tick' | 'end' | 'wrong' | 'right' | 'bell' | 'clap'
/** What a place sounds like. */
export type Mood = 'home' | 'kitchen' | 'club' | 'outside' | 'hall' | 'night' | 'none'

const on = { effects: true, ambience: false, music: false }
let mood: Mood = 'none'
let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null
let bed: { mood: Mood; stop: () => void } | null = null
let tune: ReturnType<typeof setInterval> | null = null
/** Browsers only allow sound after the player has touched the page. */
let touched = false

function audio(): AudioContext | null {
  if (!touched || typeof AudioContext === 'undefined') return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (noise) return noise
  noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return noise
}

/** A short burst of filtered noise: wood on wood. */
function knock(c: AudioContext, at: number, freq: number, volume: number, length = 0.07) {
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c)
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = 3
  const gain = c.createGain()
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  src.connect(filter).connect(gain).connect(c.destination)
  src.start(at, Math.random() * 2, length + 0.02)
}

function note(c: AudioContext, at: number, freq: number, volume: number, length: number, type: OscillatorType = 'sine') {
  const osc = c.createOscillator()
  osc.type = type
  osc.frequency.value = freq
  const gain = c.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(gain).connect(c.destination)
  osc.start(at)
  osc.stop(at + length + 0.05)
}

export function playSound(effect: Effect): void {
  const c = on.effects ? audio() : null
  if (!c) return
  const t = c.currentTime
  switch (effect) {
    case 'move':
      return knock(c, t, 900, 0.5)
    case 'capture':
      knock(c, t, 1300, 0.45)
      return knock(c, t + 0.06, 700, 0.55)
    case 'check':
      knock(c, t, 900, 0.5)
      return note(c, t + 0.05, 660, 0.08, 0.3)
    case 'tick':
      return knock(c, t, 2600, 0.12, 0.03)
    case 'end':
      note(c, t, 392, 0.09, 0.9)
      return note(c, t + 0.18, 523, 0.07, 1.1)
    case 'wrong':
      return note(c, t, 196, 0.07, 0.25, 'triangle')
    case 'right':
      return note(c, t, 587, 0.07, 0.35)
    case 'bell':
      note(c, t, 1568, 0.07, 1.6)
      note(c, t, 3140, 0.03, 0.9)
      return note(c, t + 0.22, 1568, 0.05, 1.8)
    case 'clap':
      // A couple of dozen people who aren't quite together.
      for (let i = 0; i < 70; i++) knock(c, t + Math.random() * 1.8, 1000 + Math.random() * 1400, 0.1 * (1 - i / 90), 0.05)
      return
  }
}

/** Filter frequency and loudness of the room tone, and how often something small happens in it. */
const ROOM: Record<Exclude<Mood, 'none'>, { hz: number; volume: number; every: number; event: (c: AudioContext) => void }> = {
  home: { hz: 180, volume: 0.03, every: 9000, event: (c) => knock(c, c.currentTime, 300, 0.05, 0.15) },
  kitchen: { hz: 260, volume: 0.025, every: 6000, event: (c) => note(c, c.currentTime, 1900 + Math.random() * 500, 0.012, 0.25) },
  club: { hz: 420, volume: 0.022, every: 2600, event: (c) => knock(c, c.currentTime, 700 + Math.random() * 500, 0.06) },
  outside: { hz: 700, volume: 0.03, every: 7000, event: (c) => note(c, c.currentTime, 2400 + Math.random() * 700, 0.008, 0.15) },
  hall: { hz: 520, volume: 0.03, every: 900, event: (c) => knock(c, c.currentTime, 800 + Math.random() * 900, 0.04) },
  night: { hz: 120, volume: 0.035, every: 12000, event: (c) => note(c, c.currentTime, 90, 0.02, 1.5) },
}

function setBed(): void {
  const wanted = on.ambience ? mood : 'none'
  if (bed?.mood === wanted) return
  bed?.stop()
  bed = null
  const c = wanted === 'none' ? null : audio()
  if (!c || wanted === 'none') return
  const room = ROOM[wanted]
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c)
  src.loop = true
  const filter = c.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = room.hz
  const gain = c.createGain()
  gain.gain.setValueAtTime(0.0001, c.currentTime)
  gain.gain.linearRampToValueAtTime(room.volume, c.currentTime + 1.5)
  src.connect(filter).connect(gain).connect(c.destination)
  src.start()
  const timer = setInterval(() => {
    if (!document.hidden && Math.random() < 0.7) room.event(c)
  }, room.every)
  bed = {
    mood: wanted,
    stop: () => {
      clearInterval(timer)
      gain.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.6)
      src.stop(c.currentTime + 0.7)
    },
  }
}

/** Slow single notes from one scale, never the same twice. */
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3]
function setTune(): void {
  if (!on.music) {
    if (tune) clearInterval(tune)
    tune = null
    return
  }
  if (tune) return
  let at = 3
  tune = setInterval(() => {
    const c = document.hidden ? null : audio()
    if (!c || Math.random() < 0.3) return
    at = Math.max(0, Math.min(SCALE.length - 1, at + Math.floor(Math.random() * 5) - 2))
    note(c, c.currentTime, SCALE[at], 0.035, 3.2)
    if (Math.random() < 0.3) note(c, c.currentTime, SCALE[at] / 2, 0.03, 4)
  }, 1500)
}

export function setSound(next: Partial<typeof on>): void {
  Object.assign(on, next)
  setBed()
  setTune()
}

export function setMood(next: Mood): void {
  mood = next
  setBed()
}

export function listenForTouch(): void {
  const start = () => {
    touched = true
    setBed()
  }
  window.addEventListener('pointerdown', start, { once: true })
  window.addEventListener('keydown', start, { once: true })
}
