import type { Question } from '../../types'
import { R } from '../../util'
import { near, type Used } from './shared'

/**
 * Cambridge Primary Mathematics 0096
 *  Level 1 – Stage 1 start: add and subtract within 10, complements of 10 (1Ni.04, 1Ni.05)
 *  Level 2 – Stage 1: add and subtract with answers from 0 to 20, complements of 20 (1Ni.05, 2Ni.03)
 *  Level 3 – Stage 2: add and subtract numbers with up to two digits, no regrouping (2Ni.04)
 */
export function genMath(_used: Used, L: number): Question {
  // missing-number questions: "? + 3 = 10"
  if (L < 3 && R(4) === 0) {
    const total = L === 1 ? 10 : 20
    const b = 1 + R(total - 1), a = total - b
    return {
      skill: 'math', kind: 'Math', q: `? + ${b} = ${total}`,
      say: `What number plus ${b} makes ${total}?`,
      ans: String(a), opts: near(a), hint: `Start at ${b} and count up to ${total}.`,
    }
  }
  let a: number, b: number
  const op: '+' | '−' = R(2) ? '+' : '−'
  if (L === 1) {
    if (op === '+') { a = 1 + R(9); b = 1 + R(10 - a) } else { a = 2 + R(9); b = 1 + R(a - 1) }
  } else if (L === 2) {
    if (op === '+') { a = 2 + R(14); b = 1 + R(20 - a) } else { a = 10 + R(11); b = 1 + R(a - 1) }
  } else {
    // two-digit numbers without regrouping: add/take away the ones and the tens separately
    const t1 = 1 + R(8), o1 = R(10)
    a = 10 * t1 + o1
    const t2 = op === '+' ? R(10 - t1) : R(t1 + 1)
    const o2 = op === '+' ? R(10 - o1) : R(o1 + 1)
    b = 10 * t2 + o2
    if (b === 0) b = op === '+' ? (o1 < 9 ? 1 : 10) : (o1 > 0 ? 1 : 10)
  }
  const ans = op === '+' ? a + b : a - b
  const hint =
    L === 3 ? (op === '+' ? 'Add the ones first, then add the tens.' : 'Take away the ones first, then take away the tens.')
    : op === '+' ? `Start at ${a} and count up ${b} more.`
    : `Start at ${a} and count back ${b}.`
  return {
    skill: 'math', kind: 'Math', q: `${a} ${op} ${b} = ?`,
    say: `${a} ${op === '+' ? 'plus' : 'minus'} ${b}. What is the answer?`,
    ans: String(ans), opts: near(ans), hint,
  }
}
