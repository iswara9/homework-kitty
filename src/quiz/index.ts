/** Builds a round of questions: missed questions that are due again, plus new ones at each skill's level. */
import { CFG } from '../config'
import { skOf } from '../skills'
import { S } from '../state'
import type { Question, ReviewItem, SkillId } from '../types'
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

export const GENERATORS: Record<SkillId, (used: Used, level: number) => Question> = {
  math: genMath, count: genCount, clock: genClock, sent: genSentence, spell: genSpell,
  miss: genMissing, pattern: genPattern, opp: genOpposite, rhyme: genRhyme,
}

export function makeQuiz(review: ReviewItem[] = S.review, t: number = now()): Question[] {
  const used: Used = new Set()
  const due = review.filter((x) => x.due <= t).slice(0, CFG.MAX_REVIEW_PER_ROUND)
  const back = due.map((x) => {
    const q: Question = { ...x.q, review: true, rid: x.id }
    if (q.opts) q.opts = shuf(q.opts)
    return q
  })
  const ids = shuf((Object.keys(GENERATORS) as SkillId[]).filter((id) => !back.some((q) => q.skill === id)))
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
export const questionKey = (q: Question): string => [q.skill, q.q, q.ans, q.clue ?? '', q.pic ?? ''].join('|')
