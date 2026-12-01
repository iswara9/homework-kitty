/** Word banks from questions.json (edit that file to add questions). */
import raw from './questions.json'

export interface Word { word: string; clue: string }
export interface Sentence { text: string; answer: string; wrong: string[] }

export const WORDS: Word[] = raw.words
export const SENTENCES: Sentence[] = raw.sentences
export const OPPOSITES = raw.opposites as [string, string][]
export const RHYMES: string[][] = raw.rhymes
