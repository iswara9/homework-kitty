import type { Question } from '../../types'
import { shuf } from '../../util'
import { pickNew, wordsForLevel, type Used } from './shared'

export function genSpell(used: Used, L: number): Question {
  const w = pickNew(wordsForLevel(L), used, (x) => x.word)
  let l: string[], g = 0
  do { l = shuf([...w.word]) } while (l.join('') === w.word && g++ < 20)
  return {
    skill: 'spell', kind: 'Word puzzle: put the letters in order', q: '', clue: w.clue, ans: w.word, letters: l, spell: true,
    say: 'Put the letters in order. The word means: ' + w.clue + '.',
    hint: `It starts with ${w.word[0].toUpperCase()}.`,
  }
}
