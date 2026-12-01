import { describe, expect, it } from 'vitest'
import { GENERATORS } from '../src/quiz'
import { CLOCK_MINUTES } from '../src/quiz/generators/clock'
import { COUNT_RANGE } from '../src/quiz/generators/count'
import { genMath } from '../src/quiz/generators/math'
import { PATTERN_STEPS, genPattern } from '../src/quiz/generators/pattern'
import { genSentence, isGrammar } from '../src/quiz/generators/sentence'
import { SENTENCES, WORDS } from '../src/quiz/data'
import type { SkillId } from '../src/types'

const RUNS = 400
const levels = [1, 2, 3]

describe('every question type', () => {
  for (const id of Object.keys(GENERATORS) as SkillId[]) {
    for (const L of levels) {
      it(`${id} level ${L}: the right answer is one of the choices, choices are different`, () => {
        for (let i = 0; i < RUNS; i++) {
          const q = GENERATORS[id](new Set(), L)
          expect(q.skill).toBe(id)
          expect(q.hint.length).toBeGreaterThan(0)
          expect(q.say.length).toBeGreaterThan(0)
          if (q.spell) {
            expect([...q.letters!].sort().join('')).toBe([...q.ans].sort().join(''))
          } else {
            expect(q.opts).toContain(q.ans)
            expect(new Set(q.opts).size).toBe(q.opts!.length)
            expect(q.opts!.length).toBe((id === 'opp' || id === 'rhyme') && L === 1 ? 3 : 4)
          }
        }
      })
    }
  }
})

describe('levels', () => {
  const parse = (q: string) => q.match(/(\d+) ([+−]) (\d+)/)!.slice(1)
  it('math stays within 10, then 20, then 50 + tens, and never goes below 0', () => {
    const max = [10, 20, 90]
    for (const L of levels) for (let i = 0; i < RUNS; i++) {
      const q = genMath(new Set(), L)
      const [a, , b] = parse(q.q)
      expect(+q.ans).toBeGreaterThanOrEqual(0)
      expect(+q.ans).toBeLessThanOrEqual(max[L - 1])
      if (L < 3) expect(Math.max(+a, +b)).toBeLessThanOrEqual(max[L - 1])
      for (const o of q.opts!) expect(+o).toBeGreaterThanOrEqual(0)
    }
  })
  it('counting uses the right range for each level', () => {
    for (const L of levels) for (let i = 0; i < RUNS; i++) {
      const n = +GENERATORS.count(new Set(), L).ans
      expect(n).toBeGreaterThanOrEqual(COUNT_RANGE[L - 1][0])
      expect(n).toBeLessThanOrEqual(COUNT_RANGE[L - 1][1])
    }
  })
  it('clock uses o’clock, then half past, then quarters', () => {
    for (const L of levels) for (let i = 0; i < RUNS; i++) {
      const m = +GENERATORS.clock(new Set(), L).ans.split(':')[1]
      expect(CLOCK_MINUTES[L - 1]).toContain(m)
    }
  })
  it('patterns never use negative numbers', () => {
    for (const L of levels) for (let i = 0; i < RUNS; i++) {
      const q = genPattern(new Set(), L)
      for (const v of q.q.split(', ')) if (v !== '__') expect(+v).toBeGreaterThanOrEqual(0)
      expect(PATTERN_STEPS[L - 1].length).toBeGreaterThan(0)
    }
  })
  it('level 1 sentences skip the grammar ones', () => {
    for (let i = 0; i < RUNS; i++) {
      const q = genSentence(new Set(), 1)
      expect(isGrammar(SENTENCES.find((s) => s.text === q.q)!)).toBe(false)
    }
  })
  it('word puzzles use 3, 4, then 5+ letter words', () => {
    for (const L of levels) for (let i = 0; i < 100; i++) {
      const n = GENERATORS.spell(new Set(), L).ans.length
      expect(L === 1 ? n === 3 : L === 2 ? n === 4 : n >= 5).toBe(true)
    }
  })
})

describe('questions.json', () => {
  it('has clues for every word and 3 wrong answers for every sentence', () => {
    for (const w of WORDS) { expect(w.word).toMatch(/^[a-z]+$/); expect(w.clue.length).toBeGreaterThan(3) }
    for (const s of SENTENCES) {
      expect(s.text).toContain('___')
      expect(s.wrong).toHaveLength(3)
      expect(s.wrong).not.toContain(s.answer)
    }
  })
})

describe('a round', () => {
  it('has the configured number of questions, with no repeated question', async () => {
    const { makeQuiz, questionKey } = await import('../src/quiz')
    const { CFG } = await import('../src/config')
    const state = await import('../src/state')
    state.load()
    for (let i = 0; i < 200; i++) {
      const qs = makeQuiz([], Date.now())
      expect(qs).toHaveLength(CFG.QUESTIONS)
      const keys = qs.map(questionKey)
      expect(new Set(keys).size).toBe(keys.length)
    }
  })
})
