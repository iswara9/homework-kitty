import type { Question } from '../../types'
import { orList, pick, shuf } from '../../util'
import { RHYMES } from '../data'
import { pickNew, type Used } from './shared'

/** Level 1 has 3 choices, higher levels 4. */
/**
 * Cambridge Primary English 0058
 *  Level 1 – Stage 1: rhymes that share a spelling pattern, e.g. rock, clock (1Ww.03, 1Rv.05)
 *  Level 2–3 – Stage 2: rhymes with different spellings too, e.g. whale, snail (2Ww.03)
 */
const sameEnding = (a: string, b: string) => a.slice(-2) === b.slice(-2)

export function genRhyme(used: Used, L: number): Question {
  const pool = L === 1 ? RHYMES.filter((g) => g.some((x, i) => g.some((y, j) => i !== j && sameEnding(x, y)))) : RHYMES
  const g = pickNew(pool, used, (x) => 'r' + x[0])
  let w: string, a: string, tries = 0
  do { [w, a] = shuf(g) } while (L === 1 && !sameEnding(w, a) && tries++ < 30)
  const n = L === 1 ? 3 : 4
  const s = new Set([a])
  while (s.size < n) { const o = pick(RHYMES); if (o !== g) s.add(pick(o)) }
  const o = shuf([...s])
  const ex = pick(RHYMES.filter((x) => x !== g))
  return {
    skill: 'rhyme', kind: 'Rhyming words', q: `Which word rhymes with ${w}?`, say: `Which word rhymes with ${w}? ${orList(o)}?`,
    ans: a, opts: o, hint: `Rhyming words end with the same sound, like ${ex[0]} and ${ex[1]}.`,
  }
}
