import type { Question } from '../../types'
import { R, pick, shuf } from '../../util'
import { WORDS } from '../data'
import { pickNew, wordsForLevel, type Used } from './shared'

const LETTERS = [...'abcdefghijklmnoprstuw']

export function genMissing(used: Used, L: number): Question {
  const w = pickNew(wordsForLevel(L), used, (x) => x.word).word
  const i = R(w.length), c = w[i]
  const all = new Set(WORDS.map((x) => x.word))
  const s = new Set([c])
  // wrong letters must not spell another word from the list
  while (s.size < 4) {
    const l = pick(LETTERS)
    if (!all.has(w.slice(0, i) + l + w.slice(i + 1))) s.add(l)
  }
  const clue = WORDS.find((x) => x.word === w)!.clue
  return {
    skill: 'miss', kind: 'Missing letter', q: [...w].map((x, j) => (j === i ? '_' : x)).join(' '), clue,
    say: 'Which letter is missing? The word means: ' + clue + '.', ans: c, opts: shuf([...s]),
    hint: 'Say the word slowly and listen to each sound.', hintSay: `Listen carefully: ${w}. ${w}.`,
  }
}
