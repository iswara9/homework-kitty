/** Skills, levels (1–3) and stickers. */
import { S } from './state'
import type { ArabicSkill, EnglishSkill, HomeworkSkill, QuranSkill, SkillId, SkillStat } from './types'
import { esc } from './util'
import { art, hasArt } from './art'

/** Skill id -> [name, sticker name, sticker icon, sticker colour]. */
export const SK: Record<SkillId, [string, string, string, string]> = {
  math: ['Math', 'Math Whiz', '+−', '#e76f51'],
  count: ['Counting', 'Counting Champ', '123', '#3aa864'],
  clock: ['Telling time', 'Clock Master', '3:00', '#1f9e8f'],
  sent: ['Sentences', 'Sentence Star', 'Aa', '#7b6cf6'],
  spell: ['Word puzzles', 'Word Wizard', 'ABC', '#e98a3a'],
  miss: ['Missing letters', 'Letter Detective', 'c_t', '#e0607e'],
  pattern: ['Patterns', 'Pattern Pro', '246', '#4a90d9'],
  opp: ['Opposites', 'Opposite Expert', '↑↓', '#a0522d'],
  rhyme: ['Rhymes', 'Rhyme Star', '♪', '#b0417a'],
  arvocab: ['Arabic words', 'Kalimah Star', 'أب', '#16796f'],
  arconv: ['Arabic talk', 'Arabic Speaker', 'سلام', '#b5532c'],
  logic: ['Logic', 'Puzzle Solver', '?!', '#6a4c93'],
  spatial: ['Shapes & space', 'Space Explorer', '↻', '#1982c4'],
  create: ['Big ideas', 'Idea Maker', '✦', '#ff924c'],
  critical: ['Think it through', 'Super Thinker', '✓?', '#5c9e2a'],
  diff: ['Spot the difference', 'Sharp Eyes', '◉◉', '#e07a1f'],
  envocab: ['English words', 'Word Collector', 'Hi!', '#d1495b'],
  entalk: ['English talk', 'English Speaker', 'ABC', '#3d7be0'],
  qnext: ['Continue the ayah', 'Ayah Chain', 'آ', '#2e7d5b'],
  qsurah: ['Guess the surah', 'Surah Finder', 'س', '#3a6ea5'],
  qorder: ['Which comes first', 'Order Keeper', '١٢', '#8a5a9e'],
  qfacts: ['Surah facts', 'Surah Scholar', '٣٠', '#c07a2c'],
}
export const SKILL_IDS = Object.keys(SK) as SkillId[]
export const HOMEWORK_SKILLS: HomeworkSkill[] = ['math', 'count', 'clock', 'sent', 'spell', 'miss', 'pattern', 'opp', 'rhyme']
export const ARABIC_SKILLS: ArabicSkill[] = ['arvocab', 'arconv']
export const isArabicSkill = (id: SkillId): id is ArabicSkill => (ARABIC_SKILLS as SkillId[]).includes(id)
export const ENGLISH_SKILLS: EnglishSkill[] = ['envocab', 'entalk']
export const isEnglishSkill = (id: SkillId): id is EnglishSkill => (ENGLISH_SKILLS as SkillId[]).includes(id)
export const isHomeworkSkill = (id: SkillId): id is HomeworkSkill => (HOMEWORK_SKILLS as SkillId[]).includes(id)
export const QURAN_SKILLS: QuranSkill[] = ['qnext', 'qsurah', 'qorder', 'qfacts']
export const isQuranSkill = (id: SkillId): id is QuranSkill => (QURAN_SKILLS as SkillId[]).includes(id)

/** [right first-try answers needed, name, colour] */
export const TIERS: [number, string, string][] = [
  [10, 'Bronze', '#d38b4a'],
  [25, 'Silver', '#aab4be'],
  [50, 'Gold', '#f2b632'],
]

export const skOf = (id: SkillId): SkillStat => (S.sk[id] ||= { r: 0, w: 0, lv: 1, rec: [] })
export const tierOf = (id: SkillId): number => TIERS.filter((t) => skOf(id).r >= t[0]).length
export const stickerCount = (): number => SKILL_IDS.reduce((n, id) => n + tierOf(id), 0)

/** Skills that went up a level during the current round. */
export const levelUps: SkillId[] = []

/** Level rule: up after 4 of the last 5 right first try, down after 3 of 5 not right. */
export function updateLevel(k: SkillStat): 'up' | 'down' | null {
  if (k.rec.length < 5) return null
  const c = k.rec.reduce((a, b) => a + b, 0)
  if (c >= 4 && k.lv < 3) { k.lv++; k.rec = []; return 'up' }
  if (c <= 2 && k.lv > 1) { k.lv--; k.rec = []; return 'down' }
  return null
}

export function record(id: SkillId, ok: boolean): void {
  const k = skOf(id)
  ok ? k.r++ : k.w++
  k.rec.push(ok ? 1 : 0)
  if (k.rec.length > 5) k.rec.shift()
  if (updateLevel(k) === 'up') levelUps.push(id)
  const d = (S.log[S.day] ||= { rounds: 0, a: {} })
  const a = (d.a[id] ||= [0, 0])
  a[ok ? 0 : 1]++
}

const ROSETTE = (() => {
  let p = ''
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16, r = i % 2 ? 42 : 48
    p += (i ? 'L' : 'M') + (50 + Math.sin(a) * r).toFixed(1) + ' ' + (50 - Math.cos(a) * r).toFixed(1)
  }
  return p + 'Z'
})()

/** Sticker pictures (src/assets/art/sticker-*.webp), one per skill. */
/** A skill without a picture yet shows its short label instead. */
const STICKER_ART: Partial<Record<SkillId, string>> = {
  math: 'sticker-math', count: 'sticker-count', clock: 'sticker-clock', sent: 'sticker-sentences', spell: 'sticker-spell',
  miss: 'sticker-missing', pattern: 'sticker-pattern', opp: 'sticker-opposites', rhyme: 'sticker-rhymes',
  arvocab: 'sticker-arabic-words', arconv: 'sticker-arabic-talk',
  qnext: 'sticker-continue-ayah', qsurah: 'sticker-guess-surah', qorder: 'sticker-which-first', qfacts: 'sticker-surah-facts',
}

/** Sticker: the skill's picture inside a bronze, silver or gold scalloped edge. tier 0 = not won yet (grey). */
export function sticker(id: SkillId, tier: number, sz: number): string {
  const on = tier > 0, t = TIERS[Math.max(0, tier - 1)]
  const pic = STICKER_ART[id] && hasArt(STICKER_ART[id]!) ? STICKER_ART[id] : null
  return `<svg viewBox="0 0 100 100" width="${sz}" height="${sz}" role="img" aria-label="${esc(SK[id][1])}" style="${on ? '' : 'opacity:.35;filter:grayscale(1)'}"><path d="${ROSETTE}" fill="${on ? t[2] : '#c8c8c8'}"/>${pic ? `<image href="${art(pic)}" x="11" y="11" width="78" height="78"/>` : `<circle cx="50" cy="50" r="33" fill="#fff"/><text x="50" y="58" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="22" fill="${SK[id][3]}">${esc(SK[id][2])}</text>`}</svg>`
}
