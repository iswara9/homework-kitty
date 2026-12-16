/** Builds a round of questions: missed questions that are due again, plus new ones at each skill's level. */
import { CFG } from '../config'
import { ARABIC_SKILLS, ENGLISH_SKILLS, QURAN_SKILLS, isArabicSkill, isEnglishSkill, isHomeworkSkill, isQuranSkill, skOf } from '../skills'
import { S, dayKey } from '../state'
import type { ArabicSkill, EnglishSkill, HomeworkSkill, Question, QuizMode, ReviewItem, SkillId } from '../types'
import { memorized } from '../murojaah/data'
import { MUROJAAH } from '../murojaah/questions'
import { now, shuf } from '../util'
import { genClock } from './generators/clock'
import { genCount } from './generators/count'
import { genMath } from './generators/math'
import { genMissing } from './generators/missing'
import { genOpposite } from './generators/opposites'
import { genPattern } from './generators/pattern'
import { genRhyme } from './generators/rhymes'
import { genSentence } from './generators/sentence'
import type { Used } from './generators/shared'
import { genSpell } from './generators/spell'
import { genArabicTalk, genArabicWord } from './generators/arabic'
import { genEnglishTalk, genEnglishWord } from './generators/english'
import { genCreative, genCritical, genLogic, genSpatial } from './generators/thinking'
import { genDiff } from './generators/diff'

export const GENERATORS: Record<HomeworkSkill, (used: Used, level: number) => Question> = {
  math: genMath, count: genCount, clock: genClock, sent: genSentence, spell: genSpell,
  miss: genMissing, pattern: genPattern, opp: genOpposite, rhyme: genRhyme,
  logic: genLogic, spatial: genSpatial, create: genCreative, critical: genCritical, diff: genDiff,
}

export const ARABIC: Record<ArabicSkill, (used: Used, level: number) => Question> = {
  arvocab: genArabicWord, arconv: genArabicTalk,
}

export const ENGLISH: Record<EnglishSkill, (used: Used, level: number) => Question> = {
  envocab: genEnglishWord, entalk: genEnglishTalk,
}

export function makeQuiz(review: ReviewItem[] = S.review, t: number = now(), mode: QuizMode = 'homework'): Question[] {
  if (mode === 'murojaah') return makeMurojaah(review, t)
  if (mode === 'arabic') return makeArabic(review, t)
  if (mode === 'english') return makeEnglish(review, t)
  const mem = today(t)
  const used = mem.used
  const due = review.filter((x) => x.due <= t && isHomeworkSkill(x.q.skill)).slice(0, CFG.MAX_REVIEW_PER_ROUND)
  const back = due.map((x) => {
    const q: Question = { ...x.q, review: true, rid: x.id }
    if (q.opts) q.opts = shuf(q.opts)
    return q
  })
  // types left out last round go first, so over two rounds every type shows up
  const all = (Object.keys(GENERATORS) as HomeworkSkill[]).filter((id) => !back.some((q) => q.skill === id))
  const first = shuf(all.filter((id) => S.hwNext.includes(id)))
  const ids = [...first, ...shuf(all.filter((id) => !first.includes(id)))]
  const out = [...back]
  const seen = new Set(out.map(questionKey))
  for (let i = 0; out.length < CFG.QUESTIONS && i < CFG.QUESTIONS * 6; i++) {
    const id = ids[i % ids.length]
    const q = fresh(() => GENERATORS[id](used, skOf(id).lv), mem.qs, seen)
    if (q) out.push(q)
  }
  mem.keep()
  S.hwNext = (Object.keys(GENERATORS) as HomeworkSkill[]).filter((id) => !out.some((q) => q.skill === id))
  return shuf(out)
}

/** Short fingerprint of a text (the question key can hold a whole picture). */
function hash(t: string): string {
  let h = 2166136261
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (h >>> 0).toString(36)
}

