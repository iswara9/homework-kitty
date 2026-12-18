/** Hamsters and rabbits in the room: where they sit, their poses, tapping them, and running around. */
import { art } from '../art'
import { PETS } from '../config'
import { sickLevel } from '../care'
import { S, asleep, save } from '../state'
import { sound } from '../sounds'
import type { Pet } from '../types'
import { $, R, clamp, now, pick } from '../util'

const NS = 'http://www.w3.org/2000/svg'
/** Places on the floor (stage coordinates; the cat stands at x 200, y 240). `back` ones are drawn behind the cat. */
const SLOTS = [
  { x: 34, y: 270, back: false }, { x: 372, y: 274, back: false }, { x: 104, y: 284, back: false },
  { x: 345, y: 236, back: true }, { x: 84, y: 236, back: true },
]
/** Picture size: a rabbit is bigger than a hamster, both smaller than the cat (200). */
const SIZE: Record<Pet['kind'], number> = { hamster: 64, rabbit: 84 }
/** Feet sit at 980 of 1024 in the pictures (see prepare_pets.py). */
const FEET = 980 / 1024

type Pose = 'sit' | 'happy' | 'sick' | 'eat' | 'sleep' | 'run-1' | 'run-2'
const eatingUntil = new Map<string, number>()
const happyUntil = new Map<string, number>()
const running = new Set<string>()
const lastLove = new Map<string, number>()

const els = new Map<string, { g: SVGGElement; body: SVGGElement; img: SVGImageElement; x: number; y: number }>()

/** Preload every picture once, so switching poses never flashes. */
function preload(): void {
  for (const k of Object.keys(PETS)) for (const p of ['sit', 'happy', 'sick', 'eat', 'sleep', 'run-1', 'run-2']) {
    const i = new Image(); i.src = art(`${k}-${p}`)
  }
}

function poseOf(p: Pet): Pose {
  const t = now()
  if (p.sick) return 'sick'
  if ((eatingUntil.get(p.id) ?? 0) > t) return 'eat'
  if (asleep()) return 'sleep'
  if ((happyUntil.get(p.id) ?? 0) > t) return 'happy'
  return 'sit'
}

function make(p: Pet, x: number, y: number) {
  const g = document.createElementNS(NS, 'g') as SVGGElement
  g.setAttribute('class', 'pet')
  g.setAttribute('role', 'button')
  g.setAttribute('aria-label', PETS[p.kind].name)
  const s = SIZE[p.kind]
  const shadow = document.createElementNS(NS, 'ellipse')
  shadow.setAttribute('rx', String(s * 0.32)); shadow.setAttribute('ry', '4'); shadow.setAttribute('fill', '#000'); shadow.setAttribute('opacity', '.13')
  const body = document.createElementNS(NS, 'g') as SVGGElement
  const img = document.createElementNS(NS, 'image') as SVGImageElement
  img.setAttribute('x', String(-s / 2)); img.setAttribute('y', String(-s * FEET))
  img.setAttribute('width', String(s)); img.setAttribute('height', String(s))
  body.appendChild(img)
  g.append(shadow, body)
  g.addEventListener('pointerup', () => tapPet(p.id))
  const e = { g, body, img, x, y }
  place(e, x, y)
  return e
}

