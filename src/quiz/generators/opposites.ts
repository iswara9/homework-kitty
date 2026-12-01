import type { Question } from '../../types'
import { R, orList, pick, shuf } from '../../util'
import { OPPOSITES } from '../data'
import { pickNew, type Used } from './shared'

/** Level 1 has 3 choices, higher levels 4. */
export function genOpposite(used: Used, L: number): Question {
  const p = pickNew(OPPOSITES, used, (x) => 'o' + x[0])
  const [w, a] = R(2) ? p : [p[1], p[0]]
  const n = L === 1 ? 3 : 4
  const s = new Set([a])
  while (s.size < n) { const o = pick(OPPOSITES); if (o !== p) s.add(pick(o)) }
  const o = shuf([...s])
  return {
    skill: 'opp', kind: 'Opposites', q: `The opposite of ${w} is…`, say: `What is the opposite of ${w}? Is it ${orList(o)}?`,
    ans: a, opts: o,
    hint: p[0] === 'up' ? 'Opposites mean the other way, like hot and cold.' : 'Opposites mean the other way, like up and down.',
  }
}
