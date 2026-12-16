import type { BlanketColour, BlanketKind, PetKind, Settings } from './types'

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
  /** An animal that stays sick this many hours without medicine dies. */
  DIE_AFTER_SICK_H: 72,
  /** Warnings before that: "very sick" and "medicine today!". */
  WARN_SICK_H: [24, 48],
  /** Hamsters and rabbits together (plus the one cat). */
  MAX_PETS: 5,
  /** A new cat after the old one died. */
  CAT_PRICE: 100,
  /** How much happier a cat with a blanket wakes up each morning. */
  BLANKET_HAPPY: 10,
} as const

/** Hamsters and rabbits: price, meal size and medicine price. */
export const PETS: Record<PetKind, { name: string; price: number; portion: number; med: number; sound: string }> = {
  hamster: { name: 'Hamster', price: 45, portion: 0.25, med: 2, sound: 'hamster-squeak' },
  rabbit: { name: 'Rabbit', price: 75, portion: 0.5, med: 3, sound: 'rabbit-sound' },
}

export const BLANKETS: Record<BlanketKind, { name: string; price: number; about: string }> = {
  basic: { name: 'Soft blanket', price: 30, about: 'A cosy blanket for sleeping' },
  premium: { name: 'Fluffy bed', price: 60, about: 'A thick, fluffy bed for sleeping' },
}
/** Keep in step with COLOURS in scripts/art/prepare_pets.py. */
export const BLANKET_COLOURS: { id: BlanketColour; name: string; css: string }[] = [
  { id: 'pink', name: 'Pink', css: '#f7a8c4' }, { id: 'blue', name: 'Blue', css: '#8cc4f0' },
  { id: 'purple', name: 'Purple', css: '#c4a8f0' }, { id: 'yellow', name: 'Yellow', css: '#f5d76e' },
  { id: 'green', name: 'Green', css: '#9bd8a0' }, { id: 'orange', name: 'Orange', css: '#f7b27a' },
]

/** Where the save lives in the browser. Never change this, or players lose their cat. */
export const SAVE_KEY = 'homework-kitty-v1'

export const DEFAULT_SETTINGS: Settings = { rounds: 2, bed: 20, wake: 6, voice: true, surahs: [], ayatCard: true, ayatMinutes: 3, gender: 'girl', voiceAnswers: true, petSounds: true, vacation: false }

/** Choices for how often the ayah above the cat changes (Grown-ups). */
export const AYAT_MINUTE_CHOICES = [1, 2, 3, 5, 10, 15, 30]

/** Growth stages: `from` is the number of cared-for days needed. */
export const STAGES = [
  { name: 'Kitten', from: 0, size: 0.62, portion: 0.5 },
  { name: 'Young cat', from: 9, size: 0.8, portion: 1 },
  { name: 'Adult cat', from: 29, size: 1, portion: 2 },
] as const
