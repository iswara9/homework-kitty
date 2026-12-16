import { beforeAll, describe, expect, it } from 'vitest'
import { DIALOGUES, SITUATIONS, WORDS_AR, type Topic } from '../src/quiz/arabic'
import { DIALOGUES_EN, SITUATIONS_EN, WORDS_EN } from '../src/quiz/english'
import { genEnglishTalk, genEnglishWord } from '../src/quiz/generators/english'
import { decide, voiceLangOf } from '../src/voice/match'
import * as state from '../src/state'

beforeAll(() => state.load())

describe('how many items each category has (as asked)', () => {
  it('Arabic', () => {
    const want: Record<Topic, number> = { animals: 30, numbers: 30, colours: 40, family: 10, body: 10, things: 30, food: 30, nature: 15, everyday: 20 }
    for (const [t, n] of Object.entries(want)) expect(WORDS_AR.filter((w) => w.topic === t).length, t).toBe(n)
    expect(DIALOGUES).toHaveLength(30)
    expect(SITUATIONS).toHaveLength(15)
  })
  it('English', () => {
    expect(DIALOGUES_EN).toHaveLength(30)
    expect(WORDS_EN).toHaveLength(20)
    expect(SITUATIONS_EN).toHaveLength(20)
  })
})

describe('English lists', () => {
  it('nothing appears twice', () => {
    expect(new Set(WORDS_EN.map((w) => w.en)).size).toBe(WORDS_EN.length)
    expect(new Set(WORDS_EN.map((w) => w.id)).size).toBe(WORDS_EN.length)
    expect(new Set(DIALOGUES_EN.map((d) => d.say)).size).toBe(DIALOGUES_EN.length)
    expect(new Set(DIALOGUES_EN.map((d) => d.id)).size).toBe(DIALOGUES_EN.length)
    expect(new Set(SITUATIONS_EN.map((s) => s.when)).size).toBe(SITUATIONS_EN.length)
  })
  it('Arabic dialogue meanings and situations are unique too', () => {
    expect(new Set(DIALOGUES.map((d) => d.id)).size).toBe(DIALOGUES.length)
    expect(new Set(DIALOGUES.map((d) => d.say.ar)).size).toBe(DIALOGUES.length)
    expect(new Set(SITUATIONS.map((s) => s.when)).size).toBe(SITUATIONS.length)
  })
})

describe('English questions', () => {
  for (const L of [1, 2, 3]) {
    it(`level ${L}: the answer is a choice, choices are different, and saying the answer picks it`, () => {
      for (let i = 0; i < 400; i++) {
        for (const q of [genEnglishWord(new Set(), L), genEnglishTalk(new Set(), L)]) {
          expect(q.opts).toContain(q.ans)
          expect(new Set(q.opts).size).toBe(q.opts!.length)
          expect(q.opts!.length).toBe(L === 1 ? 3 : 4)
          const lang = voiceLangOf(q)!
          expect(lang).toBeTruthy()
          const a = q.opts!.indexOf(q.ans)
          expect(decide([q.ans], q.opts!, a, lang)).toMatchObject({ kind: 'pick', index: a })
        }
      }
    })
  }
  it('an English round has only English questions, no repeats', async () => {
    const { makeEnglish, makeQuiz, questionKey } = await import('../src/quiz')
    for (let r = 0; r < 50; r++) {
      const qs = makeEnglish([], Date.now())
      expect(qs).toHaveLength(10)
      for (const q of qs) expect(['envocab', 'entalk']).toContain(q.skill)
      expect(new Set(qs.map(questionKey)).size).toBe(10)
      for (const q of makeQuiz([], Date.now(), 'homework')) expect(['envocab', 'entalk']).not.toContain(q.skill)
    }
  })
})
