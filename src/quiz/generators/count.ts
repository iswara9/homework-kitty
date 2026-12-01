import type { Question } from '../../types'
import { R, pick } from '../../util'
import { near, type Used } from './shared'

const ITEMS = {
  apple: '<circle r="15" fill="#e63946"/><path d="M0-14q3-8 9-9" stroke="#6b4226" stroke-width="3" fill="none"/><ellipse cx="7" cy="-18" rx="6" ry="3" fill="#3aa864"/><circle cx="-5" cy="-5" r="4" fill="#fff" opacity=".45"/>',
  star: '<path d="M0-17l5 10 11 1.6-8 7.8 2 11L0 8.2-10 13.4l2-11-8-7.8 11-1.6z" fill="#f2b632" stroke="#c98d12" stroke-width="1.5"/>',
  fish: '<ellipse rx="15" ry="10" fill="#f4a259"/><path d="M12 0l10-9v18z" fill="#e07f30"/><circle cx="-7" cy="-2" r="2.5" fill="#2b1d14"/>',
}
const NAMES = { apple: 'apples', star: 'stars', fish: 'fish' }
/** How many items per level. */
export const COUNT_RANGE: [number, number][] = [[3, 10], [6, 15], [11, 20]]

export function genCount(_used: Used, L: number): Question {
  const k = pick(Object.keys(ITEMS) as (keyof typeof ITEMS)[])
  const [lo, hi] = COUNT_RANGE[L - 1]
  const n = lo + R(hi - lo + 1), cols = 5, rows = Math.ceil(n / cols)
  let g = ''
  for (let i = 0; i < n; i++) g += `<g transform="translate(${30 + (i % cols) * 48} ${28 + Math.floor(i / cols) * 48})">${ITEMS[k]}</g>`
  return {
    skill: 'count', kind: 'Counting', q: `How many ${NAMES[k]}?`, say: `How many ${NAMES[k]} can you count?`,
    pic: `<svg viewBox="0 0 252 ${rows * 48 + 8}" style="width:min(100%,300px)">${g}</svg>`,
    ans: String(n), opts: near(n), hint: 'Count one row at a time. Each full row has 5.',
  }
}
