import type { Question } from '../../types'
import { R, pick } from '../../util'
import { near, type Used } from './shared'
import { art } from '../../art'

/** Counting pictures (src/assets/art/count-*.webp). */
const ITEMS = {
  apple: () => art('count-apple'),
  star: () => art('count-star'),
  fish: () => art('count-fish'),
}
const NAMES = { apple: 'apples', star: 'stars', fish: 'fish' }
/** How many items per level. */
export const COUNT_RANGE: [number, number][] = [[3, 10], [6, 15], [11, 20]]

export function genCount(_used: Used, L: number): Question {
  const k = pick(Object.keys(ITEMS) as (keyof typeof ITEMS)[])
  const [lo, hi] = COUNT_RANGE[L - 1]
  const n = lo + R(hi - lo + 1), cols = 5, rows = Math.ceil(n / cols)
  let g = ''
  for (let i = 0; i < n; i++) g += `<g transform="translate(${30 + (i % cols) * 48} ${28 + Math.floor(i / cols) * 48})"><image href="${ITEMS[k]()}" x="-20" y="-20" width="40" height="40"/></g>`
  return {
    skill: 'count', kind: 'Counting', q: `How many ${NAMES[k]}?`, say: `How many ${NAMES[k]} can you count?`,
    pic: `<svg viewBox="0 0 252 ${rows * 48 + 8}" style="width:min(100%,300px)">${g}</svg>`,
    ans: String(n), opts: near(n), hint: 'Count one row at a time. Each full row has 5.',
  }
}