/** Today's memory of asked questions; it starts empty each new day. */
function today(t: number): { used: Used; qs: Set<string>; keep: () => void } {
  const day = dayKey(t)
  if (S.seen.day !== day) S.seen = { day, used: [], qs: [] }
  const used: Used = new Set(S.seen.used)
  const qs = new Set(S.seen.qs)
  return { used, qs, keep: () => { S.seen = { day, used: [...used].slice(-3000), qs: [...qs].slice(-2000) } } }
}
const seenKey = (q: Question): string => q.skill + '|' + hash(questionKey(q))

/** A new question of one type that wasn't asked today. If every question of that type was asked today, it starts fresh. */
function fresh(make: () => Question, qs: Set<string>, round: Set<string>): Question | null {
  let q: Question, tries = 0
  do { q = make() } while ((qs.has(seenKey(q)) || round.has(questionKey(q))) && tries++ < 30)
  // never the same question twice in one round (a very small pool gives a shorter round instead)
  if (round.has(questionKey(q))) return null
  if (qs.has(seenKey(q))) {
    // all of this type were asked today: forget them so they can come again
    for (const k of [...qs]) if (k.startsWith(q.skill + '|')) qs.delete(k)
  }
  qs.add(seenKey(q))
  round.add(questionKey(q))
  return q
}

/** Two questions are the same if they ask the same thing with the same picture. */
export const questionKey = (q: Question): string => [q.skill, q.q, q.ans, q.clue ?? '', q.pic ?? '', q.arabic ?? '', q.label ?? ''].join('|')

/** A murojaah round: missed murojaah questions that are due again, then the 4 types in turn,
 *  using only the surahs a grown-up marked as memorized. */
export function makeMurojaah(review: ReviewItem[] = S.review, t: number = now(), surahs: number[] = S.set.surahs): Question[] {
  const pool = memorized(surahs)
  if (!pool.length) return []
  const back = review.filter((x) => x.due <= t && isQuranSkill(x.q.skill) && pool.some((s) => s.n === x.q.surah))
    .slice(0, CFG.MAX_REVIEW_PER_ROUND)
    .map((x): Question => ({ ...x.q, review: true, rid: x.id }))
  const mem = today(t)
  const out = [...back]
  const seen = new Set(out.map(questionKey))
  const order = shuf(QURAN_SKILLS)
  for (let i = 0; out.length < CFG.QUESTIONS && i < CFG.QUESTIONS * 6; i++) {
    const id = order[i % order.length]
    const q = fresh(() => MUROJAAH[id](pool, mem.used, skOf(id).lv), mem.qs, seen)
    if (q) out.push(q)
  }
  mem.keep()
  return shuf(out)
}

/** An Arabic round: missed Arabic questions that are due again, then words and daily talk in turn. */
export function makeArabic(review: ReviewItem[] = S.review, t: number = now()): Question[] {
  return makeLanguage(review, t, isArabicSkill, ARABIC_SKILLS, ARABIC)
}

/** An English round: missed English questions that are due again, then words and daily talk in turn. */
export function makeEnglish(review: ReviewItem[] = S.review, t: number = now()): Question[] {
  return makeLanguage(review, t, isEnglishSkill, ENGLISH_SKILLS, ENGLISH)
}

function makeLanguage<K extends SkillId>(review: ReviewItem[], t: number, isSkill: (id: SkillId) => boolean, skills: K[],
  gens: Record<K, (used: Used, level: number) => Question>): Question[] {
  const back = review.filter((x) => x.due <= t && isSkill(x.q.skill)).slice(0, CFG.MAX_REVIEW_PER_ROUND)
    .map((x): Question => ({ ...x.q, review: true, rid: x.id, opts: x.q.opts && x.q.opts.slice() }))
  const mem = today(t)
  const out = [...back]
  const seen = new Set(out.map(questionKey))
  for (let i = 0; out.length < CFG.QUESTIONS && i < CFG.QUESTIONS * 6; i++) {
    const id = skills[i % skills.length]
    const q = fresh(() => gens[id](mem.used, skOf(id).lv), mem.qs, seen)
    if (q) out.push(q)
  }
  mem.keep()
  return shuf(out)
}
