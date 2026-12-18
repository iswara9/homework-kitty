import { AYAT_MINUTE_CHOICES, CFG, MAX_ROUNDS, OLD_BLANKET_COLOURS, DEFAULT_SETTINGS, PETS, SAVE_KEY, STAGES } from './config'
import { isHomeworkSkill } from './skills'
import type { HomeworkSkill, QuizMode, SkillId, BlanketKind, BlanketLook, Needs, Pet, PetKind, Settings, State } from './types'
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
    sickHours: 0, alive: true, pets: [], blankets: {}, news: [], hwNext: [], roundsBy: {}, seen: { day: '', used: [], qs: [] },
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
  s.sickHours = num(s.sickHours, 0, CFG.DIE_AFTER_SICK_H, 0)
  s.alive = s.alive !== false
  s.pets = cleanPets(s.pets)
  s.blankets = cleanBlankets(s.blankets)
  const rb = (s.roundsBy && typeof s.roundsBy === 'object' ? s.roundsBy : {}) as Record<string, unknown>
  s.roundsBy = {}
  for (const m of Object.keys(DEFAULT_SETTINGS.limits) as QuizMode[]) if (typeof rb[m] === 'number') s.roundsBy[m] = num(rb[m], 0, 99, 0)
  // a save from before per-quiz limits: today's rounds count as homework
  if (!Object.keys(s.roundsBy).length && s.rounds) s.roundsBy.homework = s.rounds
  s.hwNext = Array.isArray(s.hwNext) ? s.hwNext.filter((x): x is HomeworkSkill => typeof x === 'string' && isHomeworkSkill(x as SkillId)) : []
  const sn = (s.seen && typeof s.seen === 'object' ? s.seen : {}) as Partial<State['seen']>
  const strs = (a: unknown, max: number) => (Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string' && x.length <= 300).slice(-max) : [])
  s.seen = { day: typeof sn.day === 'string' ? sn.day : '', used: strs(sn.used, 3000), qs: strs(sn.qs, 2000) }
  s.news = Array.isArray(s.news) ? s.news.filter((t): t is string => typeof t === 'string').slice(-5).map((t) => t.slice(0, 200)) : []
  return s
}

const num = (v: unknown, lo: number, hi: number, d: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d

/** Pets can come from a pasted progress code: keep only well-formed ones, at most CFG.MAX_PETS. */
export function cleanPets(raw: unknown): Pet[] {
  if (!Array.isArray(raw)) return []
  const out: Pet[] = []
  for (const p of raw) {
    if (!p || typeof p !== 'object' || out.length >= CFG.MAX_PETS) continue
    const r = p as Record<string, unknown>
    if (typeof r.kind !== 'string' || !(r.kind in PETS)) continue
    const id = typeof r.id === 'string' && /^[a-z0-9-]{1,24}$/.test(r.id) && !out.some((x) => x.id === r.id) ? r.id : newId()
    out.push({
      id, kind: r.kind as PetKind,
      full: num(r.full, 0, 100, 80), happy: num(r.happy, 0, 100, 80), sick: r.sick === true,
      empty: num(r.empty, 0, 24 * 30, 0), sickHours: num(r.sickHours, 0, CFG.DIE_AFTER_SICK_H, 0),
    })
  }
  return out
}

const HEX = /^#[0-9a-f]{6}$/i
const STYLES = ['plain', 'mix', 'stripes', 'rainbow']

/** A blanket look from a save or a pasted progress code; old saves stored a colour name. */
export function cleanLook(v: unknown): BlanketLook | null {
  if (typeof v === 'string') return OLD_BLANKET_COLOURS[v] ? { style: 'plain', a: OLD_BLANKET_COLOURS[v], b: '#ffffff' } : null
  if (!v || typeof v !== 'object') return null
  const r = v as Record<string, unknown>
  if (typeof r.style !== 'string' || !STYLES.includes(r.style) || typeof r.a !== 'string' || !HEX.test(r.a)) return null
  const b = typeof r.b === 'string' && HEX.test(r.b) ? r.b : '#ffffff'
  return { style: r.style as BlanketLook['style'], a: r.a.toLowerCase(), b: b.toLowerCase() }
}

function cleanBlankets(raw: unknown): Partial<Record<BlanketKind, BlanketLook>> {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: Partial<Record<BlanketKind, BlanketLook>> = {}
  for (const k of ['basic', 'premium'] as BlanketKind[]) {
    const l = cleanLook(r[k])
    if (l) out[k] = l
  }
  return out
}

export const newId = (): string => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36)

