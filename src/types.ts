export type SkillId = 'math' | 'count' | 'clock' | 'sent' | 'spell' | 'miss' | 'pattern' | 'opp' | 'rhyme'

export interface Settings {
  /** Coin rounds per day; more rounds are practice only. */
  rounds: number
  /** Hour the cat falls asleep (24h clock). */
  bed: number
  /** Hour the cat wakes up (24h clock). */
  wake: number
  /** Read questions aloud automatically. */
  voice: boolean
}

export interface SkillStat {
  /** Answers right on the first try. */
  r: number
  /** Answers that needed a hint or were wrong. */
  w: number
  /** Level 1 to 3. */
  lv: number
  /** Last results since the level changed: 1 = right, 0 = not. */
  rec: number[]
}

export interface DayLog {
  rounds: number
  /** Per skill: [right first try, not right first try]. */
  a: Partial<Record<SkillId, [number, number]>>
}

export interface Question {
  skill: SkillId
  kind: string
  q: string
  /** Text read aloud by the speaker button. */
  say: string
  ans: string
  hint: string
  /** Optional different text to read aloud with the hint. */
  hintSay?: string
  opts?: string[]
  /** Word puzzles: the shuffled letters. */
  letters?: string[]
  spell?: boolean | number
  clue?: string
  /** SVG picture (counting, clock). */
  pic?: string
  /** Set when the question comes back from the review list. */
  review?: boolean | number
  rid?: string
}

export interface ReviewItem {
  id: string
  /** When it may come back (ms timestamp). */
  due: number
  q: Question
}

/** Everything saved on the device. Field names are kept short and unchanged so old saves still load. */
export interface State {
  name: string
  coins: number
  /** Meals of food (can be halves). */
  food: number
  /** Tummy 0–100. */
  full: number
  happy: number
  sick: boolean
  /** Hours the bowl has been empty. */
  empty: number
  /** Last time the game updated (ms). */
  last: number
  /** Days well cared for. */
  care: number
  /** Today's date key, e.g. "2026-12-1". */
  day: string
  feeds: number
  sickToday: boolean
  stage: number
  /** Coin rounds done today. */
  rounds: number
  set: Settings
  sk: Partial<Record<SkillId, SkillStat>>
  log: Record<string, DayLog>
  review: ReviewItem[]
}
