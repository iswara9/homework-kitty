import { describe, expect, it } from 'vitest'
import { CFG, PETS } from '../src/config'
import { adoptCat, blanketInUse, buyBlanket, buyPet, cure, feedAll, foodNeeded, sickLevel } from '../src/care'
import { advance, fmt, fresh, parseCode, exportCode, parseSave, rollDay, sim } from '../src/state'

const at = (h: number, day = 1) => new Date(2026, 11, day, h, 0, 0).getTime()

describe('pets in the shop', () => {
  it('buys hamsters and rabbits up to 5', () => {
    const s = fresh(at(9))
    s.coins = 1000
    for (let i = 0; i < 5; i++) expect(buyPet(s, i % 2 ? 'rabbit' : 'hamster')).not.toBeNull()
    expect(buyPet(s, 'hamster')).toBeNull()
    expect(s.pets).toHaveLength(5)
    expect(s.coins).toBe(1000 - 3 * PETS.hamster.price - 2 * PETS.rabbit.price)
  })
  it('needs enough coins', () => {
    const s = fresh(at(9))
    s.coins = 44
    expect(buyPet(s, 'hamster')).toBeNull()
    expect(s.coins).toBe(44)
  })
})

describe('feeding everyone', () => {
  it('feeds the cat first, then the pets, with their own portions', () => {
    const s = fresh(at(9))
    s.coins = 500; buyPet(s, 'hamster'); buyPet(s, 'rabbit')
    s.full = 20; s.pets.forEach((p) => (p.full = 20))
    s.food = 10
    expect(foodNeeded(s)).toBe(0.5 + 0.25 + 0.5)
    const r = feedAll(s)
    expect(r.cat).toBe(true)
    expect(r.pets).toHaveLength(2)
    expect(s.food).toBe(10 - 1.25)
    expect(fmt(s.food)).toBe('8¾')
  })
  it('the cat eats first when food is short', () => {
    const s = fresh(at(9))
    s.coins = 500; buyPet(s, 'rabbit')
    s.full = 10; s.pets[0].full = 10; s.food = 0.5
    const r = feedAll(s)
    expect(r.cat).toBe(true)
    expect(r.pets).toHaveLength(0)
    expect(r.short).toBe(true)
  })
  it('nobody eats when everyone is full', () => {
    const s = fresh(at(9))
    s.full = 90
    expect(feedAll(s).allFull).toBe(true)
  })
})

describe('sick for 3 days', () => {
  it('warns after 1 and 2 days and dies after 3 without medicine', () => {
    const s = fresh(at(9))
    s.full = 0; s.empty = 6; s.sick = true
    sim(s, 24, at(9))
    expect(s.alive).toBe(true)
    expect(sickLevel(s)).toBe(1)
    sim(s, 24, at(9, 2))
    expect(sickLevel(s)).toBe(2)
    sim(s, 24.5, at(9, 3))
    expect(s.alive).toBe(false)
    expect(s.news[0]).toMatch(/passed away/)
  })
  it('a pet that stays sick is removed, the others stay', () => {
    const s = fresh(at(9))
    s.coins = 500; buyPet(s, 'hamster'); buyPet(s, 'rabbit')
    s.pets[0].sick = true; s.pets[0].full = 0
    s.pets[1].full = 100
    s.full = 100
    // feed the cat and the rabbit every 8 hours for 3 days
    for (let i = 0; i < 10; i++) {
      sim(s, 8, at(9) + i * 8 * 36e5)
      s.full = 100; s.pets.forEach((p) => { if (p.kind === 'rabbit') p.full = 100 })
    }
    expect(s.pets.map((p) => p.kind)).toEqual(['rabbit'])
    expect(s.alive).toBe(true)
    expect(s.news).toHaveLength(1)
  })
  it('medicine resets the count', () => {
    const s = fresh(at(9))
    s.sick = true; s.sickHours = 60; s.coins = 10
    expect(cure(s, 'cat')).toBe(true)
    expect(s.sick).toBe(false)
    expect(s.sickHours).toBe(0)
    expect(s.coins).toBe(10 - CFG.MED_PRICE)
  })
  it('pet medicine is cheaper', () => {
    const s = fresh(at(9))
    s.coins = 100; const p = buyPet(s, 'hamster')!
    p.sick = true
    const before = s.coins
    expect(cure(s, p.id)).toBe(true)
    expect(before - s.coins).toBe(PETS.hamster.med)
  })
})

