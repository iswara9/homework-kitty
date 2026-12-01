import type { Question } from '../../types'
import { orList, pick, shuf } from '../../util'
import { RHYMES } from '../data'
import { pickNew, type Used } from './shared'

/** Level 1 has 3 choices, higher levels 4. */
export function genRhyme(used: Used, L: number): Question {
  const g = pickNew(RHYMES, used, (x) => 'r' + x[0])
  const [w, a] = shuf(g)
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
