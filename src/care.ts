/** Looking after every animal: feeding, medicine, buying pets and blankets, adopting a new cat.
 *  Plain functions on the game state (no screen code), so they are easy to test. */
import { BLANKETS, CFG, PETS, STAGES } from './config'
import { cleanLook, dayKey, newId } from './state'
import type { BlanketKind, BlanketLook, Needs, Pet, PetKind, State } from './types'
import { clamp } from './util'

/** A tummy above this is "full": it doesn't eat now. */
export const FULL_ENOUGH = 75

export const catPortion = (s: State): number => STAGES[s.stage].portion
const hungry = (a: Needs): boolean => a.full <= FULL_ENOUGH

function eat(a: Needs): void {
  a.full = 100; a.empty = 0; a.happy = clamp(a.happy + 8, 0, 100)
}

export interface FeedResult {
  cat: boolean
  pets: Pet[]
  /** Some hungry animals got nothing because the food ran out. */
  short: boolean
  /** Nobody was hungry. */
  allFull: boolean
}

/** Feed every hungry animal. The cat eats first; if food runs out, the others wait. */
export function feedAll(s: State): FeedResult {
  const r: FeedResult = { cat: false, pets: [], short: false, allFull: false }
  const catHungry = s.alive && hungry(s)
  const petsHungry = s.pets.filter(hungry)
  if (!catHungry && !petsHungry.length) { r.allFull = true; return r }
  if (catHungry) {
    if (s.food >= catPortion(s)) { s.food -= catPortion(s); eat(s); s.feeds++; r.cat = true } else r.short = true
  }
  for (const p of petsHungry) {
    const por = PETS[p.kind].portion
    if (s.food >= por) { s.food -= por; eat(p); r.pets.push(p) } else r.short = true
  }
  s.food = Math.round(s.food * 4) / 4
  return r
}

/** Food needed to feed everyone who is hungry right now. */
export function foodNeeded(s: State): number {
  return (s.alive && hungry(s) ? catPortion(s) : 0) + s.pets.filter(hungry).reduce((n, p) => n + PETS[p.kind].portion, 0)
}

/** Medicine price for the cat ('cat') or a pet (its id). */
export function medPrice(s: State, who: string): number {
  if (who === 'cat') return CFG.MED_PRICE
  const p = s.pets.find((x) => x.id === who)
  return p ? PETS[p.kind].med : 0
}

/** Give medicine. Returns false if not possible (not sick, not enough coins, no such animal). */
export function cure(s: State, who: string): boolean {
  const a: Needs | undefined = who === 'cat' ? (s.alive ? s : undefined) : s.pets.find((x) => x.id === who)
  const price = medPrice(s, who)
  if (!a || !a.sick || s.coins < price) return false
  s.coins -= price
  a.sick = false; a.empty = 0; a.sickHours = 0; a.happy = clamp(a.happy + 15, 0, 100)
  return true
}

export function buyPet(s: State, kind: PetKind): Pet | null {
  const price = PETS[kind].price
  if (s.pets.length >= CFG.MAX_PETS || s.coins < price) return null
  s.coins -= price
  const p: Pet = { id: newId(), kind, full: 100, happy: 100, sick: false, empty: 0, sickHours: 0 }
  s.pets.push(p)
  return p
}

/** Buy a blanket with the look she made, or change the look of one already owned (free). */
export function buyBlanket(s: State, kind: BlanketKind, look: BlanketLook): boolean {
  const l = cleanLook(look)
  if (!l) return false
  if (s.blankets[kind]) { s.blankets[kind] = l; return true }
  if (s.coins < BLANKETS[kind].price) return false
  s.coins -= BLANKETS[kind].price
  s.blankets[kind] = l
  return true
}

/** The blanket the cat sleeps on: the fluffy bed if there is one. */
export function blanketInUse(s: State): { kind: BlanketKind; look: BlanketLook } | null {
  if (s.blankets.premium) return { kind: 'premium', look: s.blankets.premium }
  if (s.blankets.basic) return { kind: 'basic', look: s.blankets.basic }
  return null
}

/** A new kitten after the old cat died. Coins, stickers, levels, pets and blankets stay. */
export function adoptCat(s: State, name: string, t: number = Date.now()): boolean {
  if (s.alive || s.coins < CFG.CAT_PRICE) return false
  s.coins -= CFG.CAT_PRICE
  Object.assign(s, { name: name.trim().slice(0, 14) || 'Mochi', alive: true, born: dayKey(t), stage: 0,
    full: 80, happy: 80, sick: false, empty: 0, sickHours: 0, sickToday: false, feeds: 0 })
  return true
}

/** 0 = fine, 1 = very sick (a day), 2 = medicine today or it dies. */
export function sickLevel(a: Needs): 0 | 1 | 2 {
  if (!a.sick) return 0
  return a.sickHours >= CFG.WARN_SICK_H[1] ? 2 : a.sickHours >= CFG.WARN_SICK_H[0] ? 1 : 0
}
