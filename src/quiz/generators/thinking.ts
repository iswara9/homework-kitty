/** Thinking skills mixed into Homework: logic, shapes & space, big ideas (creativity), think it through (critical thinking). */
import type { Question } from '../../types'
import { R, pick, shuf } from '../../util'
import { CRITICAL, GROUPS, IDEAS, TRICKY_ODD } from '../thinking-data'
import { pickNew, type Used } from './shared'

const n4 = (L: number) => (L === 1 ? 3 : 4)

/* ------------------------------ logic ------------------------------ */

const NAMES = ['Ali', 'Budi', 'Sara', 'Dina', 'Eko', 'Rina', 'Omar', 'Lia']
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function oddOneOut(used: Used, L: number): Question {
  if (L >= 2 && R(2) === 0) {
    const t = pickNew(TRICKY_ODD, used, (x) => 'lt' + x.why)
    const odd = pick(t.odd)
    const opts = shuf([...shuf(t.same).slice(0, n4(L) - 1), odd])
    return {
      skill: 'logic', kind: 'Logic', q: 'Which one does NOT belong?', say: `Which one does not belong: ${opts.join(', ')}?`,
      opts, ans: odd, hint: 'Think: what do most of them have in common?', note: t.why,
    }
  }
  const g = pickNew(GROUPS, used, (x) => 'lg' + x.name)
  const other = pick(GROUPS.filter((x) => x !== g))
  const odd = pick(other.items)
  const opts = shuf([...shuf(g.items).slice(0, n4(L) - 1), odd])
  return {
    skill: 'logic', kind: 'Logic', q: 'Which one does NOT belong?', say: `Which one does not belong: ${opts.join(', ')}?`,
    opts, ans: odd, hint: `Most of them are ${g.name}.`, note: `The others are ${g.name}.`,
  }
}

function tallest(used: Used, L: number): Question {
  const k = L === 1 ? 2 : 3
  let who: string[], g = 0
  do { who = shuf(NAMES).slice(0, k) } while (used.has('lh' + who.join()) && g++ < 20)
  used.add('lh' + who.join())
  // who[0] is tallest … who[k-1] shortest
  const facts = []
  for (let i = 0; i < k - 1; i++) facts.push(`${who[i]} is taller than ${who[i + 1]}.`)
  if (L === 3) facts.reverse()
  const askShort = L === 1 ? R(2) === 0 : L === 3 && R(2) === 0
  const ans = askShort ? who[k - 1] : who[0]
  const word = L === 1 ? (askShort ? 'shorter' : 'taller') : askShort ? 'the shortest' : 'the tallest'
  const q = `${facts.join(' ')} Who is ${word}?`
  return {
    skill: 'logic', kind: 'Logic', q, say: q, opts: shuf(who), ans,
    hint: L === 1 ? 'Read it again slowly.' : 'Line them up from tall to short in your head.',
  }
}

function riddle(used: Used, L: number): Question {
  let q: string, ans: number
  if (L === 1) {
    const a = 1 + R(8)
    q = `I am a number. I am one more than ${a}. What am I?`; ans = a + 1
  } else if (L === 2) {
    const a = 2 + R(15)
    q = `I am a number. I am more than ${a - 1} and less than ${a + 1}. What am I?`; ans = a
  } else {
    const a = 2 * (3 + R(8))
    q = `I am an even number. I am more than ${a - 2} and less than ${a + 2}. What am I?`; ans = a
  }
  used.add('lr' + q)
  const s = new Set([ans])
  while (s.size < n4(L)) { const d = ans + (R(2) ? 1 : -1) * (1 + R(L === 3 ? 2 : 3)); if (d >= 0) s.add(d) }
  return {
    skill: 'logic', kind: 'Logic', q, say: q, opts: shuf([...s].map(String)), ans: String(ans),
    hint: L === 3 ? 'Even numbers are 2, 4, 6, 8, 10…' : 'Count on a number line in your head.',
  }
}

function days(used: Used, L: number): Question {
  const i = R(7)
  const ahead = L === 1 ? 1 : L === 2 ? pick([1, 2]) : pick([2, 3, -1])
  const ans = DAYS[(i + ahead + 7) % 7]
  const q = ahead === 1 ? `Today is ${DAYS[i]}. What day is tomorrow?`
    : ahead === -1 ? `Today is ${DAYS[i]}. What day was yesterday?`
    : `Today is ${DAYS[i]}. What day will it be in ${ahead} days?`
  used.add('ld' + q)
  const opts = new Set([ans])
  while (opts.size < n4(L)) opts.add(pick(DAYS))
  return {
    skill: 'logic', kind: 'Logic', q, say: q, opts: shuf([...opts]), ans,
    hint: 'Say the days in order: Monday, Tuesday, Wednesday…',
  }
}

