import type { Question } from '../../types'
import { R, pick, shuf } from '../../util'
import { DIALOGUES_EN, SITUATIONS_EN, WORDS_EN } from '../english'
import { pickNew, type Used } from './shared'

const ID_LABEL = 'Meaning in Bahasa Indonesia'

/** Up to n different choices, the right one included. */
function choices(right: string, others: string[], n: number): string[] {
  // "You're welcome." and "You're welcome!" are the same answer: compare without punctuation
  const plain = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim()
  const list = [right]
  for (const o of shuf(others)) if (list.length < n && !list.some((x) => plain(x) === plain(o))) list.push(o)
  return shuf(list)
}

/**
 * Everyday English words.
 *  Level 1: English word -> meaning in Bahasa Indonesia, 3 choices
 *  Level 2: either direction, 4 choices
 *  Level 3: mostly meaning -> English word, 4 choices
 */
export function genEnglishWord(used: Used, L: number): Question {
  const w = pickNew(WORDS_EN, used, (x) => 'ew' + x.en)
  const n = L === 1 ? 3 : 4
  const toEnglish = L === 3 ? R(10) < 7 : L === 2 && R(2) === 0
  if (toEnglish) {
    return {
      skill: 'envocab', kind: 'English words', q: `How do you say “${w.id}” in English?`, say: `How do you say ${w.id} in English?`,
      opts: choices(w.en, WORDS_EN.map((x) => x.en), n), ans: w.en,
      hint: `It starts with “${w.en[0]}”.`,
    }
  }
  return {
    skill: 'envocab', kind: 'English words', q: `What does “${w.en}” mean?`, say: `What does ${w.en} mean?`,
    label: ID_LABEL, opts: choices(w.id, WORDS_EN.map((x) => x.id), n), ans: w.id,
    hint: 'Say the word out loud and think of when you use it.',
  }
}

/**
 * English talk.
 *  - reply: someone says something; choose the answer
 *  - when: what do you say when …?
 *  - meaning: what does a sentence mean (Bahasa Indonesia)
 *  Level 1 uses meaning and "when" with 3 choices; levels 2–3 add replies, with 4 choices.
 */
export function genEnglishTalk(used: Used, L: number): Question {
  const n = L === 1 ? 3 : 4
  const type = L === 1 ? pick(['when', 'meaning']) : pick(['reply', 'reply', 'when', 'meaning'])
  if (type === 'reply') {
    const d = pickNew(DIALOGUES_EN, used, (x) => 'er' + x.say)
    const others = DIALOGUES_EN.filter((x) => x !== d).flatMap((x) => [x.reply, x.say]).filter((x) => x !== d.say)
    return {
      skill: 'entalk', kind: 'English talk', q: `Someone says: “${d.say}” What do you answer?`, say: d.say,
      opts: choices(d.reply, others, n), ans: d.reply,
      hint: `The answer starts with “${d.reply.split(' ')[0]}”.`,
    }
  }
  if (type === 'when') {
    const s = pickNew(SITUATIONS_EN, used, (x) => 'es' + x.when)
    const others = [...SITUATIONS_EN.filter((x) => x !== s).map((x) => x.say), ...DIALOGUES_EN.map((x) => x.reply)]
    return {
      skill: 'entalk', kind: 'English talk', q: `What do you say when ${s.when}?`, say: `What do you say when ${s.when}?`,
      opts: choices(s.say, others, n), ans: s.say,
      hint: `It starts with “${s.say.split(' ')[0]}”.`,
    }
  }
  const d = pickNew(DIALOGUES_EN, used, (x) => 'em' + x.say)
  return {
    skill: 'entalk', kind: 'English talk', q: `What does “${d.say}” mean?`, say: d.say, label: ID_LABEL,
    opts: choices(d.id, DIALOGUES_EN.map((x) => x.id), n), ans: d.id,
    hint: 'Think about when people say it.',
  }
}
