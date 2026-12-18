/**
 * Compare what the child said with the answer choices.
 * Pure functions with no browser APIs, so they are easy to test.
 *
 * The speech service returns plain text without harakat, so Arabic is compared on its letters only
 * (harakat, Quran marks and tatweel removed; alif, ya, ta marbuta and hamza forms made the same).
 */
import type { Question, SkillId } from '../types'

export type VoiceLang = 'en' | 'ar' | 'id'

/** Question types that can be answered by speaking. */
export const VOICE_SKILLS: ReadonlySet<SkillId> = new Set<SkillId>(['sent', 'arconv', 'envocab', 'entalk', 'logic', 'create', 'critical'])

/** Which language the child would speak for this question, or null when it can't be answered by voice. */
export function voiceLangOf(q: Question): VoiceLang | null {
  if (!q.opts?.length || q.spell || !VOICE_SKILLS.has(q.skill)) return null
  if (q.optArabic) return 'ar'
  // choices in Bahasa Indonesia (Arabic talk meanings, English meanings)
  return q.skill === 'arconv' || q.label?.includes('Bahasa Indonesia') ? 'id' : 'en'
}

/** Longest text we compare. Longer speech is cut, which keeps the comparison fast on any input. */
export const MAX_CHARS = 200
/** At least this similar (75%) counts as saying that choice. */
export const PASS = 0.75
/** At least this similar to the right answer, but below PASS: "So close, say it again". */
export const ALMOST = 0.5
/** Most alternatives the speech service gives that we look at. */
export const MAX_ALTERNATIVES = 5

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']

const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g

export function normalize(s: string, lang: VoiceLang): string {
  let t = String(s).slice(0, MAX_CHARS).normalize('NFC').toLowerCase()
  if (lang === 'ar') {
    t = t.replace(ARABIC_MARKS, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '').replace(/ک/g, 'ك')
      .replace(/[^\u0621-\u064A\s]/g, ' ')
  } else {
    t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ')
    // the speech service may write "4" where the choice says "four"
    if (lang === 'en') t = t.replace(/\b\d{1,2}\b/g, (d) => NUMBER_WORDS[+d] ?? d)
  }
  return t.replace(/\s+/g, ' ').trim()
}

/** Edit distance (insert, delete, replace one letter), two rows of memory. */
export function distance(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  let cur = new Array<number>(b.length + 1)
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    ;[prev, cur] = [cur, prev]
  }
  return prev[b.length]
}

/** 1 = the same, 0 = nothing alike. Both texts should already be normalized. */
export function similarity(a: string, b: string): number {
  if (!a && !b) return 1
  if (!a || !b) return 0
  return 1 - distance(a, b) / Math.max(a.length, b.length)
}

/**
 * How well the speech matches one choice: the whole speech, or any group of words about as long
 * as the choice (so "the cat is big" still matches the choice "big").
 */
export function score(heard: string, option: string): number {
  if (!heard || !option) return 0
  let best = similarity(heard, option)
  const words = heard.split(' ')
  const n = option.split(' ').length
  for (let size = Math.max(1, n - 1); size <= n + 1; size++) {
    if (size >= words.length) break
    for (let i = 0; i + size <= words.length; i++) {
      // a little less than a whole match, so "thank you so much" picks that choice over "thank you"
      best = Math.max(best, 0.98 * similarity(words.slice(i, i + size).join(' '), option))
    }
  }
  return best
}

export type Verdict =
  | { kind: 'pick'; index: number; score: number }
  | { kind: 'almost'; score: number }
  | { kind: 'unclear' }

/**
 * Decide what the child said.
 *  - pick: one choice is at least 75% similar and clearly closer than the others (right or wrong)
 *  - almost: no clear choice, but the speech is at least 50% like the right answer
 *  - unclear: anything else
 */
export function decide(heard: readonly string[], options: readonly string[], answer: number, lang: VoiceLang): Verdict {
  const hs = heard.slice(0, MAX_ALTERNATIVES).map((h) => normalize(h, lang)).filter(Boolean)
  if (!hs.length || !options.length) return { kind: 'unclear' }
  const sc = options.map((o) => {
    const opt = normalize(o, lang)
    return Math.max(0, ...hs.map((h) => score(h, opt)))
  })
  let best = 0
  sc.forEach((v, i) => { if (v > sc[best]) best = i })
  const second = Math.max(0, ...sc.filter((_, i) => i !== best))
  const clear = sc[best] - second >= 0.1 || (sc[best] === 1 && second < 1)
  if (sc[best] >= PASS && clear) return { kind: 'pick', index: best, score: sc[best] }
  if (answer >= 0 && answer < sc.length && sc[answer] >= ALMOST) return { kind: 'almost', score: sc[answer] }
  return { kind: 'unclear' }
}

/** A rough "sounds like" form, so "Mochi", "Moci", "Motchi" and "Mochee" all match:
 *  letters only, ch/tch/j/sh/c/k/q made the same, ee/ie/y at the end read as i, doubled letters once. */
export function soundsLike(t: string): string {
  return normalize(t, 'en').replace(/ /g, '')
    .replace(/tch|ch|j|sh|ts|c|k|q|x/g, 'c').replace(/ph/g, 'f').replace(/h/g, '')
    .replace(/ee|ie|ea|y$/g, 'i').replace(/oo|ou|u/g, 'u').replace(/(.)\1+/g, '$1')
}

/** Did the child say the pet's name (alone or in a sentence like "Mochi, come here")? */
export function heardName(heard: readonly string[], name: string): boolean {
  const target = soundsLike(name)
  if (!target) return false
  const n = normalize(name, 'en').split(' ').length
  for (const h of heard.slice(0, MAX_ALTERNATIVES)) {
    const words = normalize(h, 'en').split(' ').filter(Boolean)
    for (let size = 1; size <= n + 1; size++) {
      for (let i = 0; i + size <= words.length; i++) {
        if (similarity(soundsLike(words.slice(i, i + size).join(' ')), target) >= 0.6) return true
      }
    }
  }
  return false
}
