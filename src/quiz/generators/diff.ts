/** Spot the difference: two pictures side by side; the child taps the one thing that changed. */
import { art } from '../../art'
import type { Question } from '../../types'
import { R, pick, shuf } from '../../util'
import type { Used } from './shared'

type Change = 'missing' | 'extra' | 'colour' | 'bigger' | 'swap' | 'turned'

interface Item { kind: string; x: number; y: number; colour: string; size: number; flip?: boolean }

const COLOURS: Record<string, string> = { red: '#e85d75', blue: '#3d7be0', yellow: '#f2b134', green: '#2fa86b', purple: '#9b5de5' }
const SHAPES = ['circle', 'square', 'triangle', 'heart']
/** Pictures that look different when turned around. */
const PICS: Record<string, string> = { apple: 'count-apple', fish: 'count-fish', bowl: 'icon-feed', bag: 'food-bag', yarn: 'icon-play' }
const TURNABLE = ['fish', 'yarn']
const NAME: Record<string, string> = { circle: 'circle', square: 'square', triangle: 'triangle', heart: 'heart', apple: 'apple', fish: 'fish', bowl: 'bowl', bag: 'food bag', yarn: 'ball of yarn' }

const W = 160, H = 130, GAP = 16

function draw(it: Item): string {
  const s = 17 * it.size
  const t = `translate(${it.x} ${it.y})`
  if (it.kind in PICS) {
    return `<g transform="${t}${it.flip ? ' scale(-1 1)' : ''}"><image href="${art(PICS[it.kind])}" x="${-s * 1.2}" y="${-s * 1.2}" width="${s * 2.4}" height="${s * 2.4}"/></g>`
  }
  const c = it.colour
  if (it.kind === 'circle') return `<g transform="${t}"><circle r="${s}" fill="${c}"/></g>`
  if (it.kind === 'square') return `<g transform="${t}"><rect x="${-s * 0.9}" y="${-s * 0.9}" width="${s * 1.8}" height="${s * 1.8}" rx="3" fill="${c}"/></g>`
  if (it.kind === 'triangle') return `<g transform="${t}"><path d="M0 ${-s} L${s * 1.05} ${s * 0.85} L${-s * 1.05} ${s * 0.85}Z" fill="${c}"/></g>`
  return `<g transform="${t}"><path d="M0 ${s} C${-s * 1.6} ${-s * 0.1} ${-s * 0.9} ${-s * 1.4} 0 ${-s * 0.45} C${s * 0.9} ${-s * 1.4} ${s * 1.6} ${-s * 0.1} 0 ${s}Z" fill="${c}"/></g>`
}

function panel(items: Item[], dx: number): string {
  return `<g transform="translate(${dx} 0)"><rect width="${W}" height="${H}" rx="14" fill="#fffdf8" stroke="#e8d9c8" stroke-width="2"/>${items.map(draw).join('')}</g>`
}

/** A random item; pictures only where `pics` is true. */
function randomItem(x: number, y: number, pics: boolean, size = 1): Item {
  const kind = pics && R(2) ? pick(Object.keys(PICS)) : pick(SHAPES)
  return { kind, x, y, colour: pick(Object.values(COLOURS)), size }
}

export function genDiff(used: Used, L: number): Question {
  const cols = L === 1 ? 2 : L === 2 ? 3 : 4, rows = 2
  const count = L === 1 ? 4 : L === 2 ? 5 : 7
  // a grid of spots, a little jiggled so it looks less regular
  // kept inside a margin so nothing is cut off at the picture's edge; smaller things when there are more of them
  const PAD = 22, base = L === 3 ? 0.78 : 1
  const spots = shuf(Array.from({ length: cols * rows }, (_, i) => ({
    x: Math.round(PAD + ((W - 2 * PAD) / (cols - 1)) * (i % cols) + (R(7) - 3)),
    y: Math.round(PAD + 6 + (H - 2 * PAD - 12) * Math.floor(i / cols) + (R(7) - 3)),
  })))
  const left: Item[] = spots.slice(0, count).map((p) => randomItem(p.x, p.y, true, base))
  const free = spots.slice(count)
  const changes: Change[] = L === 1 ? ['missing', 'extra'] : L === 2 ? ['missing', 'extra', 'colour', 'bigger'] : ['missing', 'colour', 'bigger', 'swap', 'turned']
  let change = pick(changes)
  if (change === 'extra' && !free.length) change = 'missing'
  const right: Item[] = left.map((x) => ({ ...x }))
  let i = R(left.length)
  let spot: { x: number; y: number }
  let ans: string
  if (change === 'turned') {
    const t = right.findIndex((x) => TURNABLE.includes(x.kind))
    if (t < 0) { right[i] = { ...right[i], kind: 'fish', colour: '' }; left[i] = { ...left[i], kind: 'fish' } } else i = t
  }
  if (change === 'colour') {
    const t = right.findIndex((x) => SHAPES.includes(x.kind))
    if (t < 0) { left[i] = { ...left[i], kind: 'circle' }; right[i] = { ...left[i] } } else i = t
  }
  const it = right[i]
  spot = { x: it.x, y: it.y }
  const nm = NAME[it.kind]
  switch (change) {
    case 'missing':
      right.splice(i, 1)
      ans = `the ${nm} is missing`
      break
    case 'extra': {
      const p = free[0]
      const add = randomItem(p.x, p.y, true, base)
      right.push(add)
      spot = p
      ans = `there is an extra ${NAME[add.kind]}`
      break
    }
    case 'colour': {
      const now = Object.entries(COLOURS).find(([, v]) => v === it.colour)?.[0]
      const [name, hex] = pick(Object.entries(COLOURS).filter(([k]) => k !== now))
      it.colour = hex
      ans = `the ${nm} turned ${name}`
      break
    }
    case 'bigger':
      it.size = base * (L === 3 ? 1.4 : 1.6)
      ans = `the ${nm} got bigger`
      break
    case 'swap': {
      const other = pick([...SHAPES, ...Object.keys(PICS)].filter((k) => k !== it.kind))
      it.kind = other
      ans = `the ${nm} became a ${NAME[other]}`
      break
    }
    default:
      it.flip = !it.flip
      ans = `the ${nm} turned around`
  }
  // tap targets: the changed spot in both pictures (generous circles), and the rest of each picture
  const r = L === 3 ? 19 : 24
  const hit = (dx: number) => `<rect class="hit" data-hit="no" x="${dx}" width="${W}" height="${H}" rx="14" fill="transparent"/>`
    + `<circle class="hit" data-hit="ok" cx="${dx + spot.x}" cy="${spot.y}" r="${r}" fill="transparent"/>`
    + `<circle class="ring" cx="${dx + spot.x}" cy="${spot.y}" r="${r + 3}" fill="none" stroke="#e0473d" stroke-width="4"/>`
  const pic = `<svg class="diff" viewBox="0 0 ${W * 2 + GAP} ${H}" style="width:min(100%,520px)" role="img" aria-label="Two pictures">${panel(left, 0)}${panel(right, W + GAP)}${hit(0)}${hit(W + GAP)}</svg>`
  used.add('df' + ans + count)
  return {
    skill: 'diff', kind: 'Spot the difference', q: 'Find what is different and tap it!', say: 'Look at both pictures. Find what is different and tap it!',
    pic, tap: true, ans,
    hint: L === 1 ? 'Count the things in each picture.' : 'Look at one thing at a time: its colour, its size and which way it faces.',
  }
}
