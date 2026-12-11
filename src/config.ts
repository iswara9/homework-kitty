import type { Settings } from './types'

/** Game balance. Change numbers here. */
export const CFG = {
  FEEDS_FOR_CARE_DAY: 3,
  QUESTIONS: 10,
  COINS_PER_CORRECT: 1,
  FOOD_PRICE: 1,
  MEALS_PER_BAG: 2,
  MED_PRICE: 5,
  HOURS_PER_MEAL: 8,
  SICK_AFTER_EMPTY_H: 6,
  START_COINS: 5,
  START_FOOD: 6,
  /** Hunger speed while asleep (0.35 = about a third). */
  NIGHT_RATE: 0.35,
  REVIEW_DAYS: 2,
  MAX_REVIEW_PER_ROUND: 3,
} as const

/** Where the save lives in the browser. Never change this, or players lose their cat. */
export const SAVE_KEY = 'homework-kitty-v1'

export const DEFAULT_SETTINGS: Settings = { rounds: 2, bed: 20, wake: 6, voice: true, surahs: [], ayatCard: true, ayatMinutes: 3, gender: 'girl', voiceAnswers: true }

/** Choices for how often the ayah above the cat changes (Grown-ups). */
export const AYAT_MINUTE_CHOICES = [1, 2, 3, 5, 10, 15, 30]

/** Growth stages: `from` is the number of cared-for days needed. */
export const STAGES = [
  { name: 'Kitten', from: 0, size: 0.62, portion: 0.5 },
  { name: 'Young cat', from: 9, size: 0.8, portion: 1 },
  { name: 'Adult cat', from: 29, size: 1, portion: 2 },
] as const
