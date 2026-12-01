import type { Question } from '../../types'
import { R, pick } from '../../util'
import { near, type Used } from './shared'

/**
 * Cambridge Primary Mathematics 0096
 *  Level 1 – Stage 1: count on in ones and twos, back in ones, from 0 to 20 (1Nc.04)
 *  Level 2 – Stage 2: count on in twos, fives and tens, from 0 to 100 (2Nc.04, 2Nc.06)
 *  Level 3 – Stage 2: count on and back in ones, twos, fives and tens, from 0 to 100 (2Nc.04, 2Nc.06)
 */
export const PATTERN_STEPS = [[1, 2, -1], [2, 5, 10], [-1, -2, -5, -10, 2, 5, 10]]
export const PATTERN_MAX = [20, 100, 100]

export function genPattern(_used: Used, L: number): Question {
  const step = pick(PATTERN_STEPS[L - 1]), max = PATTERN_MAX[L - 1], span = 4 * Math.abs(step)
  // start on a multiple of the step for 5s and 10s, like counting on a number line
  const unit = Math.abs(step) >= 5 ? Math.abs(step) : 1
  const room = Math.floor((max - span) / unit)
  const start = step > 0 ? unit * R(room + 1) : span + unit * R(room + 1)
  const seq = [0, 1, 2, 3, 4].map((i) => start + i * step)
  const miss = L === 1 || R(2) ? 4 : 1 + R(3)
  return {
    skill: 'pattern', kind: 'What comes next?',
    q: seq.map((v, i) => (i === miss ? '__' : v)).join(', '),
    say: seq.map((v, i) => (i === miss ? 'blank' : v)).join(', ') + '. What number goes in the blank?',
    ans: String(seq[miss]), opts: near(seq[miss]),
    hint: step > 0 ? `Count on in ${step === 1 ? 'ones' : step + 's'}: each number goes up by ${step}.` : `Count back in ${step === -1 ? 'ones' : -step + 's'}: each number goes down by ${-step}.`,
  }
}
