// Compact text format for whole episodes. Compiles to the same raw scenes as the JSON files,
// which parseScene then validates. See docs/story-format.md.
import { ContentError } from '../content/catalog'
import type { FlagValue } from '../save/schema'

type Obj = Record<string, unknown>
type Cond = Record<string, FlagValue | FlagValue[]>

/** Turns typewriter quotes into printed ones, looking through *italics* markers. */
export function smartQuotes(text: string): string {
  return text.replace(/["']/g, (q, i: number) => {
    const before = text.slice(0, i).replace(/\*+$/, '').slice(-1)
    const opens = before === '' || /[\s([—“‘"]/.test(before)
    if (q === '"') return opens ? '“' : '”'
    return opens ? '‘' : '’'
  })
}

const value = (v: string): FlagValue => (v === 'true' ? true : v === 'false' ? false : /^-?\d+$/.test(v) ? Number(v) : v)

/** Compiles one script. Flag names without a dot belong to the episode and get `prefix`. */
export function compileScript(src: string, text: string, prefix: string): Obj[] {
  const scenes: { id: string; location: string; beats: Obj[]; next?: string; schema: 1 }[] = []
  const lines = text.split(/\r?\n/)
  let n = 0
  let cond: Cond = {}
  const fail = (msg: string): never => {
    throw new ContentError(`${src} line ${n + 1}: ${msg}`)
  }
  const flag = (name: string) => (name.includes('.') ? name : `${prefix}.${name}`)
  const beats = () => scenes.at(-1)?.beats ?? fail('text before the first scene')
  const push = (beat: Obj, extra: Cond = {}) => {
    const all = { ...cond, ...extra }
    beats().push(Object.keys(all).length > 0 ? { ...beat, if: all } : beat)
  }
  const pairs = (s: string): Record<string, string> =>
    Object.fromEntries([...s.matchAll(/([\w.-]+)=(?:"([^"]*)"|(\S+))/g)].map((m) => [m[1], m[2] ?? m[3]]))
  /** Indented lines that follow the current one, with their own line numbers. */
  const indented = () => {
    const out: { depth: number; text: string }[] = []
    while (n + 1 < lines.length && (/^\s+\S/.test(lines[n + 1]) || (!lines[n + 1].trim() && /^\s+\S/.test(lines[n + 2] ?? '')))) {
      n++
      if (lines[n].trim()) out.push({ depth: lines[n].search(/\S/), text: lines[n].trim() })
    }
    return out
  }
  const position = (o: Record<string, string>): Obj => ({
    ...(o.fen && { fen: o.fen }),
    ...(o.moves && { moves: o.moves }),
    ...(o.w && { players: { w: o.w, b: o.b } }),
  })

  function choice(head: string) {
    const [name, ...rest] = head.split(/\s+/)
    const options: Obj[] = []
    const replies: [string, string][] = []
    while (lines[n + 1]?.startsWith('- ')) {
      n++
      const m = /^- (?:\[(\w+)\] )?(?:@(\S+) )?(.*?)(?: \| (.*))?$/.exec(lines[n]) ?? fail('bad option')
      const key = m[1] ?? 'abcdef'[options.length]
      const affinity: Record<string, number> = {}
      const set: Record<string, FlagValue> = { [flag(name)]: value(key) }
      for (const part of (m[4] ?? '').split(/\s+/).filter(Boolean)) {
        const a = /^([\w-]+)([+-]\d+)$/.exec(part)
        const s = /^([\w.-]+)=(\S+)$/.exec(part)
        if (a) affinity[a[1]] = Number(a[2])
        else if (s) set[flag(s[1])] = value(s[2])
        else fail(`cannot read "${part}"`)
      }
      options.push({
        text: smartQuotes(m[3]),
        set,
        ...(m[2] && { move: m[2] }),
        ...(Object.keys(affinity).length > 0 && { affinity }),
      })
      for (const l of indented()) replies.push([key, smartQuotes(l.text)])
    }
    if (options.length === 0) fail('a choice needs options')
    push({ type: 'choice', options, ...position(pairs(rest.join(' '))) })
    for (const [key, t] of replies) push({ type: 'text', text: t }, { [flag(name)]: value(key) })
  }

  function board(o: Record<string, string>, online: boolean) {
    const steps: Obj[] = []
    for (const { depth, text: t } of indented()) {
      const last = steps.at(-1)
      const sub = /^([\w+#=-]+): (.*)$/.exec(t)
      if (depth > 2 || t.startsWith('note: ')) {
        if (!last || !sub) fail(`cannot read "${t}"`)
        else if (sub[1] === 'hint' || sub[1] === 'note') last[sub[1]] = smartQuotes(sub[2])
        else last.replies = { ...(last.replies as Obj | undefined), [sub[1]]: smartQuotes(sub[2]) }
        continue
      }
      const m = /^([><]) (\S+) (.*)$/.exec(t)
      if (m) steps.push({ text: smartQuotes(m[3]), [m[1] === '>' ? 'move' : 'expect']: m[2] })
      else steps.push({ text: smartQuotes(t) })
    }
    push({ type: 'board', ...position(o), ...(online && { online: true }), steps })
  }

  function match(o: Record<string, string>) {
    const extra: Record<string, string[]> = {}
    for (const { text: t } of indented()) {
      const m = /^(book|note): (.*)$/.exec(t) ?? fail(`cannot read "${t}"`)
      ;(extra[m[1]] ??= []).push(m[1] === 'note' ? smartQuotes(m[2]) : m[2])
    }
    const [mine, theirs] = (o.clock ?? '').split('/').map(Number)
    push({
      type: 'match',
      opponent: o.vs,
      level: o.level,
      playerColor: o.play ?? 'w',
      flag: flag(o.flag ?? 'game'),
      ...position(o),
      ...(o.clock && { clock: { player: mine, opponent: theirs || mine } }),
      ...(o.rated && { rated: Number(o.rated) }),
      ...(o.online && { online: { rating: Number(o.online), minutes: Number(o.minutes ?? 10) } }),
      ...(extra.book && { book: extra.book }),
      ...(extra.note && { notes: extra.note }),
    })
  }

  for (; n < lines.length; n++) {
    const line = lines[n].trimEnd()
    if (line === '' || line.startsWith('#')) continue
    if (line.startsWith('== ')) {
      const m = /^== (\w+) @ ([\w-]+)$/.exec(line) ?? fail('a scene starts "== id @ location"')
      const prev = scenes.at(-1)
      if (prev) prev.next ??= m[1]
      scenes.push({ schema: 1, id: m[1], location: m[2], beats: [] })
      cond = {}
    } else if (line.startsWith('{')) {
      const inner = /^\{(.*)\}$/.exec(line)?.[1] ?? fail('unclosed condition')
      cond = {}
      for (const part of inner.split('&').map((p) => p.trim()).filter(Boolean)) {
        const m = /^([\w.-]+)=([\w|.-]+)$/.exec(part) ?? fail(`cannot read condition "${part}"`)
        const values = m[2].split('|').map(value)
        cond[flag(m[1])] = values.length === 1 ? values[0] : values
      }
    } else if (line.startsWith('? ')) choice(line.slice(2))
    else if (line.startsWith('! ')) {
      const [kind, ...rest] = line.slice(2).split(' ')
      const o = pairs(rest.join(' '))
      if (kind === 'board') board(o, rest.includes('online'))
      else if (kind === 'match') match(o)
      else if (kind === 'set') push({ type: 'set', set: Object.fromEntries(Object.entries(o).map(([k, v]) => [flag(k), value(v)])) })
      else if (kind === 'add') push({ type: 'set', add: Object.fromEntries(Object.entries(o).map(([k, v]) => [flag(k), Number(v)])) })
      else fail(`unknown command "${kind}"`)
    } else push({ type: 'text', text: smartQuotes(line.trim()) })
  }
  return scenes
}
