/** Builds a round of questions: missed questions that are due again, plus new ones at each skill's level. */
import { CFG } from '../config'
import { ARABIC_SKILLS, QURAN_SKILLS, isArabicSkill, isHomeworkSkill, isQuranSkill, skOf } from '../skills'
import { S } from '../state'
import type { ArabicSkill, HomeworkSkill, Question, QuizMode, ReviewItem } from '../types'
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

export const GENERATORS: Record<HomeworkSkill, (used: Used, level: number) => Question> = {
  math: genMath, count: genCount, clock: genClock, sent: genSentence, spell: genSpell,
  miss: genMissing, pattern: genPattern, opp: genOpposite, rhyme: genRhyme,
}

export const ARABIC: Record<ArabicSkill, (used: Used, level: number) => Question> = {
  arvocab: genArabicWord, arconv: genArabicTalk,
}

export function makeQuiz(review: ReviewItem[] = S.review, t: number = now(), mode: QuizMode = 'homework'): Question[] {
  if (mode === 'murojaah') return makeMurojaah(review, t)
  if (mode === 'arabic') return makeArabic(review, t)
  const used: Used = new Set()
  const due = review.filter((x) => x.due <= t && isHomeworkSkill(x.q.skill)).slice(0, CFG.MAX_REVIEW_PER_ROUND)
  const back = due.map((x) => {
    const q: Question = { ...x.q, review: true, rid: x.id }
    if (q.opts) q.opts = shuf(q.opts)
    return q
  })
  const ids = shuf((Object.keys(GENERATORS) as HomeworkSkill[]).filter((id) => !back.some((q) => q.skill === id)))
  const out = [...back]
  const seen = new Set(out.map(questionKey))
  for (let i = 0; out.length < CFG.QUESTIONS; i++) {
    const id = ids[i % ids.length]
    // with more questions than skills a skill comes twice: make sure it isn't the same question
    let q: Question, tries = 0
    do { q = GENERATORS[id](used, skOf(id).lv) } while (seen.has(questionKey(q)) && tries++ < 20)
    seen.add(questionKey(q))
    out.push(q)
  }
  return shuf(out)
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
  const used = new Set<string>()
  const out = [...back]
  const seen = new Set(out.map(questionKey))
  const order = shuf(QURAN_SKILLS)
  for (let i = 0; out.length < CFG.QUESTIONS && i < CFG.QUESTIONS * 6; i++) {
    const id = order[i % order.length]
    const q = MUROJAAH[id](pool, used, skOf(id).lv)
    if (seen.has(questionKey(q))) continue
    seen.add(questionKey(q))
    out.push(q)
  }
  return shuf(out)
}

/** An Arabic round: missed Arabic questions that are due again, then words and daily talk in turn. */
export function makeArabic(review: ReviewItem[] = S.review, t: number = now()): Question[] {
  const back = review.filter((x) => x.due <= t && isArabicSkill(x.q.skill)).slice(0, CFG.MAX_REVIEW_PER_ROUND)
    .map((x): Question => ({ ...x.q, review: true, rid: x.id, opts: x.q.opts && x.q.opts.slice() }))
  const used = new Set<string>()
  const out = [...back]
  const seen = new Set(out.map(questionKey))
  for (let i = 0; out.length < CFG.QUESTIONS && i < CFG.QUESTIONS * 6; i++) {
    const id = ARABIC_SKILLS[i % 2]
    const q = ARABIC[id](used, skOf(id).lv)
    if (seen.has(questionKey(q))) continue
    seen.add(questionKey(q))
    out.push(q)
  }
  return shuf(out)
}
