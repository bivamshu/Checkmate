import { ChessMatch } from '../chess/ChessMatch'
import { ContentError, isObj, req, str, strArr } from '../content/catalog'
import type { EpisodeManifest } from '../content/types'
import { STOCKFISH_LEVELS } from '../engine/StockfishOpponent'
import type { Beat, Scene, Story, World } from './types'

const isFlag = (v: unknown) => ['string', 'number', 'boolean'].includes(typeof v)
const recordOf = (check: (v: unknown) => boolean) => (v: unknown) => isObj(v) && Object.values(v).every(check)
const optional = (check: (v: unknown) => boolean) => (v: unknown) => v === undefined || check(v)
const flags = recordOf(isFlag)
const numbers = recordOf((n) => Number.isFinite(n))
const conditions = recordOf((v) => isFlag(v) || (Array.isArray(v) && v.length > 0 && v.every(isFlag)))

/** The game a beat starts from, checked. */
function startOf(src: string, raw: Record<string, unknown>): ChessMatch {
  req(src, raw, 'fen', optional(str), 'a FEN string')
  req(src, raw, 'moves', optional(str), 'SAN moves')
  req(src, raw, 'players', optional((v) => isObj(v) && str(v.w) && str(v.b)), 'an object with "w" and "b" character ids')
  let game: ChessMatch
  try {
    game = new ChessMatch(raw.fen as string | undefined)
  } catch {
    throw new ContentError(`${src}: "fen" is not a valid position`)
  }
  for (const san of ((raw.moves as string | undefined) ?? '').split(' ').filter(Boolean)) {
    if (game.moveSan(san)?.san !== san) throw new ContentError(`${src}: "${san}" is not legal in "moves"`)
  }
  return game
}

function checkBeat(src: string, raw: unknown): Beat {
  if (!isObj(raw)) throw new ContentError(`${src}: not an object`)
  req(src, raw, 'if', optional(conditions), 'an object of flag values')
  switch (raw.type) {
    case 'text':
      req(src, raw, 'text', str, 'a non-empty string')
      req(src, raw, 'speaker', optional(str), 'a character id')
      break
    case 'choice': {
      const options = req<unknown[]>(src, raw, 'options', (v) => Array.isArray(v) && v.length > 0, 'a non-empty array')
      options.forEach((o, i) => {
        const at = `${src} option ${i}`
        if (!isObj(o)) throw new ContentError(`${at}: not an object`)
        req(at, o, 'text', str, 'a non-empty string')
        req(at, o, 'set', optional(flags), 'an object of flag values')
        req(at, o, 'affinity', optional(numbers), 'an object of numbers')
        const onBoard = raw.fen !== undefined || raw.moves !== undefined
        const san = o.move as string | undefined
        if (san && !onBoard) throw new ContentError(`${at}: a move needs a position to be played in`)
        if (san && startOf(src, raw).moveSan(san)?.san !== san) throw new ContentError(`${at}: "${san}" is not legal in this position`)
      })
      break
    }
    case 'board': {
      const game = startOf(src, raw)
      req(src, raw, 'online', optional((v) => typeof v === 'boolean'), 'true or false')
      const steps = req<unknown[]>(src, raw, 'steps', (v) => Array.isArray(v) && v.length > 0, 'a non-empty array')
      steps.forEach((s, i) => {
        const at = `${src} step ${i}`
        if (!isObj(s)) throw new ContentError(`${at}: not an object`)
        req(at, s, 'text', str, 'a non-empty string')
        for (const key of ['speaker', 'move', 'expect', 'note']) req(at, s, key, optional(str), 'a non-empty string')
        if (s.move && s.expect) throw new ContentError(`${at}: cannot have both "move" and "expect"`)
        if (s.expect) {
          req(at, s, 'hint', str, 'a non-empty string')
          if (i === steps.length - 1) throw new ContentError(`${at}: the last step cannot wait for a move`)
        }
        req(at, s, 'replies', optional(recordOf(str)), 'an object of texts')
        for (const wrong of Object.keys((s.replies as object | undefined) ?? {})) {
          if (!s.expect || wrong === s.expect || new ChessMatch(game.fen).moveSan(wrong)?.san !== wrong) {
            throw new ContentError(`${at}: "${wrong}" is not another legal move`)
          }
        }
        const san = (s.move ?? s.expect) as string | undefined
        if (san && game.moveSan(san)?.san !== san) throw new ContentError(`${at}: "${san}" is not legal in this position`)
      })
      break
    }
    case 'match':
      req(src, raw, 'opponent', str, 'a character id')
      if (startOf(src, raw).isOver()) throw new ContentError(`${src}: the game is already over`)
      if (raw.book && (raw.fen || raw.moves)) throw new ContentError(`${src}: "book" only works from the first move`)
      if (raw.clock && raw.online) throw new ContentError(`${src}: cannot have both "clock" and "online"`)
      req(src, raw, 'clock', optional((v) => isObj(v) && Number(v.player) > 0 && Number(v.opponent) > 0), 'seconds for "player" and "opponent"')
      req(src, raw, 'rated', optional((v) => Number.isInteger(v)), 'a rating')
      req(src, raw, 'level', (v) => STOCKFISH_LEVELS.some((l) => l.id === v), 'a Stockfish level id')
      req(src, raw, 'playerColor', (v) => v === 'w' || v === 'b', '"w" or "b"')
      req(src, raw, 'flag', str, 'a flag name')
      req(src, raw, 'notes', optional(strArr), 'an array of strings')
      req(
        src, raw, 'online',
        optional((v) => isObj(v) && Number.isInteger(v.rating) && Number(v.minutes) > 0),
        'an object with "rating" and "minutes"',
      )
      for (const line of req<string[] | undefined>(src, raw, 'book', optional(strArr), 'an array of move lines') ?? []) {
        const game = new ChessMatch()
        for (const san of line.split(' ')) {
          if (game.moveSan(san)?.san !== san) throw new ContentError(`${src}: "${san}" is not legal in book line "${line}"`)
        }
      }
      break
    case 'set':
      req(src, raw, 'set', optional(flags), 'an object of flag values')
      req(src, raw, 'add', optional(numbers), 'an object of numbers')
      break
    default:
      throw new ContentError(`${src}: unknown beat type "${String(raw.type)}"`)
  }
  return raw as unknown as Beat
}

