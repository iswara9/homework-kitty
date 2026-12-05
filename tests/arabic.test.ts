import { beforeAll, describe, expect, it } from 'vitest'
import { DIALOGUES, SITUATIONS, WORDS_AR, form, type Phrase } from '../src/quiz/arabic'
import { genArabicTalk, genArabicWord } from '../src/quiz/generators/arabic'
import * as state from '../src/state'

const HARAKAT = /[ً-ْ]/
const ARABIC_ONLY = /^[؀-ۿ\s،؟]+$/

beforeAll(() => state.load())

describe('Arabic word list', () => {
  it('every word is Arabic with harakat, has a Latin spelling and a meaning, and appears once', () => {
    for (const w of WORDS_AR) {
      expect(w.ar).toMatch(ARABIC_ONLY)
      expect(w.ar).toMatch(HARAKAT)
      expect(w.latin).toMatch(/^[a-z' -]+$/)
      expect(w.id.length).toBeGreaterThan(1)
      expect(w.en.length).toBeGreaterThan(1)
    }
    expect(new Set(WORDS_AR.map((w) => w.ar)).size).toBe(WORDS_AR.length)
    expect(new Set(WORDS_AR.map((w) => w.en)).size).toBe(WORDS_AR.length)
  })
  it('every phrase is Arabic with harakat, and girl/boy forms differ where given', () => {
    const phrases: Phrase[] = [...DIALOGUES.flatMap((d) => [d.say, d.reply]), ...SITUATIONS.map((s) => s.phrase)]
    for (const p of phrases) {
      for (const f of [form(p, 'girl'), form(p, 'boy')]) {
        expect(f.ar).toMatch(ARABIC_ONLY)
        expect(f.ar).toMatch(HARAKAT)
        expect(f.latin.length).toBeGreaterThan(1)
      }
      if (p.f) expect(p.f.ar).not.toBe(p.ar)
    }
  })
})

describe('Arabic questions', () => {
  for (const L of [1, 2, 3]) {
    it(`words, level ${L}: the answer is a choice, choices are different`, () => {
      for (let i = 0; i < 400; i++) {
        const q = genArabicWord(new Set(), L)
        expect(q.opts).toContain(q.ans)
        expect(new Set(q.opts).size).toBe(q.opts!.length)
        expect(q.opts!.length).toBe(L === 1 ? 3 : 4)
        if (q.optArabic) expect(q.optLatin).toHaveLength(q.opts!.length)
        else expect(WORDS_AR.some((w) => w.ar === q.arabic && `${w.id} (${w.en})` === q.ans)).toBe(true)
      }
    })
    it(`talk, level ${L}: the answer is a choice, choices are different`, () => {
      for (let i = 0; i < 400; i++) {
        const q = genArabicTalk(new Set(), L)
        expect(q.opts).toContain(q.ans)
        expect(new Set(q.opts).size).toBe(q.opts!.length)
        expect(q.opts!.length).toBe(L === 1 ? 3 : 4)
      }
    })
  }
  it('uses the girl or boy form from the Grown-ups setting', () => {
    const sorry = (g: 'girl' | 'boy') => {
      state.S.set.gender = g
      for (let i = 0; i < 2000; i++) {
        const q = genArabicTalk(new Set(), 1)
        if (q.q.includes('bump into')) return q.ans
      }
      throw new Error('question not generated')
    }
    expect(sorry('girl')).toBe('آسِفَةٌ')
    expect(sorry('boy')).toBe('آسِفٌ')
  })
})

describe('Arabic round', () => {
  it('has only Arabic questions, no repeats, and is kept out of homework', async () => {
    const { makeArabic, makeQuiz, questionKey } = await import('../src/quiz')
    for (let r = 0; r < 100; r++) {
      const qs = makeArabic([], Date.now())
      expect(qs).toHaveLength(10)
      for (const q of qs) expect(['arvocab', 'arconv']).toContain(q.skill)
      expect(new Set(qs.map(questionKey)).size).toBe(10)
      for (const q of makeQuiz([], Date.now(), 'homework')) expect(['arvocab', 'arconv']).not.toContain(q.skill)
    }
  })
})
