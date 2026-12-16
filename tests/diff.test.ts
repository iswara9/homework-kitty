import { describe, expect, it } from 'vitest'
import { genDiff } from '../src/quiz/generators/diff'

/** The items drawn in each picture, as text, and where the "right" tap target is. */
function parse(pic: string) {
  const [l, r] = pic.split('<g transform="translate(176 0)">')
  const items = (s: string) => [...s.matchAll(/<g transform="translate\((\d+) (\d+)\)[^"]*">.*?<\/g>/g)].map((m) => ({ x: +m[1], y: +m[2], s: m[0] }))
  const left = items(l.split('<g transform="translate(0 0)">')[1])
  const right = items(r.split('<rect class="hit"')[0])
  const ok = pic.match(/data-hit="ok" cx="(\d+)" cy="(\d+)"/)!
  return { left, right, ok: { x: +ok[1], y: +ok[2] } }
}

describe('spot the difference', () => {
  for (const L of [1, 2, 3]) {
    it(`level ${L}: exactly one thing changes, and the tap target is on it`, () => {
      for (let i = 0; i < 500; i++) {
        const q = genDiff(new Set(), L)
        const { left, right, ok } = parse(q.pic!)
        const ls = left.map((x) => x.s), rs = right.map((x) => x.s)
        const onlyL = ls.filter((x) => !rs.includes(x)), onlyR = rs.filter((x) => !ls.includes(x))
        if (q.ans.includes('missing')) { expect(right.length).toBe(left.length - 1); expect(onlyL).toHaveLength(1); expect(onlyR).toHaveLength(0) }
        else if (q.ans.includes('extra')) { expect(right.length).toBe(left.length + 1); expect(onlyR).toHaveLength(1); expect(onlyL).toHaveLength(0) }
        else { expect(right.length).toBe(left.length); expect(onlyL).toHaveLength(1); expect(onlyR).toHaveLength(1) }
        const changed = right.find((x) => x.s === onlyR[0]) ?? left.find((x) => x.s === onlyL[0])!
        expect(Math.hypot(changed.x - ok.x, changed.y - ok.y)).toBeLessThan(1)
        // every other item is far enough from the target that a tap on it is not counted as right
        for (const it of left) if (it.s !== onlyL[0]) expect(Math.hypot(it.x - ok.x, it.y - ok.y)).toBeGreaterThan(28)
      }
    })
  }
})