export function genLogic(used: Used, L: number): Question {
  return pick([oddOneOut, oddOneOut, tallest, riddle, days])(used, L)
}

/* ------------------------------ shapes & space ------------------------------ */

const SHAPES: { name: string; draw: (x: number, c: string) => string }[] = [
  { name: 'circle', draw: (x, c) => `<circle cx="${x}" cy="40" r="22" fill="${c}"/>` },
  { name: 'square', draw: (x, c) => `<rect x="${x - 21}" y="19" width="42" height="42" rx="4" fill="${c}"/>` },
  { name: 'triangle', draw: (x, c) => `<path d="M${x} 16 L${x + 25} 62 L${x - 25} 62 Z" fill="${c}"/>` },
  { name: 'star', draw: (x, c) => `<path d="M${x} 15 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2z" fill="${c}"/>` },
  { name: 'heart', draw: (x, c) => `<path d="M${x} 62 C${x - 34} 40 ${x - 22} 12 ${x} 28 C${x + 22} 12 ${x + 34} 40 ${x} 62 Z" fill="${c}"/>` },
]
const COLOURS = ['#e85d75', '#3d7be0', '#f2b134', '#2fa86b', '#9b5de5']

function row(names: string[]): string {
  const w = names.length * 70 + 10
  const g = names.map((nm, i) => SHAPES.find((s) => s.name === nm)!.draw(45 + i * 70, COLOURS[i % COLOURS.length])).join('')
  return `<svg viewBox="0 0 ${w} 80" style="width:min(100%,${w * 1.1}px)" role="img" aria-label="${names.join(', ')}">${g}</svg>`
}

function shapeRow(used: Used, L: number): Question {
  const k = L === 1 ? 3 : L === 2 ? 4 : 5
  const names = shuf(SHAPES.map((s) => s.name)).slice(0, k)
  used.add('sr' + names.join())
  const types = L === 1 ? ['first', 'leftOf', 'rightOf'] : L === 2 ? ['leftOf', 'rightOf', 'between', 'last'] : ['between', 'countRight', 'swap', 'countLeft']
  const t = pick(types)
  let q: string, ans: string, opts: string[]
  const i = 1 + R(k - 2)
  if (t === 'first') { q = 'Which shape is first, on the far left?'; ans = names[0] }
  else if (t === 'last') { q = 'Which shape is last, on the far right?'; ans = names[k - 1] }
  else if (t === 'leftOf') { q = `Which shape is just to the LEFT of the ${names[i]}?`; ans = names[i - 1] }
  else if (t === 'rightOf') { q = `Which shape is just to the RIGHT of the ${names[i]}?`; ans = names[i + 1] }
  else if (t === 'between') { const j = 1 + R(k - 2); q = `Which shape is between the ${names[j - 1]} and the ${names[j + 1]}?`; ans = names[j] }
  else if (t === 'swap') { q = `The first shape moves to the end of the line. Which shape is first now?`; ans = names[1] }
  else {
    const j = R(k - 1)
    const right = t === 'countRight'
    const at = right ? j : k - 1 - j
    q = `How many shapes are to the ${right ? 'right' : 'left'} of the ${names[at]}?`
    ans = String(right ? k - 1 - at : at)
    opts = shuf([...new Set([ans, ...['0', '1', '2', '3', '4'].filter((x) => x !== ans)])].slice(0, 4))
    return { skill: 'spatial', kind: 'Shapes & space', q, say: q, pic: row(names), opts: shuf(opts), ans, hint: 'Point to each shape with your finger as you count.' }
  }
  opts = shuf([ans, ...shuf(names.filter((x) => x !== ans)).slice(0, n4(L) - 1)])
  return {
    skill: 'spatial', kind: 'Shapes & space', q, say: q, pic: row(names), opts, ans,
    hint: 'Your left hand makes an L shape with your thumb and finger.',
  }
}

const ARROWS = [{ s: '↑', w: 'up' }, { s: '→', w: 'right' }, { s: '↓', w: 'down' }, { s: '←', w: 'left' }]

