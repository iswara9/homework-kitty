import type { Question } from '../../types'
import { R, orList, shuf } from '../../util'
import { SENTENCES, type Sentence } from '../data'
import { pickNew, type Used } from './shared'

/**
 * Cambridge Primary English 0058: reading for meaning and Stage 1–2 grammar
 * (verbs and word order 1Rg.05, plurals 1Ww.04, verb endings -s/-ed/-ing 2Wg.07, agreement 2Wg.09).
 * Grammar sentences are harder: level 1 skips them, level 3 favours them.
 */
const GRAMMAR = new Set(['is', 'am', 'are', 'be', 'go', 'goes', 'going', 'drive', 'driving', 'play', 'playing', 'has', 'have'])
/** Grammar sentences: the wrong answers are grammar words, or other forms of the same word (cat/cats, run/running). */
export const isGrammar = (s: Sentence): boolean =>
  s.wrong.some((w) => GRAMMAR.has(w) || w.slice(0, 3) === s.answer.slice(0, 3))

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
