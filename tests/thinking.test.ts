import { describe, expect, it } from 'vitest'
import { genCreative, genCritical, genLogic, genSpatial } from '../src/quiz/generators/thinking'
import { CRITICAL, GROUPS, IDEAS, TRICKY_ODD } from '../src/quiz/thinking-data'

const RUNS = 400

describe('thinking questions', () => {
  it('odd one out groups never share a word, so there is only one right answer', () => {
    const all = GROUPS.flatMap((g) => g.items)
    expect(new Set(all).size).toBe(all.length)
    for (const t of TRICKY_ODD) for (const o of t.odd) expect(t.same).not.toContain(o)
  })
  it('logic: "who is taller" answers follow from the facts', () => {
    for (let i = 0; i < RUNS; i++) for (const L of [1, 2, 3]) {
      const q = genLogic(new Set(), L)
      const facts = [...q.q.matchAll(/(\w+) is taller than (\w+)\./g)].map((m) => [m[1], m[2]])
      if (!facts.length) continue
      const shorter = new Set(facts.map((f) => f[1])), taller = new Set(facts.map((f) => f[0]))
      const people = [...new Set(facts.flat())]
      const top = people.find((p) => !shorter.has(p))!, bottom = people.find((p) => !taller.has(p))!
      expect(q.ans).toBe(/shorte/.test(q.q.split('Who is ')[1]) ? bottom : top)
    }
  })
  it('logic: number riddles have exactly one answer among the choices', () => {
    for (let i = 0; i < RUNS; i++) for (const L of [1, 2, 3]) {
      const q = genLogic(new Set(), L)
      const m = q.q.match(/more than (\d+) and less than (\d+)/)
      if (!m) continue
      const fits = q.opts!.filter((o) => +o > +m[1] && +o < +m[2] && (!q.q.includes('even') || +o % 2 === 0))
      expect(fits).toEqual([q.ans])
    }
  })
  it('spatial: arrows, rows and mirrors are right', () => {
    for (let i = 0; i < RUNS; i++) for (const L of [1, 2, 3]) {
      const q = genSpatial(new Set(), L)
      expect(q.opts).toContain(q.ans)
      if (q.q.includes('mirror')) expect({ b: 'd', d: 'b', p: 'q', q: 'p' }[q.q.match(/“(\w)”/)![1]]).toBe(q.ans)
      if (q.q.includes('halfway')) {
        const from = q.q.match(/points (\w+)/)![1]
        expect(q.ans).toContain({ up: 'down', down: 'up', left: 'right', right: 'left' }[from]!)
      }
      if (q.pic) expect(q.pic.startsWith('<svg')).toBe(true)
    }
  })
  it('creativity: every good idea counts and only the silly one is wrong', () => {
    for (let i = 0; i < RUNS; i++) for (const L of [1, 2, 3]) {
      const q = genCreative(new Set(), L)
      const item = IDEAS.find((x) => q.q.startsWith(x.q))!
      const wrong = q.opts!.filter((o) => !q.oks!.includes(o))
      expect(wrong).toHaveLength(1)
      expect(item.silly).toContain(wrong[0])
      for (const ok of q.oks!) expect(item.good).toContain(ok)
    }
  })
  it('critical thinking: the right answer is never also listed as wrong, and levels fit', () => {
    for (const c of CRITICAL) expect(c.wrong).not.toContain(c.ans)
    for (let i = 0; i < RUNS; i++) {
      const q = genCritical(new Set(), 1)
      expect(CRITICAL.find((c) => c.q === q.q && c.ans === q.ans)!.L).toBe(1)
    }
  })
})
