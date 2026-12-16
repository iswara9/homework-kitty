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

/** Pick an item not asked yet today. When every item in the pool has been asked, the pool starts fresh. */
export function pickNew<T>(pool: readonly T[], used: Used, key: (x: T) => string): T {
  let fresh = pool.filter((x) => !used.has(key(x)))
  if (!fresh.length) {
    for (const x of pool) used.delete(key(x))
    fresh = pool.slice()
  }
  const x = pick(fresh)
  used.add(key(x))
  return x
}

/** Words for a level: 3 letters, 4 letters, then 5 or more. */
export const wordsForLevel = (L: number): Word[] =>
  WORDS.filter((w) => (L === 1 ? w.word.length === 3 : L === 2 ? w.word.length === 4 : w.word.length >= 5))