function place(e: { g: SVGGElement; x: number; y: number }, x: number, y: number): void {
  e.x = x; e.y = y
  e.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y})`)
}

/** Draw every pet in its place and pose. */
export function renderPets(): void {
  const front = $<SVGGElement>('petsFront'), back = $<SVGGElement>('petsBack')
  for (const [id, e] of els) if (!S.pets.some((p) => p.id === id)) { e.g.remove(); els.delete(id) }
  S.pets.forEach((p, i) => {
    const slot = SLOTS[i % SLOTS.length]
    let e = els.get(p.id)
    if (!e) { e = make(p, slot.x, slot.y); els.set(p.id, e) }
    const parent = slot.back ? back : front
    if (!running.has(p.id)) {
      if (e.g.parentNode !== parent) parent.appendChild(e.g)
      if (e.x !== slot.x || e.y !== slot.y) place(e, slot.x, slot.y)
      e.body.removeAttribute('transform')
      e.img.setAttribute('href', art(`${p.kind}-${poseOf(p)}`))
    }
    e.g.classList.toggle('sad', !p.sick && p.full < 25)
  })
}

/** Show the eating pose for pets that just ate. */
export function petsAte(ids: string[]): void {
  const until = now() + 2200
  for (const id of ids) eatingUntil.set(id, until)
  renderPets()
  setTimeout(renderPets, 2300)
}

function heartAt(x: number, y: number): void {
  const el = document.createElementNS(NS, 'image')
  el.setAttribute('href', art('heart'))
  el.setAttribute('x', String(x - 10)); el.setAttribute('y', String(y)); el.setAttribute('width', '20'); el.setAttribute('height', '20')
  el.setAttribute('class', 'pop')
  el.style.transformOrigin = `${x}px ${y + 10}px`
  $('fx').appendChild(el)
  setTimeout(() => el.remove(), 1200)
}

let sayFn: (t: string) => void = () => {}
/** The room's speech bubble (set by the scene, so this module doesn't import it back). */
export function setPetSay(fn: (t: string) => void): void { sayFn = fn }

function tapPet(id: string): void {
  const p = S.pets.find((x) => x.id === id)
  const e = els.get(id)
  if (!p || !e) return
  const name = PETS[p.kind].name.toLowerCase()
  if (asleep() && !p.sick) { sayFn(`Shh… the ${name} is sleeping.`); return }
  if (p.sick) {
    sayFn(sickLevel(p) === 2 ? `The ${name} is very, very sick! Buy medicine today!` : `The ${name} feels sick. Medicine is in the shop.`)
    return
  }
  const t = now()
  if (t - (lastLove.get(id) ?? 0) > 900) {
    lastLove.set(id, t)
    p.happy = clamp(p.happy + 6, 0, 100)
    save()
  }
  happyUntil.set(id, t + 1500)
  sound(PETS[p.kind].sound as 'hamster-squeak' | 'rabbit-sound')
  heartAt(e.x, e.y - SIZE[p.kind] * 0.9)
  sayFn(p.kind === 'hamster' ? pick(['Squeak squeak!', 'Squeak! I love you!', 'Hehe, that tickles my cheeks!']) : pick(['Hop hop! I love you!', 'Twitch twitch!', 'Mmm, soft pats!']))
  renderPets()
  setTimeout(renderPets, 1600)
}

/** Pets run around much more often than the cat, all over the room: a few dashes to random spots, then home. */
const FLOOR = { left: -10, right: 420, back: 218, front: 288 }
const SPEED: Record<Pet['kind'], number> = { hamster: 150, rabbit: 190 }

function runSomeone(): void {
  setTimeout(runSomeone, 3000 + R(4500))
  if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches || asleep()) return
  const ready = S.pets.filter((p) => !p.sick && p.full >= 25 && !running.has(p.id) && poseOf(p) === 'sit')
  if (!ready.length) return
  const p = pick(ready)
  const e = els.get(p.id)
  if (!e) return
  const home = { x: e.x, y: e.y }
  // 2–3 random spots anywhere on the floor, then back home
  const stops = Array.from({ length: 2 + R(2) }, () => ({
    x: FLOOR.left + R(FLOOR.right - FLOOR.left), y: FLOOR.back + R(FLOOR.front - FLOOR.back),
  }))
  stops.push(home)
  const legs: { from: { x: number; y: number }; to: { x: number; y: number }; ms: number }[] = []
  let at = home
  for (const to of stops) {
    legs.push({ from: at, to, ms: Math.max(450, (Math.hypot(to.x - at.x, to.y - at.y) / SPEED[p.kind]) * 1000) })
    at = to
  }
  running.add(p.id)
  const front = $<SVGGElement>('petsFront'), back = $<SVGGElement>('petsBack')
  const pause = 300
  let leg = 0, legStart = performance.now(), facing = 1
  const tick = (ts: number) => {
    if (!S.pets.includes(p)) { running.delete(p.id); return }
    const L = legs[leg]
    const el = ts - legStart
    let x: number, y: number, moving: boolean
    if (el < L.ms) {
      const k = ease(el / L.ms)
      x = L.from.x + (L.to.x - L.from.x) * k
      y = L.from.y + (L.to.y - L.from.y) * k
      moving = true
      if (Math.abs(L.to.x - L.from.x) > 2) facing = Math.sign(L.to.x - L.from.x)
    } else if (el < L.ms + pause && leg < legs.length - 1) {
      x = L.to.x; y = L.to.y; moving = false
    } else {
      leg++
      legStart = ts
      if (leg >= legs.length) {
        running.delete(p.id)
        place(e, home.x, home.y)
        renderPets()
        return
      }
      requestAnimationFrame(tick)
      return
    }
    place(e, x, Math.round(y))
    // further back = a little smaller, and behind the cat
    const depth = 0.86 + ((y - FLOOR.back) / (FLOOR.front - FLOOR.back)) * 0.22
    const parent = y < 246 ? back : front
    if (e.g.parentNode !== parent) parent.appendChild(e.g)
    const frame = moving ? (Math.floor(ts / 140) % 2 ? 'run-2' : 'run-1') : 'sit'
    e.img.setAttribute('href', art(`${p.kind}-${frame}`))
    // running pictures face right: mirror them when running left
    e.body.setAttribute('transform', `scale(${(moving && facing < 0 ? -1 : 1) * depth} ${depth})`)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
const ease = (k: number): number => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2)

export function initPets(): void {
  preload()
  setTimeout(runSomeone, 4000)
}
