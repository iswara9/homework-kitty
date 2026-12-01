import type { Question } from '../../types'
import { R, pick, shuf } from '../../util'
import type { Used } from './shared'

/** Minutes used per level: o'clock, then half past, then quarters. */
export const CLOCK_MINUTES = [[0], [0, 30], [0, 15, 30, 45]]

export function clockSvg(h: number, m: number): string {
  const ha = ((h % 12) + m / 60) * 30, ma = m * 6
  let nums = ''
  for (let i = 1; i <= 12; i++) {
    const a = (i * Math.PI) / 6
    nums += `<text x="${(Math.sin(a) * 64).toFixed(1)}" y="${(-Math.cos(a) * 64 + 6).toFixed(1)}" text-anchor="middle" font-size="17" font-weight="700" fill="#3b2a20">${i}</text>`
  }
  return `<svg viewBox="-90 -90 180 180" style="width:min(60vw,190px)"><circle r="84" fill="#fff" stroke="#1f9e8f" stroke-width="8"/>${nums}
 <line y2="-40" stroke="#3b2a20" stroke-width="7" stroke-linecap="round" transform="rotate(${ha})"/><line y2="-62" stroke="#e76f51" stroke-width="4" stroke-linecap="round" transform="rotate(${ma})"/><circle r="6" fill="#3b2a20"/></svg>`
}

export function genClock(_used: Used, L: number): Question {
  const h = 1 + R(12), m = pick(CLOCK_MINUTES[L - 1])
  const f = (h: number, m: number) => h + ':' + String(m).padStart(2, '0')
  const hh = (x: number) => ((x + 11) % 12) + 1
  const ans = f(h, m), s = new Set([ans])
  const cand = shuf(
    L === 1
      ? [f(hh(h + 1), 0), f(hh(h - 1), 0), f(hh(h + 2), 0), f(h, 30)]
      : [f(h, (m + 30) % 60), f(hh(h + 1), m), f(hh(h - 1), m), f(h, (m + 15) % 60), f(hh(h + 2), m)],
  )
  for (const c of cand) if (s.size < 4) s.add(c)
  const hint =
    m === 0 ? 'The long red hand points to 12, so it is o’clock. The short hand shows the hour.'
    : m === 30 ? 'The long red hand points to 6, so it is half past. The short hand is just past the hour.'
    : 'Count by fives around the clock to the long red hand: 5, 10, 15…'
  return { skill: 'clock', kind: 'Telling time', q: 'What time is it?', say: 'What time does the clock show?', pic: clockSvg(h, m), ans, opts: shuf([...s]), hint }
}