export function parseScene(src: string, raw: unknown): Scene {
  if (!isObj(raw)) throw new ContentError(`${src}: not an object`)
  if (raw.schema !== 1) throw new ContentError(`${src}: unsupported schema ${String(raw.schema)}`)
  return {
    schema: 1,
    id: req(src, raw, 'id', str, 'a non-empty string'),
    location: req(src, raw, 'location', str, 'a location id'),
    beats: req<unknown[]>(src, raw, 'beats', Array.isArray, 'an array').map((b, i) => checkBeat(`${src} beat ${i}`, b)),
    next: req(src, raw, 'next', optional(str), 'a scene id'),
  }
}

export function parseWorld(src: string, raw: unknown): World {
  if (!isObj(raw)) throw new ContentError(`${src}: not an object`)
  return {
    characters: req(src, raw, 'characters', recordOf(str), 'an object of names'),
    locations: req(src, raw, 'locations', recordOf(str), 'an object of names'),
    onlineSite: req(src, raw, 'onlineSite', str, 'a non-empty string'),
  }
}

/** Checks every reference between an episode and its scenes, so mistakes surface before play. */
export function buildStory(ep: EpisodeManifest, list: Scene[], world: World): Story {
  const fail = (msg: string): never => {
    throw new ContentError(`Episode "${ep.id}": ${msg}`)
  }
  for (const c of ep.characters) if (!(c in world.characters)) fail(`unknown character "${c}"`)
  for (const l of ep.locations) if (!(l in world.locations)) fail(`unknown location "${l}"`)

  const scenes = new Map<string, Scene>()
  for (const s of list) {
    if (scenes.has(s.id)) fail(`duplicate scene "${s.id}"`)
    scenes.set(s.id, s)
  }
  if (!scenes.has(ep.entryPoint)) fail(`entry point "${ep.entryPoint}" does not exist`)
  for (const s of list) {
    if (s.next && !scenes.has(s.next)) fail(`scene "${s.id}" leads to unknown scene "${s.next}"`)
    if (!ep.locations.includes(s.location)) fail(`scene "${s.id}" uses unlisted location "${s.location}"`)
    for (const b of s.beats) {
      const cast: string[] = []
      if (b.type === 'match') cast.push(b.opponent)
      else if (b.type === 'choice') cast.push(...b.options.flatMap((o) => Object.keys(o.affinity ?? {})), ...Object.values(b.players ?? {}))
      else if (b.type === 'board') cast.push(...b.steps.flatMap((st) => st.speaker ?? []), ...Object.values(b.players ?? {}))
      else if (b.type === 'text' && b.speaker) cast.push(b.speaker)
      for (const c of cast) if (!ep.characters.includes(c)) fail(`scene "${s.id}" uses unlisted character "${c}"`)
    }
  }
  return { episodeId: ep.id, entryPoint: ep.entryPoint, completionEvent: ep.completionEvent, scenes }
}
