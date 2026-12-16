import { beforeEach, describe, expect, it } from 'vitest'
import { makeEnglish, makeQuiz, questionKey, makeArabic } from '../src/quiz'
import { S, load } from '../src/state'

const day = (d: number, h = 9) => new Date(2026, 11, d, h).getTime()

describe('a question comes back only the next day', () => {
  beforeEach(() => { load(); S.seen = { day: '', used: [], qs: [] }; S.hwNext = [] })
  it('homework: no question repeats across 4 rounds on the same day', () => {
    const keys = [0, 1, 2, 3].flatMap((i) => makeQuiz([], day(17, 9 + i)).map(questionKey))
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('English and Arabic: no repeats across 3 rounds on the same day', () => {
    for (const make of [makeEnglish, makeArabic]) {
      const keys = [0, 1, 2].flatMap((i) => make([], day(17, 9 + i)).map(questionKey))
      expect(new Set(keys).size).toBe(keys.length)
    }
  })
  it('after every question of a type was asked, it starts fresh (rounds stay full)', () => {
    for (let i = 0; i < 25; i++) expect(makeEnglish([], day(17, 10))).toHaveLength(10)
  })
  it('the next day the memory is cleared', () => {
    makeQuiz([], day(17))
    expect(S.seen.qs.length).toBeGreaterThan(0)
    makeQuiz([], day(18))
    expect(S.seen.day).not.toBe('')
    expect(S.seen.qs.length).toBe(10)
  })
})
