import { R, pick, shuf } from '../../util'
import { WORDS, type Word } from '../data'

/** Questions already used in this round (so the same one doesn't appear twice). */
export type Used = Set<string>

/** The right number plus 3 nearby wrong numbers, shuffled. Never negative. */
export function near(ans: number): string[] {
  const s = new Set([ans])
  while (s.size < 4) {
    const d = ans + (R(2) ? 1 : -1) * (1 + R(4))
    if (d >= 0) s.add(d)
  }
  return shuf([...s].map(String))
}

/** Pick an item not used yet this round (gives up after a few tries if the pool is small). */
export function pickNew<T>(pool: readonly T[], used: Used, key: (x: T) => string): T {
  let x: T, g = 0
  do { x = pick(pool) } while (used.has(key(x)) && g++ < 60)
  used.add(key(x))
  return x
}

/** Words for a level: 3 letters, 4 letters, then 5 or more. */
export const wordsForLevel = (L: number): Word[] =>
  WORDS.filter((w) => (L === 1 ? w.word.length === 3 : L === 2 ? w.word.length === 4 : w.word.length >= 5))
