import { AYAT_MINUTE_CHOICES, CFG, DEFAULT_SETTINGS, SAVE_KEY, STAGES } from './config'
import type { Settings, State } from './types'
import { clamp, now } from './util'

/** The current game. Always the same object, so every module keeps a valid reference;
 *  loading, resetting or moving progress replace its contents in place (see setState). */
export const S: State = {} as State

function setState(next: State): void {
  for (const k of Object.keys(S)) delete (S as unknown as Record<string, unknown>)[k]
  Object.assign(S, next)
}

export function dayKey(t: number = now()): string {
  const d = new Date(t)
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()
}
export const keyDate = (k: string): Date => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function fresh(t: number = now()): State {
  return {
    name: 'Mochi', coins: CFG.START_COINS, food: CFG.START_FOOD, full: 80, happy: 80, sick: false, empty: 0,
    last: t, care: 0, born: dayKey(t), day: dayKey(t), feeds: 0, sickToday: false, stage: 0, rounds: 0,
    set: { ...DEFAULT_SETTINGS }, sk: {}, log: {}, review: [],
  }
}

/** Turn saved text into a game, filling in anything an older version did not save. */
export function parseSave(raw: string | null): State {
  let s = fresh()
  if (raw) {
    try {
      const saved = JSON.parse(raw)
      s = Object.assign(fresh(), saved)
      if (!saved.born) s.born = guessBirthday(s)
    } catch { /* broken save: start fresh */ }
  }
  s.set = cleanSettings(s.set)
  if (typeof s.name !== 'string') s.name = fresh().name
  s.sk = s.sk || {}
  s.log = s.log || {}
  s.review = s.review || []
  return s
}

/** Settings can come from a pasted progress code, so check every value and fall back to the default. */
export function cleanSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const D = DEFAULT_SETTINGS
  const int = (v: unknown, lo: number, hi: number, d: number) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : d)
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)
  const surahs = Array.isArray(r.surahs) ? r.surahs.filter((n): n is number => Number.isInteger(n) && n >= 78 && n <= 114) : D.surahs
  return {
    rounds: int(r.rounds, 1, 5, D.rounds),
    bed: int(r.bed, 0, 23, D.bed),
    wake: int(r.wake, 0, 23, D.wake),
    voice: bool(r.voice, D.voice),
    surahs: [...new Set(surahs)],
    ayatCard: bool(r.ayatCard, D.ayatCard),
    ayatMinutes: AYAT_MINUTE_CHOICES.includes(r.ayatMinutes as number) ? (r.ayatMinutes as number) : D.ayatMinutes,
    gender: r.gender === 'boy' ? 'boy' : 'girl',
    voiceAnswers: bool(r.voiceAnswers, D.voiceAnswers),
  }
}

/** Saves from before the cat had a birthday: use the earliest day we know it existed. */
function guessBirthday(s: State): string {
  const today = keyDate(dayKey()).getTime()
  const days = [today - (s.care || 0) * 864e5, ...Object.keys(s.log || {}).map((k) => keyDate(k).getTime())]
  return dayKey(Math.min(...days))
}

/** Age in whole days: 0 on the day it was born. */
export function ageDays(s: State, t: number = now()): number {
  return Math.max(0, Math.round((keyDate(dayKey(t)).getTime() - keyDate(s.born).getTime()) / 864e5))
}

export function load(): void {
  let raw: string | null = null
  try { raw = localStorage.getItem(SAVE_KEY) } catch { /* storage blocked */ }
  setState(parseSave(raw))
}
export function save(): void {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)) } catch { /* storage full or blocked */ }
}
export function reset(): void { setState(fresh()); save() }

/* ---------- moving progress between Safari and the Home Screen app, or another device ---------- */
const CODE_PREFIX = 'KITTY1:'
/** The whole game as text that can be copied and pasted. */
export function exportCode(s: State = S): string {
  const bytes = new TextEncoder().encode(JSON.stringify(s))
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return CODE_PREFIX + btoa(bin)
}
/** Read a progress code. Returns null if it isn't a valid code. */
export function parseCode(code: string): State | null {
  try {
    const t = code.trim().replace(/\s+/g, '')
    if (!t.startsWith(CODE_PREFIX)) return null
    const bin = atob(t.slice(CODE_PREFIX.length))
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
    const raw = JSON.parse(json)
    if (typeof raw !== 'object' || typeof raw.name !== 'string' || typeof raw.coins !== 'number') return null
    return parseSave(json)
  } catch { return null }
}
/** Replace the game on this device with `s`. */
export function replaceWith(s: State): void { setState(s); save() }

export const stageOf = (c: number): number => (c >= STAGES[2].from ? 2 : c >= STAGES[1].from ? 1 : 0)
/** 5.5 -> "5½" */
export const fmt = (n: number): string => (Number.isInteger(n) ? String(n) : (Math.floor(n) || '') + '½')

/* ---------- bedtime ---------- */
export function asleepAt(t: number, set = S.set): boolean {
  const h = new Date(t).getHours(), b = set.bed, w = set.wake
  return b > w ? h >= b || h < w : h >= b && h < w
}
export const asleep = (): boolean => asleepAt(now())
export const hourTxt = (h: number): string => (h % 12 || 12) + (h < 12 ? ' am' : ' pm')

/** Move the cat's needs forward by `hours`, starting at time `start`. Hunger slows while asleep. */
export function sim(s: State, hours: number, start: number): void {
  let h = Math.min(hours, 24 * 30)
  let t = start + Math.max(0, hours - h) * 36e5
  while (h > 0) {
    const d = Math.min(h, 0.25)
    h -= d
    t += d * 36e5
    const k = asleepAt(t, s.set) ? CFG.NIGHT_RATE : 1
    s.full = clamp(s.full - (k * d * 100) / CFG.HOURS_PER_MEAL, 0, 100)
    if (s.full <= 0) {
      s.empty += d
      if (s.empty >= CFG.SICK_AFTER_EMPTY_H) { s.sick = true; s.sickToday = true }
    }
    s.happy = clamp(s.happy - k * d * (s.sick ? 100 / 10 : s.full <= 0 ? 100 / 14 : 100 / 24), 0, 100)
  }
}

/** On a new day reset the daily counters. The cat grows with its age (day 10 young cat, day 30 adult).
 *  Returns the new stage if the cat grew, otherwise -1. */
export function rollDay(s: State, t: number = now()): number {
  const k = dayKey(t)
  if (s.day !== k) {
    s.day = k; s.feeds = 0; s.sickToday = s.sick; s.rounds = 0
    const cut = t - 21 * 864e5
    for (const d in s.log) if (keyDate(d).getTime() < cut) delete s.log[d]
  }
  const st = stageOf(ageDays(s, t))
  if (st > s.stage) { s.stage = st; return st }
  return -1
}

export type Mood = 'happy' | 'sad' | 'sick' | 'sleep' | 'eat'
export function mood(): Mood {
  return S.sick ? 'sick' : asleep() ? 'sleep' : S.full < 25 || S.happy < 35 ? 'sad' : 'happy'
}
