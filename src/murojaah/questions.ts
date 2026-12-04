/** Murojaah (memorization review) questions for Juz 30. They only use the surahs a grown-up marked as memorized. */
import { near } from '../quiz/generators/shared'
import type { QuranSkill, Question } from '../types'
import { R, pick, shuf } from '../util'
import { SURAHS, ayahKey, isRepeated, type Surah } from './data'

export type Used = Set<string>
/** Level 1 has 3 choices; higher levels 4. */
const choices = (L: number) => (L === 1 ? 3 : 4)
const name = (s: Surah) => `Surah ${s.latin}`

/** An ayah that can be asked about: its text is unique in Juz 30, and (optionally) it isn't the last one. */
function pickAyah(pool: Surah[], used: Used, notLast = false): { s: Surah; i: number } {
  let s: Surah, i: number, g = 0
  do {
    s = pick(pool)
    i = 1 + R(s.verses.length - (notLast ? 1 : 0))
  } while ((isRepeated(s.verses[i - 1].ar) || used.has(ayahKey(s.n, i))) && g++ < 80)
  used.add(ayahKey(s.n, i))
  return { s, i }
}

/** Continue the ayah: which ayah comes next? Wrong choices are other ayat of the same surah first. */
export function genNext(pool: Surah[], used: Used, L: number): Question {
  const { s, i } = pickAyah(pool, used, true)
  const ans = s.verses[i] // the next ayah (index i = ayah i+1)
  const n = choices(L)
  const picked: { ar: string; key: string }[] = [{ ar: ans.ar, key: ayahKey(s.n, i + 1) }]
  const add = (sur: Surah, k: number) => {
    const v = sur.verses[k - 1]
    if (picked.length < n && !(sur.n === s.n && (k === i || k === i + 1)) && !picked.some((p) => p.ar === v.ar)) picked.push({ ar: v.ar, key: ayahKey(sur.n, k) })
  }
  // nearby ayat of the same surah are the best distractors (they sound alike)
  for (const k of shuf([i + 2, i + 3, i - 1, i - 2, i + 4]).filter((k) => k >= 1 && k <= s.verses.length)) add(s, k)
  let g = 0
  while (picked.length < n && g++ < 50) { const o = pick(pool.length > 1 ? pool : SURAHS); add(o, 1 + R(o.verses.length)) }
  const opts = shuf(picked)
  return {
    skill: 'qnext', surah: s.n, kind: 'Continue the ayah', label: name(s), q: 'Which ayah comes next?',
    say: 'Listen to the ayah. Which ayah comes next?',
    arabic: s.verses[i - 1].ar, audio: ayahKey(s.n, i),
    optArabic: true, opts: opts.map((o) => o.ar), optAudio: opts.map((o) => o.key), ans: ans.ar,
    hint: `Play the ayah again and recite on from there. It is ayah ${i + 1} of ${s.latin}.`,
  }
}

/** Guess the surah an ayah comes from. */
export function genSurah(pool: Surah[], used: Used, L: number): Question {
  const { s, i } = pickAyah(pool, used)
  const others = shuf(pool.filter((o) => o.n !== s.n))
  // not enough memorized surahs: fill with neighbours in the mushaf
  for (const o of shuf(SURAHS.filter((o) => o.n !== s.n && Math.abs(o.n - s.n) <= 6))) if (!others.includes(o)) others.push(o)
  const opts = shuf([s, ...others.slice(0, choices(L) - 1)]).map(name)
  return {
    skill: 'qsurah', surah: s.n, kind: 'Guess the surah', q: 'Which surah is this ayah from?',
    say: 'Listen to the ayah. Which surah is it from?',
    arabic: s.verses[i - 1].ar, audio: ayahKey(s.n, i), opts, ans: name(s),
    hint: `Listen again. The surah's name starts with "${s.latin.replace(/^(Al-|An-|At-|Ash-|Ad-|Az-)/, '')[0].toUpperCase()}".`,
  }
}

/** Which comes first: two ayat of the same surah. Level 1 picks ayat far apart, level 3 can pick neighbours.
 *  Ayat that appear twice (e.g. Al-Mutaffifin 23 and 35) are skipped, or the answer would be unclear. */
export function genOrder(pool: Surah[], used: Used, L: number): Question {
  const gap = L === 1 ? 3 : L === 2 ? 2 : 1
  const fits = pool.filter((s) => s.verses.length > gap)
  const s = pick(fits.length ? fits : pool)
  let a: number, b: number, g = 0
  do {
    a = 1 + R(s.verses.length)
    b = 1 + R(s.verses.length)
  } while ((Math.abs(a - b) < Math.min(gap, s.verses.length - 1) || a === b || isRepeated(s.verses[a - 1].ar) || isRepeated(s.verses[b - 1].ar) || used.has(`o${s.n}:${a}:${b}`)) && g++ < 200)
  used.add(`o${s.n}:${a}:${b}`)
  const first = Math.min(a, b), second = Math.max(a, b)
  const opts = shuf([first, second])
  return {
    skill: 'qorder', surah: s.n, kind: 'Which comes first?', label: name(s), q: 'Which ayah comes first in the surah?',
    say: 'Which of these two ayat comes first in the surah?',
    optArabic: true, opts: opts.map((k) => s.verses[k - 1].ar), optAudio: opts.map((k) => ayahKey(s.n, k)),
    ans: s.verses[first - 1].ar,
    hint: `Recite ${s.latin} from the beginning in your head and see which one you reach first.`,
  }
}

/** Surah facts: how many ayat, or what the name means (in Bahasa Indonesia). */
export function genFacts(pool: Surah[], used: Used, L: number): Question {
  let s: Surah, g = 0
  const type = R(2) ? 'count' : 'meaning'
  do { s = pick(pool) } while (used.has(`f${type}${s.n}`) && g++ < 40)
  used.add(`f${type}${s.n}`)
  if (type === 'count') {
    const n = s.verses.length
    return {
      skill: 'qfacts', surah: s.n, kind: 'Surah facts', q: `How many ayat does ${name(s)} have?`,
      say: `How many ayat does surah ${s.latin} have?`,
      arabic: s.ar, opts: near(n), ans: String(n),
      hint: `Recite ${s.latin} and count the ayat on your fingers.`,
    }
  }
  const wrong = shuf(SURAHS.filter((o) => o.meaning !== s.meaning)).map((o) => o.meaning)
  const opts = shuf([...new Set([s.meaning, ...wrong])].slice(0, choices(L)))
  return {
    skill: 'qfacts', surah: s.n, kind: 'Surah facts', q: `What does the name ${s.latin} mean?`,
    say: `What does the name ${s.latin} mean?`,
    arabic: s.ar, opts, ans: s.meaning, label: 'Meaning in Bahasa Indonesia',
    hint: `Think about what ${s.latin} talks about.`,
  }
}

export const MUROJAAH: Record<QuranSkill, (pool: Surah[], used: Used, level: number) => Question> = {
  qnext: genNext, qsurah: genSurah, qorder: genOrder, qfacts: genFacts,
}
