import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SURAHS, ayahKey, isRepeated, memorized, surahByN } from '../src/murojaah/data'
import { MUROJAAH } from '../src/murojaah/questions'
import { QURAN_SKILLS } from '../src/skills'
import type { Question } from '../src/types'

const require = createRequire(import.meta.url)
const source = JSON.parse(readFileSync(require.resolve('quran-json/dist/quran_id.json'), 'utf8'))

/** Ayat per surah in Juz 30 (Hafs, Madinah mushaf). */
const AYAT: Record<number, number> = {
  78: 40, 79: 46, 80: 42, 81: 29, 82: 19, 83: 36, 84: 25, 85: 22, 86: 17, 87: 19, 88: 26, 89: 30, 90: 20, 91: 15, 92: 21,
  93: 11, 94: 8, 95: 8, 96: 19, 97: 5, 98: 8, 99: 8, 100: 11, 101: 11, 102: 8, 103: 3, 104: 9, 105: 5, 106: 4, 107: 7,
  108: 3, 109: 6, 110: 3, 111: 5, 112: 4, 113: 5, 114: 6,
}

/** Find which surah and ayah an Arabic text is. */
const where = (ar: string) => {
  for (const s of SURAHS) { const i = s.verses.findIndex((v) => v.ar === ar); if (i >= 0) return { n: s.n, i: i + 1 } }
  throw new Error('ayah not found: ' + ar)
}

describe('Juz 30 text', () => {
  it('has all 37 surahs and 564 ayat with the right counts', () => {
    expect(SURAHS.map((s) => s.n)).toEqual(Object.keys(AYAT).map(Number))
    for (const s of SURAHS) expect(s.verses.length).toBe(AYAT[s.n])
    expect(SURAHS.reduce((n, s) => n + s.verses.length, 0)).toBe(564)
  })
  it('matches the source exactly (Arabic unchanged, translation only without footnote numbers)', () => {
    for (const s of SURAHS) {
      const src = source.find((x: { id: number }) => x.id === s.n)
      expect(s.ar).toBe(src.name)
      s.verses.forEach((v, i) => {
        expect(v.ar).toBe(src.verses[i].text)
        expect(v.id).toBe(src.verses[i].translation.replace(/(?<=[^\s\d])\d+/g, ''))
        expect(v.id).not.toMatch(/\d/)
      })
    }
  })
  it('makes recitation keys like 112001', () => {
    expect(ayahKey(112, 1)).toBe('112001')
    expect(ayahKey(78, 40)).toBe('078040')
  })
})

const pools = [[112], [108], [103], [114, 113, 112], [78], SURAHS.map((s) => s.n)]

function checkChoices(q: Question) {
  expect(q.opts).toContain(q.ans)
  expect(new Set(q.opts).size).toBe(q.opts!.length)
  if (q.optArabic) {
    expect(q.optAudio).toHaveLength(q.opts!.length)
    q.opts!.forEach((o, k) => {
      const w = where(o)
      // the play button next to each choice plays that same ayah (or an identical one)
      const [n, i] = [+q.optAudio![k].slice(0, 3), +q.optAudio![k].slice(3)]
      expect(surahByN(n).verses[i - 1].ar).toBe(o)
      expect(w).toBeTruthy()
    })
  }
}

describe('murojaah questions', () => {
  for (const ns of pools) {
    const pool = memorized(ns)
    for (const L of [1, 2, 3]) {
      it(`continue the ayah, surahs ${ns.length > 3 ? 'all' : ns.join(',')}, level ${L}`, () => {
        for (let r = 0; r < 150; r++) {
          const q = MUROJAAH.qnext(pool, new Set(), L)
          checkChoices(q)
          expect(isRepeated(q.arabic!)).toBe(false)
          const p = where(q.arabic!)
          expect(ns).toContain(p.n)
          expect(q.ans).toBe(surahByN(p.n).verses[p.i].ar) // really the next ayah
          expect(q.audio).toBe(ayahKey(p.n, p.i))
        }
      })
      it(`guess the surah, surahs ${ns.length > 3 ? 'all' : ns.join(',')}, level ${L}`, () => {
        for (let r = 0; r < 150; r++) {
          const q = MUROJAAH.qsurah(pool, new Set(), L)
          checkChoices(q)
          expect(q.opts!.length).toBe(L === 1 ? 3 : 4)
          const p = where(q.arabic!)
          expect(q.ans).toBe(`Surah ${surahByN(p.n).latin}`)
        }
      })
      it(`which comes first, surahs ${ns.length > 3 ? 'all' : ns.join(',')}, level ${L}`, () => {
        for (let r = 0; r < 1500; r++) {
          const q = MUROJAAH.qorder(pool, new Set(), L)
          checkChoices(q)
          expect(q.opts).toHaveLength(2)
          for (const o of q.opts!) expect(isRepeated(o)).toBe(false)
          const [a, b] = q.opts!.map(where)
          expect(a.n).toBe(b.n)
          expect(where(q.ans).i).toBe(Math.min(a.i, b.i))
        }
      })
      it(`surah facts, surahs ${ns.length > 3 ? 'all' : ns.join(',')}, level ${L}`, () => {
        for (let r = 0; r < 150; r++) {
          const q = MUROJAAH.qfacts(pool, new Set(), L)
          checkChoices(q)
          const s = surahByN(q.surah!)
          if (q.q.startsWith('How many')) expect(+q.ans).toBe(s.verses.length)
          else expect(q.ans).toBe(s.meaning)
        }
      })
    }
  }
})

describe('a murojaah round', () => {
  it('only asks about memorized surahs, never repeats, and has up to 10 questions', async () => {
    const { makeMurojaah, questionKey } = await import('../src/quiz')
    const state = await import('../src/state')
    state.load()
    for (const ns of pools) {
      for (let r = 0; r < 40; r++) {
        const qs = makeMurojaah([], Date.now(), ns)
        expect(qs.length).toBeGreaterThan(0)
        expect(qs.length).toBeLessThanOrEqual(10)
        for (const q of qs) { expect(ns).toContain(q.surah); expect(QURAN_SKILLS).toContain(q.skill) }
        const keys = qs.map(questionKey)
        expect(new Set(keys).size).toBe(keys.length)
      }
    }
    expect(makeMurojaah([], Date.now(), [])).toEqual([])
  })
})
