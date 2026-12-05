import { S } from '../../state'
import type { Question } from '../../types'
import { R, pick, shuf } from '../../util'
import { DIALOGUES, EASY_TOPICS, SITUATIONS, WORDS_AR, form, type ArWord, type Gender } from '../arabic'
import { pickNew, type Used } from './shared'

const gender = (): Gender => S?.set?.gender ?? 'girl'
const meaning = (w: ArWord) => `${w.id} (${w.en})`
const TOPIC_NAMES: Record<string, string> = {
  animals: 'animals', numbers: 'numbers', colours: 'colours', family: 'family', body: 'the body',
  things: 'things around us', food: 'food and drink', nature: 'nature', everyday: 'everyday words',
}

/**
 * Arabic words.
 *  Level 1: easy topics (animals, numbers, colours, family, everyday words), Arabic -> meaning, 3 choices
 *  Level 2: all topics, either direction, 4 choices
 *  Level 3: mostly meaning -> Arabic, wrong choices from the same topic
 */
export function genArabicWord(used: Used, L: number): Question {
  const pool = L === 1 ? WORDS_AR.filter((w) => EASY_TOPICS.includes(w.topic)) : WORDS_AR
  const w = pickNew(pool, used, (x) => 'aw' + x.ar)
  const n = L === 1 ? 3 : 4
  const same = shuf(WORDS_AR.filter((x) => x.topic === w.topic && x !== w))
  const rest = shuf(WORDS_AR.filter((x) => x.topic !== w.topic))
  const wrong = (L === 3 ? [...same, ...rest] : shuf([...same.slice(0, 2), ...rest])).slice(0, n - 1)
  const choices = shuf([w, ...wrong])
  const toArabic = L === 3 ? R(10) < 7 : L === 2 && R(2) === 0
  if (toArabic) {
    return {
      skill: 'arvocab', kind: 'Arabic words', q: `How do you say “${meaning(w)}” in Arabic?`,
      say: `How do you say ${w.en} in Arabic?`,
      optArabic: true, opts: choices.map((c) => c.ar), optLatin: choices.map((c) => c.latin), ans: w.ar,
      hint: `It sounds like “${w.latin}”.`,
    }
  }
  return {
    skill: 'arvocab', kind: 'Arabic words', q: 'What does this word mean?', say: w.ar,
    arabic: w.ar, arLatin: w.latin, arSpeak: true,
    opts: choices.map(meaning), ans: meaning(w),
    hint: `It is a word about ${TOPIC_NAMES[w.topic]}.`,
  }
}

/**
 * Daily conversation.
 *  - reply: someone says a greeting or question; choose the answer
 *  - when: what do you say before eating, after eating, …
 *  - meaning: what does a phrase mean (Bahasa Indonesia)
 *  Level 1 uses meaning and "when" with 3 choices; levels 2–3 add replies, with 4 choices.
 */
export function genArabicTalk(used: Used, L: number): Question {
  const g = gender(), n = L === 1 ? 3 : 4
  const type = L === 1 ? pick(['when', 'meaning']) : pick(['reply', 'reply', 'when', 'meaning'])
  const options = (correct: { ar: string; latin: string }, others: { ar: string; latin: string }[]) => {
    const list = [correct]
    for (const o of shuf(others)) if (list.length < n && !list.some((x) => x.ar === o.ar)) list.push(o)
    return shuf(list)
  }
  if (type === 'reply') {
    const d = pickNew(DIALOGUES, used, (x) => 'ar' + x.say.ar)
    const said = form(d.say, g), ans = form(d.reply, g)
    const opts = options(ans, DIALOGUES.filter((x) => x !== d).flatMap((x) => [form(x.reply, g), form(x.say, g)]))
    return {
      skill: 'arconv', kind: 'Arabic talk', q: 'Someone says this to you. What do you answer?', say: said.ar,
      arabic: said.ar, arLatin: said.latin, arSpeak: true,
      optArabic: true, opts: opts.map((o) => o.ar), optLatin: opts.map((o) => o.latin), ans: ans.ar,
      hint: `The answer starts with “${ans.latin.split(' ')[0].replace(/,$/, '')}”.`,
    }
  }
  if (type === 'when') {
    const s = pickNew(SITUATIONS, used, (x) => 'aw' + x.when)
    const ans = form(s.phrase, g)
    const opts = options(ans, [...SITUATIONS.filter((x) => x !== s).map((x) => form(x.phrase, g)), ...DIALOGUES.map((x) => form(x.reply, g))])
    return {
      skill: 'arconv', kind: 'Arabic talk', q: `What do you say ${s.when}?`, say: `What do you say ${s.when}?`,
      optArabic: true, opts: opts.map((o) => o.ar), optLatin: opts.map((o) => o.latin), ans: ans.ar,
      hint: `It starts with “${ans.latin.split(' ')[0]}”.`,
    }
  }
  const d = pickNew(DIALOGUES, used, (x) => 'am' + x.say.ar)
  const said = form(d.say, g)
  const opts = shuf([d.id, ...shuf(DIALOGUES.filter((x) => x !== d && x.id !== d.id)).slice(0, n - 1).map((x) => x.id)])
  return {
    skill: 'arconv', kind: 'Arabic talk', q: 'What does this mean?', say: said.ar,
    arabic: said.ar, arLatin: said.latin, arSpeak: true, label: 'Meaning in Bahasa Indonesia',
    opts, ans: d.id, hint: 'Think about when people say it.',
  }
}
