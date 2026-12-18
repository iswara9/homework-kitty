import { describe, expect, it } from 'vitest'
import { decide, distance, MAX_CHARS, normalize, score, similarity, voiceLangOf } from '../src/voice/match'
import { cleanSettings } from '../src/state'
import { DEFAULT_SETTINGS } from '../src/config'
import { genArabicTalk } from '../src/quiz/generators/arabic'
import { genSentence } from '../src/quiz/generators/sentence'

describe('normalize', () => {
  it('removes harakat and makes letter forms the same', () => {
    expect(normalize('وَعَلَيْكُمُ السَّلَامُ', 'ar')).toBe('وعليكم السلام')
    expect(normalize('بِسْمِ اللّٰهِ', 'ar')).toBe('بسم الله')
    expect(normalize('إِلَى مَدْرَسَةٍ', 'ar')).toBe(normalize('الي مدرسه', 'ar'))
  })
  it('lower-cases English and drops punctuation', () => {
    expect(normalize("  The CAT's   big! ", 'en')).toBe('the cat s big')
  })
  it('reads small numbers as words in English', () => {
    expect(normalize('Two plus 2 is 4', 'en')).toBe('two plus two is four')
  })
  it('cuts very long speech', () => {
    expect(normalize('a'.repeat(5000), 'en').length).toBe(MAX_CHARS)
  })
  it('never keeps markup characters', () => {
    expect(normalize('<img src=x onerror=alert(1)>', 'en')).not.toMatch(/[<>()=]/)
  })
})

describe('similarity', () => {
  it('measures edits', () => {
    expect(distance('kitten', 'sitting')).toBe(3)
    expect(similarity('cat', 'cat')).toBe(1)
    expect(similarity('cat', '')).toBe(0)
  })
  it('finds the choice inside a longer sentence', () => {
    expect(score('the cat is big', 'big')).toBeGreaterThan(0.95)
  })
})

describe('decide', () => {
  const opts = ['cat', 'cats', 'dog']
  it('picks a clear choice, right or wrong', () => {
    expect(decide(['cats'], opts, 0, 'en')).toMatchObject({ kind: 'pick', index: 1 })
    expect(decide(['I think cat'], opts, 0, 'en')).toMatchObject({ kind: 'pick', index: 0 })
    expect(decide(['Dog.'], opts, 0, 'en')).toMatchObject({ kind: 'pick', index: 2 })
  })
  it('uses the other guesses from the speech service', () => {
    expect(decide(['dug', 'dog'], opts, 2, 'en')).toMatchObject({ kind: 'pick', index: 2 })
  })
  it('asks again when close to the right answer but under 75%', () => {
    expect(decide(['elefan'], ['elephant', 'tiger', 'mouse'], 0, 'en').kind).toBe('almost')
  })
  it('is unclear for unrelated speech or nothing', () => {
    expect(decide(['banana'], opts, 0, 'en').kind).toBe('unclear')
    expect(decide([], opts, 0, 'en').kind).toBe('unclear')
    expect(decide(['cat'], [], 0, 'en').kind).toBe('unclear')
  })
  it('matches Arabic speech without harakat', () => {
    const o = ['وَعَلَيْكُمُ السَّلَامُ', 'صَبَاحُ النُّورِ', 'بِخَيْرٍ، وَالْحَمْدُ لِلّٰهِ']
    expect(decide(['وعليكم السلام'], o, 0, 'ar')).toMatchObject({ kind: 'pick', index: 0 })
    expect(decide(['بخير والحمد لله'], o, 0, 'ar')).toMatchObject({ kind: 'pick', index: 2 })
    expect(decide(['النور'], o, 1, 'ar').kind).toBe('almost')
  })
  it('stays fast on very long input', () => {
    const t = Date.now()
    decide(Array(50).fill('word '.repeat(2000)), ['a b c', 'd e f'], 0, 'en')
    expect(Date.now() - t).toBeLessThan(1000)
  })
  it('every Arabic talk question can be decided by saying its answer', () => {
    for (let i = 0; i < 200; i++) {
      const q = genArabicTalk(new Set(), 1 + (i % 3))
      const lang = voiceLangOf(q)!
      expect(lang).toBeTruthy()
      expect(decide([q.ans], q.opts!, q.opts!.indexOf(q.ans), lang)).toMatchObject({ kind: 'pick', index: q.opts!.indexOf(q.ans) })
    }
  })
  it('every sentence question can be decided by saying its answer', () => {
    for (let i = 0; i < 300; i++) {
      const q = genSentence(new Set(), 1 + (i % 3))
      expect(voiceLangOf(q)).toBe('en')
      expect(decide([q.ans], q.opts!, q.opts!.indexOf(q.ans), 'en')).toMatchObject({ kind: 'pick', index: q.opts!.indexOf(q.ans) })
    }
  })
})

describe('settings from a progress code are checked', () => {
  it('drops bad values', () => {
    const s = cleanSettings({ rounds: 999, bed: '<b>', voice: 'yes', surahs: [112, 112, 5, '<x>'], gender: 'x', ayatMinutes: 7, voiceAnswers: 1 })
    expect(s).toEqual({ ...DEFAULT_SETTINGS, surahs: [112] })
  })
  it('keeps good values', () => {
    const good = { ...DEFAULT_SETTINGS, limits: { homework: 20, murojaah: 0, arabic: 20, english: 5 }, surahs: [114, 113], gender: 'boy' as const, voiceAnswers: false }
    expect(cleanSettings(good)).toEqual(good)
    expect(cleanSettings(null)).toEqual(DEFAULT_SETTINGS)
  })
})

describe('hearing the cat’s name', () => {
  it('matches the ways a speech service may write "Mochi"', async () => {
    const { heardName } = await import('../src/voice/match')
    for (const h of ['Mochi', 'mochi!', 'Moci', 'Motchi', 'Mochee', 'Moji', 'mochy', 'hey Mochi come here', 'Mochi, sini!'])
      expect(heardName([h], 'Mochi'), h).toBe(true)
    for (const h of ['banana', 'hello', 'good morning', 'Mama'])
      expect(heardName([h], 'Mochi'), h).toBe(false)
    expect(heardName(['loona'], 'Luna')).toBe(true)
    expect(heardName(['nothing here', 'Luna'], 'Luna')).toBe(true)
    expect(heardName(['Si Putih'], 'Si Putih')).toBe(true)
  })
})
