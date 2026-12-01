import type { Question } from '../../types'
import { R } from '../../util'
import { near, type Used } from './shared'

/** Level 1: within 10. Level 2: within 20. Level 3: up to 50, and adding tens. */
export function genMath(_used: Used, L: number): Question {
  let a: number, b: number, op: '+' | '−' = R(2) ? '+' : '−'
  if (L === 1) {
    if (op === '+') { a = 1 + R(9); b = 1 + R(10 - a) } else { a = 2 + R(9); b = 1 + R(a - 1) }
  } else if (L === 2) {
    if (op === '+') { a = 2 + R(14); b = 1 + R(20 - a) } else { a = 10 + R(11); b = 1 + R(a - 1) }
  } else if (R(3) === 0) {
    op = '+'; a = 10 * (1 + R(5)); b = 10 * (1 + R(4))
  } else if (op === '+') { a = 10 + R(40); b = 2 + R(8) } else { a = 20 + R(30); b = 2 + R(8) }
  const ans = op === '+' ? a + b : a - b
  const hint =
    L === 3 && a % 10 === 0 && b % 10 === 0 ? `Think in tens: ${a / 10} tens and ${b / 10} more tens.`
    : op === '+' ? `Start at ${a} and count up ${b} more.`
    : `Start at ${a} and count back ${b}.`
  return {
    skill: 'math', kind: 'Math', q: `${a} ${op} ${b} = ?`,
    say: `${a} ${op === '+' ? 'plus' : 'minus'} ${b}. What is the answer?`,
    ans: String(ans), opts: near(ans), hint,
  }
}
