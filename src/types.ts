export type HomeworkSkill = 'math' | 'count' | 'clock' | 'sent' | 'spell' | 'miss' | 'pattern' | 'opp' | 'rhyme'
  /** thinking skills */
  | 'logic' | 'spatial' | 'create' | 'critical' | 'diff'
/** Arabic words and daily talk (in the Murojaah & languages menu). */
export type ArabicSkill = 'arvocab' | 'arconv'
/** English words and daily talk (in the same menu). */
export type EnglishSkill = 'envocab' | 'entalk'
/** Juz 30 murojaah: continue the ayah, guess the surah, which comes first, surah facts. */
export type QuranSkill = 'qnext' | 'qsurah' | 'qorder' | 'qfacts'
export type SkillId = HomeworkSkill | ArabicSkill | EnglishSkill | QuranSkill
export type QuizMode = 'homework' | 'murojaah' | 'arabic' | 'english'

export interface Settings {
  /** Coin rounds per day for each kind of quiz (0–20); more rounds are practice only. */
  limits: Record<QuizMode, number>
  /** Hour the cat falls asleep (24h clock). */
  bed: number
  /** Hour the cat wakes up (24h clock). */
  wake: number
  /** Read questions aloud automatically (and play the ayah in murojaah). */
  voice: boolean
  /** Juz 30 surahs (78–114) the child has memorized; murojaah only uses these. */
  surahs: number[]
  /** Show a rotating ayah with its meaning above the cat. */
  ayatCard: boolean
  /** Minutes between ayat on that card. */
  ayatMinutes: number
  /** Arabic phrases use the girl's or the boy's form (e.g. آسِفَةٌ / آسِفٌ). */
  gender: 'girl' | 'boy'
  /** Show a microphone on some questions so the child can say the answer (needs internet). */
  voiceAnswers: boolean
  /** Meows, purrs and squeaks. */
  petSounds: boolean
  /** Grown-ups pause hunger, sickness and the sick-day count (trips, busy weeks). */
  vacation: boolean
}

export type PetKind = 'hamster' | 'rabbit'
export type BlanketKind = 'basic' | 'premium'
/** How a blanket looks: one colour, two colours fading into each other, two-colour stripes, or a rainbow.
 *  Colours are '#rrggbb'; `b` is only used by mix and stripes. */
export type BlanketStyle = 'plain' | 'mix' | 'stripes' | 'rainbow'
export interface BlanketLook { style: BlanketStyle; a: string; b: string }

/** What every animal needs: the cat keeps these on State itself, hamsters and rabbits in `pets`. */
export interface Needs {
  /** Tummy 0–100. */
  full: number
  happy: number
  sick: boolean
  /** Hours the bowl has been empty. */
  empty: number
  /** Hours sick without medicine; at CFG.DIE_AFTER_SICK_H the animal dies. */
  sickHours: number
}

export interface Pet extends Needs {
  id: string
  kind: PetKind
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
  /** Spot the difference: answered by tapping the picture (`ans` describes the difference). */
  tap?: boolean
  /** Questions where several choices are right (creativity): every one of these counts. */
  oks?: string[]
  /** Shown after answering: why, or more ideas. */
  note?: string
  /** Word puzzles: the shuffled letters. */
  letters?: string[]
  spell?: boolean | number
  clue?: string
  /** SVG picture (counting, clock). */
  pic?: string
  /** Set when the question comes back from the review list. */
  review?: boolean | number
  rid?: string
  /** Murojaah: the ayah shown with the question (Uthmani Arabic). */
  arabic?: string
  /** Murojaah: recitation key "SSSAAA", e.g. "112001". */
  audio?: string
  /** Murojaah: the choices are Arabic ayat, each with its recitation key. */
  optArabic?: boolean
  optAudio?: string[]
  /** Small line under the question type, e.g. the surah name. */
  label?: string
  /** Murojaah: the surah the question is about. */
  surah?: number
  /** Arabic lessons: Latin spelling under the Arabic, and read it with the device's Arabic voice. */
  arLatin?: string
  arSpeak?: boolean
  optLatin?: string[]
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
  /** No longer used (growth used to count days well cared for); kept so old saves still load. */
  care: number
  /** The day the cat was born (date key like "2026-12-1"). Its age and growth come from this. */
  born: string
  /** Today's date key, e.g. "2026-12-1". */
  day: string
  feeds: number
  sickToday: boolean
  stage: number
  /** Coin rounds done today (all kinds together, for the report). */
  rounds: number
  /** Coin rounds done today for each kind of quiz. */
  roundsBy: Partial<Record<QuizMode, number>>
  set: Settings
  sk: Partial<Record<SkillId, SkillStat>>
  log: Record<string, DayLog>
  review: ReviewItem[]
  /** Hours the cat has been sick without medicine. */
  sickHours: number
  /** False after the cat died; a new cat can be adopted in the shop. */
  alive: boolean
  /** Hamsters and rabbits (up to CFG.MAX_PETS). */
  pets: Pet[]
  /** Blankets bought, with the colour the child picked. */
  blankets: Partial<Record<BlanketKind, BlanketLook>>
  /** Homework types left out of the last round: they come first next round, so every type shows up. */
  hwNext: HomeworkSkill[]
  /** What was asked today, so a question doesn't come back until tomorrow (`used`: items picked, `qs`: whole questions). */
  seen: { day: string; used: string[]; qs: string[] }
  /** Sad news to tell the child next time the game is open (an animal died). */
  news: string[]
}
