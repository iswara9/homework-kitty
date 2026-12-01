import type { Question } from '../../types'
import { R, orList, shuf } from '../../util'
import { SENTENCES, type Sentence } from '../data'
import { pickNew, type Used } from './shared'

/** Sentences whose wrong answers are grammar words are harder (level 1 skips them, level 3 favours them). */
const GRAMMAR = new Set(['is', 'am', 'are', 'be', 'go', 'goes', 'going', 'drive', 'driving', 'play', 'playing', 'has', 'have'])
export const isGrammar = (s: Sentence): boolean => s.wrong.some((w) => GRAMMAR.has(w))

export function genSentence(used: Used, L: number): Question {
  const pool = SENTENCES.filter((s) => (L === 1 ? !isGrammar(s) : L === 3 && R(2) ? isGrammar(s) : true))
  const s = pickNew(pool, used, (x) => x.text)
  const o = shuf([s.answer, ...s.wrong])
  return {
    skill: 'sent', kind: 'Finish the sentence', q: s.text,
    say: s.text.replace('___', 'blank') + ' Which word fits? ' + orList(o) + '?',
    ans: s.answer, opts: o, hint: 'Read the sentence out loud with each word. Which one sounds right?',
  }
}
