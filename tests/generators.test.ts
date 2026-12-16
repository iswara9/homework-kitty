import { describe, expect, it } from 'vitest'
import { GENERATORS } from '../src/quiz'
import { CLOCK_MINUTES } from '../src/quiz/generators/clock'
import { COUNT_RANGE } from '../src/quiz/generators/count'
import { genMath } from '../src/quiz/generators/math'
import { PATTERN_MAX, PATTERN_STEPS, genPattern } from '../src/quiz/generators/pattern'
import { genSentence, isGrammar } from '../src/quiz/generators/sentence'
import { SENTENCES, WORDS } from '../src/quiz/data'
import type { HomeworkSkill } from '../src/types'

const RUNS = 400
const levels = [1, 2, 3]

const THINKING: HomeworkSkill[] = ['logic', 'spatial', 'create', 'critical']

describe('every question type', () => {
  for (const id of Object.keys(GENERATORS) as HomeworkSkill[]) {
    for (const L of levels) {
      it(`${id} level ${L}: the right answer is one of the choices, choices are different`, () => {
        for (let i = 0; i < RUNS; i++) {
          const q = GENERATORS[id](new Set(), L)
          expect(q.skill).toBe(id)
          expect(q.hint.length).toBeGreaterThan(0)
          expect(q.say.length).toBeGreaterThan(0)
          if (q.tap) {
            expect(q.pic).toContain('data-hit="ok"')
            expect(q.ans.length).toBeGreaterThan(3)
          } else if (q.spell) {
            expect([...q.letters!].sort().join('')).toBe([...q.ans].sort().join(''))
          } else {
            expect(q.opts).toContain(q.ans)
            expect(new Set(q.opts).size).toBe(q.opts!.length)
            if (THINKING.includes(id)) {
              // true/not true has 2 choices; easy levels 3; harder levels up to 4
              expect(q.opts!.length).toBeGreaterThanOrEqual(2)
              expect(q.opts!.length).toBeLessThanOrEqual(L === 1 ? 3 : 4)
            } else expect(q.opts!.length).toBe(['opp', 'rhyme'].includes(id) && L === 1 ? 3 : 4)
            for (const ok of q.oks ?? []) expect(q.opts).toContain(ok)
          }
        }
      })
    }
  }
})

describe('levels', () => {
  const parse = (q: string) => q.match(/(\d+) ([+−]) (\d+)/)!.slice(1)
  it('math follows Cambridge Stage 1–2: within 10, within 20, then two digits with no regrouping', () => {
    for (const L of levels) for (let i = 0; i < RUNS; i++) {
      const q = genMath(new Set(), L)
      expect(+q.ans).toBeGreaterThanOrEqual(0)
      for (const o of q.opts!) expect(+o).toBeGreaterThanOrEqual(0)
      const missing = q.q.match(/^\? \+ (\d+) = (\d+)$/)
      if (missing) {
        expect(L).toBeLessThan(3)
        expect(+q.ans + +missing[1]).toBe(+missing[2])
        expect(+missing[2]).toBe(L === 1 ? 10 : 20)
        continue
      }
      const [a, op, b] = parse(q.q)
      if (L < 3) {
        expect(+q.ans).toBeLessThanOrEqual(L === 1 ? 10 : 20)
        expect(Math.max(+a, +b)).toBeLessThanOrEqual(L === 1 ? 10 : 20)
      } else {
        expect(+q.ans).toBeLessThanOrEqual(99)
        const ones = (n: string) => +n % 10, tens = (n: string) => Math.floor(+n / 10)
        if (op === '+') { expect(ones(a) + ones(b)).toBeLessThan(10); expect(tens(a) + tens(b)).toBeLessThan(10) }
        else { expect(ones(a)).toBeGreaterThanOrEqual(ones(b)); expect(tens(a)).toBeGreaterThanOrEqual(tens(b)) }
      }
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
  it('patterns count in 1s, 2s, 5s and 10s within 0–20 (level 1) or 0–100', () => {
    for (const L of levels) for (let i = 0; i < RUNS; i++) {
      const q = genPattern(new Set(), L)
      const nums = q.q.split(', ').map((v) => (v === '__' ? +q.ans : +v))
      const step = nums[1] - nums[0]
      expect(PATTERN_STEPS[L - 1]).toContain(step)
      expect([1, 2, 5, 10]).toContain(Math.abs(step))
      for (let k = 1; k < 5; k++) expect(nums[k] - nums[k - 1]).toBe(step)
      for (const v of nums) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(PATTERN_MAX[L - 1]) }
    }
  })
  it('level 1 sentences skip the grammar ones', () => {
    for (let i = 0; i < RUNS; i++) {
      const q = genSentence(new Set(), 1)
      expect(isGrammar(SENTENCES.find((s) => s.text === q.q)!)).toBe(false)
    }
  })
  it('level 1 rhymes share a spelling pattern (rock, clock)', () => {
    for (let i = 0; i < RUNS; i++) {
      const q = GENERATORS.rhyme(new Set(), 1)
      const w = q.q.replace('Which word rhymes with ', '').replace('?', '')
      expect(q.ans.slice(-2)).toBe(w.slice(-2))
    }
  })
  it('sentences stay within Stage 1–2 grammar (no irregular past tense)', () => {
    expect(SENTENCES.some((s) => s.answer === 'went')).toBe(false)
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

describe('every homework type shows up', () => {
  it('two rounds in a row cover all types', async () => {
    const { makeQuiz, GENERATORS } = await import('../src/quiz')
    const { S } = await import('../src/state')
    S.hwNext = []
    for (let r = 0; r < 50; r++) {
      const seen = new Set([...makeQuiz([], Date.now()), ...makeQuiz([], Date.now())].map((q) => q.skill))
      expect(seen.size).toBe(Object.keys(GENERATORS).length)
    }
  })
})
