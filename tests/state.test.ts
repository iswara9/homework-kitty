import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../src/config'
import { updateLevel } from '../src/skills'
import { ageDays, asleepAt, dayKey, fresh, parseSave, rollDay, sim } from '../src/state'

const at = (h: number, day = 1) => new Date(2026, 11, day, h, 0, 0).getTime()

describe('saved games', () => {
  it('loads a save from the first version (no skills, settings or review yet)', () => {
    const old = { name: 'Mochi', coins: 12, food: 5.5, full: 60, happy: 70, sick: false, empty: 0, last: at(9), care: 4, day: dayKey(at(9)), feeds: 2, sickToday: false, stage: 0 }
    const s = parseSave(JSON.stringify(old))
    expect(s.coins).toBe(12)
    expect(s.care).toBe(4)
    expect(s.food).toBe(5.5)
    expect(s.set).toEqual(DEFAULT_SETTINGS)
    expect(s.sk).toEqual({})
    expect(s.review).toEqual([])
    expect(s.rounds).toBe(0)
  })
  it('keeps settings the player changed and adds new ones', () => {
    // older saves had one shared number of rounds: it becomes each quiz's limit
    const s = parseSave(JSON.stringify({ set: { rounds: 4 } }))
    expect(s.set.limits).toEqual({ homework: 4, murojaah: 4, arabic: 4, english: 4 })
    expect(s.set.bed).toBe(DEFAULT_SETTINGS.bed)
    const t = parseSave(JSON.stringify({ set: { limits: { homework: 20, arabic: 15, english: 99, murojaah: '<x>' } } }))
    expect(t.set.limits).toEqual({ homework: 20, arabic: 15, english: 2, murojaah: 2 })
  })
  it('starts fresh if the save is broken', () => {
    expect(parseSave('{not json').name).toBe('Mochi')
  })
})

describe('bedtime and hunger', () => {
  it('is asleep from 8 pm to 6 am by default', () => {
    expect(asleepAt(at(19), DEFAULT_SETTINGS)).toBe(false)
    expect(asleepAt(at(20), DEFAULT_SETTINGS)).toBe(true)
    expect(asleepAt(at(3), DEFAULT_SETTINGS)).toBe(true)
    expect(asleepAt(at(6), DEFAULT_SETTINGS)).toBe(false)
  })
  it('a cat fed at 7 pm is not sick by morning', () => {
    const s = fresh(at(19))
    s.full = 100
    sim(s, 12, at(19)) // until 7 am: 1 h awake, 10 h asleep, 1 h awake
    expect(s.sick).toBe(false)
    expect(s.full).toBeCloseTo(100 - 12.5 - 10 * 12.5 * 0.35 - 12.5, 5)
  })
  it('gets hungry in 8 hours during the day', () => {
    const s = fresh(at(7))
    s.full = 100
    sim(s, 8, at(7))
    expect(s.full).toBeLessThan(1)
  })
  it('gets sick when the bowl stays empty for 6 hours', () => {
    const s = fresh(at(7))
    s.full = 0
    sim(s, 6.25, at(7))
    expect(s.sick).toBe(true)
  })
})

describe('new day', () => {
  it('resets coin rounds and meals on a new day', () => {
    const s = fresh(at(9))
    s.feeds = 3; s.rounds = 2
    rollDay(s, at(9, 2))
    expect(s.rounds).toBe(0)
    expect(s.feeds).toBe(0)
  })
  it('the cat grows with age: young cat on day 10, adult on day 30, however often it was fed', () => {
    const s = fresh(at(9, 1))
    s.born = dayKey(at(9, 1))
    expect(rollDay(s, at(9, 9))).toBe(-1) // day 9
    expect(ageDays(s, at(9, 9))).toBe(8)
    expect(rollDay(s, at(9, 10))).toBe(1) // day 10
    expect(rollDay(s, at(9, 29))).toBe(-1) // day 29
    expect(rollDay(s, at(9, 30))).toBe(2) // day 30
  })
  it('gives old saves a birthday from the earliest day the cat was seen', () => {
    const s = parseSave(JSON.stringify({ name: 'Old', coins: 1, care: 0, log: { [dayKey(Date.now() - 3 * 864e5)]: { rounds: 1, a: {} } } }))
    expect(ageDays(s)).toBe(3)
    expect(parseSave(JSON.stringify({ name: 'Old', coins: 1, care: 2 })).born).toBe(dayKey(Date.now() - 2 * 864e5))
  })
})

describe('skill levels', () => {
  it('goes up after 4 of 5 right, down after 3 of 5 wrong, stays between 1 and 3', () => {
    const k = { r: 0, w: 0, lv: 1, rec: [1, 1, 0, 1, 1] }
    expect(updateLevel(k)).toBe('up')
    expect(k.lv).toBe(2)
    k.rec = [0, 0, 1, 0, 1]
    expect(updateLevel(k)).toBe('down')
    expect(k.lv).toBe(1)
    k.rec = [0, 0, 0, 0, 0]
    expect(updateLevel(k)).toBe(null)
    expect(k.lv).toBe(1)
  })
})

describe('moving progress', () => {
  it('a copied code loads the same game, including Arabic and Quran text', async () => {
    const { exportCode, parseCode } = await import('../src/state')
    const s = fresh(at(9))
    s.name = 'Kucing Ayu'; s.coins = 42; s.care = 3; s.set.surahs = [112, 113, 114]
    s.review.push({ id: 'x', due: 0, q: { skill: 'qnext', kind: 'k', q: 'q', say: 's', ans: 'قُلۡ هُوَ ٱللَّهُ أَحَدٌ', hint: 'h' } })
    const back = parseCode(exportCode(s))!
    expect(back).toEqual(s)
  })
  it('rejects text that is not a code', async () => {
    const { parseCode } = await import('../src/state')
    expect(parseCode('hello')).toBeNull()
    expect(parseCode('KITTY1:@@@')).toBeNull()
  })
})

describe('coin rounds for each kind of quiz', () => {
  it('counts homework and Arabic separately, and a new day resets them', async () => {
    const { fresh, roundsLeft, rollDay } = await import('../src/state')
    const s = fresh(new Date(2026, 11, 18, 9).getTime())
    s.set.limits = { homework: 20, arabic: 20, murojaah: 2, english: 2 }
    s.roundsBy = { homework: 20, arabic: 3 }
    expect(roundsLeft('homework', s)).toBe(0)
    expect(roundsLeft('arabic', s)).toBe(17)
    expect(roundsLeft('english', s)).toBe(2)
    rollDay(s, new Date(2026, 11, 19, 7).getTime())
    expect(roundsLeft('homework', s)).toBe(20)
  })
})