function arrowTurn(used: Used, L: number): Question {
  const start = R(4)
  const turn = L === 1 ? 2 : L === 2 ? pick([1, 2]) : pick([1, 3])
  const clockwise = L < 3 || R(2) === 0
  const end = (start + (clockwise ? turn : -turn) + 8) % 4
  const how = turn === 2 ? 'turns halfway round' : turn === 1 ? `makes a quarter turn ${clockwise ? 'clockwise (like the hands of a clock)' : 'anticlockwise (the other way)'}`
    : `makes three quarter turns ${clockwise ? 'clockwise' : 'anticlockwise'}`
  const a = ARROWS[start]
  const q = `The arrow points ${a.w} ${a.s}. It ${how}. Where does it point now?`
  used.add('sa' + q)
  const opts = ARROWS.map((x) => `${x.s} ${x.w}`)
  return {
    skill: 'spatial', kind: 'Shapes & space', q, say: `The arrow points ${a.w}. It ${how}. Where does it point now?`,
    opts: L === 1 ? shuf([opts[end], opts[start], opts[(end + 1) % 4]]) : opts, ans: opts[end],
    hint: turn === 2 ? 'Halfway round means it points the opposite way.' : 'Turn your own arm slowly and see where it points.',
  }
}

function mirror(used: Used, L: number): Question {
  const pairs = [['b', 'd'], ['d', 'b'], ['p', 'q'], ['q', 'p']]
  const [x, y] = pickNew(pairs, used, (p) => 'sm' + p[0])
  const opts = L === 1 ? shuf([y, x, x === 'b' || x === 'd' ? 'p' : 'b']) : shuf(['b', 'd', 'p', 'q'])
  const q = `Hold the letter “${x}” up to a mirror. Which letter do you see?`
  return { skill: 'spatial', kind: 'Shapes & space', q, say: `Hold the letter ${x} up to a mirror. Which letter do you see?`, opts, ans: y, hint: 'A mirror swaps left and right, like a reflection in water.' }
}

function shapeFacts(used: Used, L: number): Question {
  const F = [
    { q: 'Which shape can roll?', ans: 'circle', wrong: ['square', 'triangle', 'star'] },
    { q: 'Which shape has 3 corners?', ans: 'triangle', wrong: ['square', 'circle', 'heart'] },
    { q: 'Which shape has 4 sides that are all the same?', ans: 'square', wrong: ['triangle', 'circle', 'star'] },
    { q: 'Which shape has no corners at all?', ans: 'circle', wrong: ['square', 'triangle', 'star'] },
    { q: 'A pizza is cut into 2 equal parts. What is each part?', ans: 'a half', wrong: ['a quarter', 'a whole', 'a third'] },
    { q: 'Two triangles are put together side by side. What shape can they make?', ans: 'a square', wrong: ['a circle', 'a heart', 'a star'] },
  ]
  const f = pickNew(F, used, (x) => 'sf' + x.q)
  return { skill: 'spatial', kind: 'Shapes & space', q: f.q, say: f.q, opts: shuf([f.ans, ...shuf(f.wrong).slice(0, n4(L) - 1)]), ans: f.ans, hint: 'Draw it in the air with your finger.' }
}

export function genSpatial(used: Used, L: number): Question {
  return pick([shapeRow, shapeRow, arrowTurn, mirror, shapeFacts])(used, L)
}

/* ------------------------------ big ideas (creativity) ------------------------------ */

/** Every sensible idea is right: only the silly one is wrong. */
export function genCreative(used: Used, L: number): Question {
  const it = pickNew(IDEAS, used, (x) => 'ci' + x.q)
  const good = shuf(it.good).slice(0, n4(L) - 1)
  const silly = pick(it.silly)
  const others = it.good.filter((g) => !good.includes(g))
  return {
    skill: 'create', kind: 'Big ideas', q: `${it.q} Every good idea wins!`, say: `${it.q} Pick any good idea!`,
    opts: shuf([...good, silly]), ans: good[0], oks: good,
    hint: 'Only one of these ideas is silly. Pick any of the others!',
    note: others.length ? `More good ideas: ${others.join(', ')}. Can you think of your own?` : 'Can you think of your own idea too?',
  }
}

/* ------------------------------ think it through (critical thinking) ------------------------------ */

export function genCritical(used: Used, L: number): Question {
  const pool = CRITICAL.filter((c) => c.L <= L && (L === 1 || c.L >= L - 1))
  const c = pickNew(pool.length ? pool : CRITICAL, used, (x) => 'cr' + x.q + x.ans)
  const opts = shuf([c.ans, ...shuf(c.wrong).slice(0, n4(L) - 1)])
  return {
    skill: 'critical', kind: 'Think it through', q: c.q, say: c.q, opts, ans: c.ans,
    hint: 'Think about what really happens in real life.', note: c.why,
  }
}
