import { describe, expect, it } from 'vitest'
import { newSave } from '../save/schema'
import { buildStory, parseScene } from './parse'
import { advance, begin, choose, clubRating, currentBeat, fillText, finishMatch } from './runtime'
import { compileScript, smartQuotes } from './script'

const compile = (text: string) => compileScript('t.story', text, 'ep')

describe('story scripts', () => {
  it('curls quotes, also around italics', () => {
    expect(smartQuotes(`"It's *him*," he said. "*Boo*."`)).toBe('“It’s *him*,” he said. “*Boo*.”')
  })

  it('compiles scenes, conditions, choices and replies', () => {
    const [a, b] = compile('== a @ room\nHello.\n{game=win|draw & other.x=1}\nYes.\n{}\n? pick\n- [no] "No." | gared-5\n  Reply.\n- Maybe.\n== b @ room\nEnd.')
    expect(a).toMatchObject({ id: 'a', location: 'room', next: 'b' })
    expect(a.beats).toEqual([
      { type: 'text', text: 'Hello.' },
      { type: 'text', text: 'Yes.', if: { 'ep.game': ['win', 'draw'], 'other.x': 1 } },
      { type: 'choice', options: [
        { text: '“No.”', set: { 'ep.pick': 'no' }, affinity: { gared: -5 } },
        { text: 'Maybe.', set: { 'ep.pick': 'b' } },
      ] },
      { type: 'text', text: 'Reply.', if: { 'ep.pick': 'no' } },
    ])
    expect(b.next).toBeUndefined()
  })

  it('compiles boards and matches', () => {
    const [s] = compile(
      '== a @ room\n! board w=sam b=mike moves="e4"\n  > e5 His.\n  < Nf3 Yours.\n    hint: The knight.\n    Nc3: The other one.\n    note: Remember.\n  Done.\n' +
        '! match vs=mike level=easy play=b flag=g clock=90/600 rated=1200\n  note: Think.',
    )
    expect(s.beats).toEqual([
      { type: 'board', moves: 'e4', players: { w: 'sam', b: 'mike' }, steps: [
        { text: 'His.', move: 'e5' },
        { text: 'Yours.', expect: 'Nf3', hint: 'The knight.', replies: { Nc3: 'The other one.' }, note: 'Remember.' },
        { text: 'Done.' },
      ] },
      { type: 'match', opponent: 'mike', level: 'easy', playerColor: 'b', flag: 'ep.g', clock: { player: 90, opponent: 600 }, rated: 1200, notes: ['Think.'] },
    ])
  })

  it('reports the line of a mistake', () => {
    expect(() => compile('== a @ room\nHi.\n{oops\n')).toThrow('t.story line 3')
    expect(() => compile('Hi.')).toThrow(/before the first scene/)
  })

  it('rejects illegal positions and moves', () => {
    const check = (text: string) => () => compile(`== a @ room\n${text}`).map((s) => parseScene('s', s))
    expect(check('? p moves="e4 e4"\n- @e5 Go')).toThrow(/not legal/)
    expect(check('? p moves="e4"\n- @e4 Go')).toThrow(/not legal/)
    expect(check('? p\n- @e4 Go')).toThrow(/needs a position/)
    expect(check('! board\n  < e4 Go\n    hint: h\n    e5: no\n  x')).toThrow(/not another legal move/)
    expect(check('! match vs=m level=easy fen="7k/5Q2/6K1/8/8/8/8/8 b - - 0 1"')).toThrow(/already over/)
  })

  it('runs set beats and the tournament rating', () => {
    const text = '== a @ room\n! set club.rating=1000\n! add club.rating=50\nYou are {rating}.\n? c moves="e4"\n- @e5 A\n- B\n! match vs=mike level=easy rated=1050'
    const story = buildStory(
      { schema: 1, id: 'e', season: 's', number: 1, title: 'T', status: 'released', requires: [], entryPoint: 'a', completionEvent: 'x', characters: ['sam', 'mike'], locations: ['room'], contentVersion: 1 },
      compile(text).map((s) => parseScene('s', s)),
      { characters: { sam: 'Sam', mike: 'Mike' }, locations: { room: 'Room' }, onlineSite: 'x' },
    )
    let s = begin(story, newSave())
    const beat = currentBeat(story, s)
    expect(beat?.type === 'text' && fillText(s, beat.text)).toBe('You are 1050.')
    s = finishMatch(story, choose(story, advance(story, s), 0), 'win')
    expect(clubRating(s)).toBe(1070)
    expect(s.done).toBe(true)
  })
})