/** Settings can come from a pasted progress code, so check every value and fall back to the default. */
export function cleanSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const D = DEFAULT_SETTINGS
  const int = (v: unknown, lo: number, hi: number, d: number) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : d)
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)
  const surahs = Array.isArray(r.surahs) ? r.surahs.filter((n): n is number => Number.isInteger(n) && n >= 78 && n <= 114) : D.surahs
  return {
    // older saves had one shared number of rounds: it becomes the limit for every kind
    limits: Object.fromEntries((Object.keys(D.limits) as QuizMode[]).map((m) => [m,
      int((r.limits as Record<string, unknown> | undefined)?.[m], 0, MAX_ROUNDS, int(r.rounds, 1, MAX_ROUNDS, D.limits[m]))])) as Record<QuizMode, number>,
    bed: int(r.bed, 0, 23, D.bed),
    wake: int(r.wake, 0, 23, D.wake),
    voice: bool(r.voice, D.voice),
    surahs: [...new Set(surahs)],
    ayatCard: bool(r.ayatCard, D.ayatCard),
    ayatMinutes: AYAT_MINUTE_CHOICES.includes(r.ayatMinutes as number) ? (r.ayatMinutes as number) : D.ayatMinutes,
    gender: r.gender === 'boy' ? 'boy' : 'girl',
    voiceAnswers: bool(r.voiceAnswers, D.voiceAnswers),
    petSounds: bool(r.petSounds, D.petSounds),
    vacation: bool(r.vacation, D.vacation),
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
/** 5.5 -> "5½", 2.25 -> "2¼", 0.75 -> "¾" */
export function fmt(n: number): string {
  const whole = Math.floor(n + 1e-9), part = Math.round((n - whole) * 4)
  if (part === 0) return String(whole)
  if (part === 4) return String(whole + 1)
  return (whole || '') + ['', '¼', '½', '¾'][part]
}

/* ---------- bedtime ---------- */
export function asleepAt(t: number, set = S.set): boolean {
  const h = new Date(t).getHours(), b = set.bed, w = set.wake
  return b > w ? h >= b || h < w : h >= b && h < w
}
export const asleep = (): boolean => asleepAt(now())
export const hourTxt = (h: number): string => (h % 12 || 12) + (h < 12 ? ' am' : ' pm')

/** One step of `d` hours for one animal. `k` is the hunger speed (slower while asleep).
 *  Returns true if the animal died (sick for CFG.DIE_AFTER_SICK_H hours without medicine). */
function step(a: Needs, d: number, k: number): boolean {
  a.full = clamp(a.full - (k * d * 100) / CFG.HOURS_PER_MEAL, 0, 100)
  if (a.full <= 0) {
    a.empty += d
    if (a.empty >= CFG.SICK_AFTER_EMPTY_H) a.sick = true
  }
  if (a.sick) a.sickHours += d
  a.happy = clamp(a.happy - k * d * (a.sick ? 100 / 10 : a.full <= 0 ? 100 / 14 : 100 / 24), 0, 100)
  return a.sick && a.sickHours >= CFG.DIE_AFTER_SICK_H
}

/** Move every animal's needs forward by `hours`, starting at time `start`. Hunger slows while asleep.
 *  Animals that stay sick too long die: the cat is marked not alive, pets are removed, and `news` gets a message. */
export function sim(s: State, hours: number, start: number): void {
  let h = Math.min(hours, 24 * 30)
  let t = start + Math.max(0, hours - h) * 36e5
  while (h > 0) {
    const d = Math.min(h, 0.25)
    h -= d
    t += d * 36e5
    const k = asleepAt(t, s.set) ? CFG.NIGHT_RATE : 1
    if (s.alive) {
      const wasSick = s.sick
      if (step(s, d, k)) {
        s.alive = false
        s.news.push(`${s.name} was sick for a long time without medicine, and passed away.`)
      }
      if (s.sick && !wasSick) s.sickToday = true
    }
    for (const p of [...s.pets]) {
      if (step(p, d, k)) {
        s.pets = s.pets.filter((x) => x !== p)
        s.news.push(`Your ${PETS[p.kind].name.toLowerCase()} was sick for a long time without medicine, and passed away.`)
      }
    }
  }
}

/** Bring the game up to time `t`. On vacation (set by grown-ups) nothing changes: no hunger, no sickness. */
export function advance(s: State, t: number = now()): void {
  if (!s.set.vacation) sim(s, (t - s.last) / 36e5, s.last)
  s.last = t
}

/** Coin rounds left today for one kind of quiz. */
export const roundsLeft = (m: QuizMode, s: State = S): number => Math.max(0, s.set.limits[m] - (s.roundsBy[m] ?? 0))

/** On a new day reset the daily counters. The cat grows with its age (day 10 young cat, day 30 adult).
 *  Returns the new stage if the cat grew, otherwise -1. */
export function rollDay(s: State, t: number = now()): number {
  const k = dayKey(t)
  if (s.day !== k) {
    s.day = k; s.feeds = 0; s.sickToday = s.sick; s.rounds = 0; s.roundsBy = {}
    // a cat that slept on its blanket wakes up happier
    if (s.alive && (s.blankets.basic || s.blankets.premium)) s.happy = clamp(s.happy + CFG.BLANKET_HAPPY, 0, 100)
    const cut = t - 21 * 864e5
    for (const d in s.log) if (keyDate(d).getTime() < cut) delete s.log[d]
  }
  const st = stageOf(ageDays(s, t))
  if (s.alive && st > s.stage) { s.stage = st; return st }
  return -1
}

export type Mood = 'happy' | 'sad' | 'sick' | 'sleep' | 'eat'
export function mood(): Mood {
  return S.sick ? 'sick' : asleep() ? 'sleep' : S.full < 25 || S.happy < 35 ? 'sad' : 'happy'
}
