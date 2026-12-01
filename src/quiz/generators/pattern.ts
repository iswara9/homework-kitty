import type { Question } from '../../types'
import { R, pick } from '../../util'
import { near, type Used } from './shared'

/** Steps per level: count by 1s/2s, then 2s/5s/10s, then also backwards and by 3s. */
export const PATTERN_STEPS = [[1, 2], [2, 5, 10], [-1, -2, 3, 5, 10, -5]]

export function genPattern(_used: Used, L: number): Question {
  const step = pick(PATTERN_STEPS[L - 1])
  const start =
    step === 10 ? 10 * R(5) : step === 5 ? 5 * R(8) : step === -5 ? 25 + 5 * R(6) : step < 0 ? 10 + R(12) : R(15)
  const seq = [0, 1, 2, 3, 4].map((i) => start + i * step)
  const miss = L === 1 || R(2) ? 4 : 1 + R(3)
  return {
    skill: 'pattern', kind: 'What comes next?',
    q: seq.map((v, i) => (i === miss ? '__' : v)).join(', '),
    say: seq.map((v, i) => (i === miss ? 'blank' : v)).join(', ') + '. What number goes in the blank?',
    ans: String(seq[miss]), opts: near(seq[miss]),
    hint: step > 0 ? `Each number goes up by ${step}.` : `Each number goes down by ${-step}.`,
  }
}