describe('vacation mode', () => {
  it('pauses hunger and sickness', () => {
    const s = fresh(at(9))
    s.set.vacation = true
    s.full = 50; s.sick = true; s.sickHours = 70
    advance(s, at(9, 10))
    expect(s.full).toBe(50)
    expect(s.alive).toBe(true)
    expect(s.last).toBe(at(9, 10))
  })
  it('without vacation a long absence counts', () => {
    const s = fresh(at(9))
    advance(s, at(9, 10))
    expect(s.alive).toBe(false)
  })
})

describe('a new cat', () => {
  it('costs 100 coins and keeps coins, pets and stickers', () => {
    const s = fresh(at(9))
    s.alive = false; s.coins = 150; s.stage = 2; s.sk = { math: { r: 5, w: 1, lv: 2, rec: [] } }
    s.pets.push({ id: 'p1', kind: 'rabbit', full: 50, happy: 50, sick: false, empty: 0, sickHours: 0 })
    expect(adoptCat(s, 'Luna', at(9, 5))).toBe(true)
    expect(s.alive).toBe(true)
    expect(s.name).toBe('Luna')
    expect(s.stage).toBe(0)
    expect(s.coins).toBe(50)
    expect(s.pets).toHaveLength(1)
    expect(s.sk.math?.r).toBe(5)
  })
  it('cannot adopt while the cat is alive or without coins', () => {
    const s = fresh(at(9))
    s.coins = 500
    expect(adoptCat(s, 'Luna')).toBe(false)
    s.alive = false; s.coins = 99
    expect(adoptCat(s, 'Luna')).toBe(false)
  })
})

describe('blankets', () => {
  it('buys once, then changes colour for free; the fluffy bed is used first', () => {
    const s = fresh(at(9))
    s.coins = 100
    expect(buyBlanket(s, 'basic', { style: 'plain', a: '#8cb0f0', b: '#ffffff' })).toBe(true)
    expect(s.coins).toBe(70)
    const mix = { style: 'mix' as const, a: '#f7a8c4', b: '#c4a8f0' }
    expect(buyBlanket(s, 'basic', mix)).toBe(true)
    expect(s.coins).toBe(70)
    expect(blanketInUse(s)).toEqual({ kind: 'basic', look: mix })
    expect(buyBlanket(s, 'premium', { style: 'rainbow', a: '#ffffff', b: '#ffffff' })).toBe(true)
    expect(blanketInUse(s)?.kind).toBe('premium')
  })
  it('the cat wakes up happier with a blanket', () => {
    const s = fresh(at(9))
    s.happy = 50; s.blankets.basic = { style: 'plain', a: '#8cb0f0', b: '#ffffff' }
    rollDay(s, at(7, 2))
    expect(s.happy).toBe(50 + CFG.BLANKET_HAPPY)
  })
})

describe('saved games and progress codes', () => {
  it('old saves get a living cat and no pets', () => {
    const s = parseSave(JSON.stringify({ name: 'Mochi', coins: 3 }))
    expect(s.alive).toBe(true)
    expect(s.pets).toEqual([])
    expect(s.blankets).toEqual({})
  })
  it('drops bad pets and blankets from a pasted code', () => {
    const s = parseSave(JSON.stringify({
      name: 'X', coins: 1,
      pets: [{ kind: 'dragon' }, { kind: 'hamster', id: '<script>', full: 'lots', sick: 'yes' }, ...Array(9).fill({ kind: 'rabbit' })],
      blankets: { basic: 'red', premium: 'blue', extra: 'pink' },
    }))
    expect(s.pets).toHaveLength(CFG.MAX_PETS)
    expect(s.pets[0].kind).toBe('hamster')
    expect(s.pets[0].id).toMatch(/^[a-z0-9-]+$/)
    expect(s.pets[0].full).toBe(80)
    expect(s.pets[0].sick).toBe(false)
    // old saves kept a colour name: it becomes the same colour
    expect(s.blankets).toEqual({ premium: { style: 'plain', a: '#8cc4f0', b: '#ffffff' } })
    const bad = parseSave(JSON.stringify({ name: 'X', blankets: { basic: { style: 'plain', a: 'url(javascript:x)' }, premium: { style: 'mix', a: '#ABCDEF', b: '<b>' } } }))
    expect(bad.blankets).toEqual({ premium: { style: 'mix', a: '#abcdef', b: '#ffffff' } })
  })
  it('moving progress keeps pets and blankets', () => {
    const s = fresh(at(9))
    s.coins = 200; buyPet(s, 'rabbit'); buyBlanket(s, 'basic', { style: 'stripes', a: '#9bd8a0', b: '#f5d76e' })
    const back = parseCode(exportCode(s))!
    expect(back.pets[0].kind).toBe('rabbit')
    expect(back.blankets.basic).toEqual({ style: 'stripes', a: '#9bd8a0', b: '#f5d76e' })
  })
})
