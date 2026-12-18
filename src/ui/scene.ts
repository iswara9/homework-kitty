/** The room: drawing the cat, its moods, and everything the child can do directly to it. */
import sceneSvg from './scene.svg?raw'
import { applyArt, art, hasArt } from '../art'
import { beep, giggle } from '../audio'
import { CFG, PETS, STAGES } from '../config'
import { blanketInUse, feedAll, foodNeeded, sickLevel } from '../care'
import { stickerCount } from '../skills'
import { S, advance, ageDays, roundsLeft, asleep, fmt, hourTxt, mood, rollDay, save } from '../state'
import { meow, sound } from '../sounds'
import { listen, stopListening, voiceUsable } from '../voice/listen'
import { heardName } from '../voice/match'
import type { Needs } from '../types'
import { $, R, clamp, esc, now, pick } from '../util'
import { initPets, petsAte, renderPets, setPetSay } from './pets'
import { blanketURL } from './blanket'
import { X, isOpen, openSheet, toast } from './sheet'

let eating = false
/** While the child pats or tickles the cat, it shows that mood. */
let touch: 'love' | 'laugh' | null = null
let react: string | null = null
let reactTimer: number | undefined
let lastLove = 0
/** The cat just answered a call: show the "you called me?" pose. */
let called = false

export function mountScene(): void {
  $('say').insertAdjacentHTML('beforebegin', sceneSvg)
  applyArt($('scene').parentElement!)
  // the "you called me?" picture is optional: until it arrives the cat uses its happy face
  $<SVGImageElement>('calledImg').setAttribute('href', art(hasArt('cat-called') ? 'cat-called' : 'cat-love'))
  initTouch()
  setPetSay((t) => say(t))
  initPets()
  setTimeout(maybeRun, 12000)
}

/** Bring the game up to the current time, then redraw. */
export function tick(): void {
  const t = now()
  advance(S, t)
  const grew = rollDay(S, t)
  save()
  render()
  if (grew >= 0) setTimeout(() => grewUp(grew), 600)
  showNews()
}

/** Gentle message when an animal died while the game was closed (or open). */
function showNews(): void {
  if (!S.news.length || isOpen()) return
  const items = S.news.slice()
  openSheet(`<div class="sh-top"><h2>Sad news</h2>${X}</div>
 ${items.map((t) => `<p class="lead">${esc(t)}</p>`).join('')}
 <p>When a pet is sick, buy medicine in the shop quickly. ${S.alive ? '' : `You can adopt a new cat in the shop for ${CFG.CAT_PRICE} coins.`}</p>
 <button class="big" data-close>OK</button>`, undefined, () => { S.news = []; save(); render() })
}

/** Show a short speech bubble for `ms` milliseconds. */
export function say(t: string, ms = 2200): void {
  react = t
  clearTimeout(reactTimer)
  reactTimer = window.setTimeout(() => { react = null; render() }, ms)
  render()
}

/** The room picture follows the device's clock: sunrise, day, sunset, night. */
const ROOMS = { sunrise: 'room-sunrise', day: 'room-day', sunset: 'room-sunset', night: 'room-night' }
let roomNow = ''
function skyNow(): void {
  const h = new Date().getHours()
  const room = h >= 5 && h < 7 ? ROOMS.sunrise : h >= 7 && h < 17 ? ROOMS.day : h >= 17 && h < 19 ? ROOMS.sunset : ROOMS.night
  if (room !== roomNow) { roomNow = room; $<SVGImageElement>('roomImg').setAttribute('href', art(room)) }
}

export function render(): void {
  skyNow()
  const app = document.querySelector('.app')!
  app.classList.toggle('noCat', !S.alive)
  app.classList.toggle('vacation', S.set.vacation)
  $('catName').textContent = S.alive ? S.name : 'No cat'
  $('coins').textContent = String(S.coins)
  $('food').textContent = fmt(S.food)
  $('stkN').textContent = String(stickerCount())
  const st = STAGES[S.stage]
  const sz = `translate(200 240) scale(${st.size}) translate(-200 -240)`
  $<SVGElement>('sizer').setAttribute('transform', sz)
  $('stageT').textContent = S.alive ? `${st.name} · day ${ageDays(S) + 1}` : 'Adopt one in the shop'
  const night = asleep()
  const m = eating ? 'eat' : called && !S.sick && !night ? 'called' : react && touch && !S.sick && !night ? touch : mood()
  $<SVGElement>('scene').setAttribute('class', 'mood-' + m)
  $<SVGElement>('mover').style.display = S.alive ? '' : 'none'
  // at night the cat sleeps on its blanket
  const bl = blanketInUse(S)
  const showBlanket = !!bl && S.alive && night
  $<SVGElement>('blanketG').style.display = showBlanket ? '' : 'none'
  if (bl) {
    $<SVGElement>('blanketG').setAttribute('transform', sz)
    $<SVGImageElement>('blanket').setAttribute('href', blanketURL(bl.kind, bl.look, render) || art('blanket-' + bl.kind))
  }
  renderPets()

  const bar = (b: string, t: string, v: number, txt: string) => {
    $(b).style.width = v + '%'
    $(b).style.background = v < 25 ? 'var(--warn)' : v < 55 ? 'var(--gold)' : 'var(--good)'
    $(t).textContent = txt
  }
  bar('fullB', 'fullT', Math.round(S.full), Math.round(S.full) + '%')
  bar('hapB', 'hapT', Math.round(S.happy), Math.round(S.happy) + '%')
  const lvl = sickLevel(S)
  bar('hltB', 'hltT', S.sick ? (lvl === 2 ? 5 : lvl === 1 ? 10 : 15) : 100, S.sick ? (lvl ? 'Very sick' : 'Sick') : 'Good')

  const need = foodNeeded(S)
  $('feedSub').textContent = need === 0 ? `Everyone is full · ${fmt(S.food)} left` : S.food >= need ? `Needs ${fmt(need)} · ${fmt(S.food)} left` : S.food > 0 ? `Needs ${fmt(need)} · only ${fmt(S.food)}` : 'Not enough food!'
  $('playSub').textContent = night ? 'Shh… sleeping' : 'Chase the yarn'
  const left = roundsLeft('homework')
  $('quizSub').textContent = night ? 'Opens at ' + hourTxt(S.set.wake) : left > 0 ? `${left} coin round${left > 1 ? 's' : ''} left` : 'Practice for fun'
  $('quranSub').textContent = night ? 'Opens at ' + hourTxt(S.set.wake) : 'Juz 30 · Arabic · English'

  const n = S.name
  // the sickest animal first: it needs medicine before it is too late
  const petName = (k: keyof typeof PETS) => 'Your ' + PETS[k].name.toLowerCase()
  const sickest = [...(S.alive ? [{ who: n, a: S as Needs }] : []), ...S.pets.map((p) => ({ who: petName(p.kind), a: p }))]
    .filter((x) => x.a.sick).sort((a, b) => b.a.sickHours - a.a.sickHours)[0]
  const hungryPet = S.pets.find((p) => p.full < 25)
  let msg: string
  if (react) msg = react
  else if (eating) msg = night ? 'Yawn… yum. Thank you!' : 'Yum yum! Thank you!'
  else if (S.set.vacation) msg = 'On vacation! Everyone is resting until a grown-up ends the vacation.'
  else if (sickest && sickLevel(sickest.a) === 2) msg = `${sickest.who} is very, very sick! Buy medicine today!`
  else if (sickest && sickLevel(sickest.a) === 1) msg = `${sickest.who} is very sick. Medicine is in the shop!`
  else if (!S.alive) msg = S.pets.length ? `Your pets miss having a cat. Adopt a new cat in the shop (${CFG.CAT_PRICE} coins).` : `The room is empty. Adopt a cat in the shop (${CFG.CAT_PRICE} coins).`
  else if (S.sick) msg = n + ' feels sick. Buy medicine in the shop.'
  else if (sickest) msg = sickest.who + ' feels sick. Buy medicine in the shop.'
  else if (night) msg = S.full < 25 ? n + ' is sleeping, but a little hungry. Zzz…' : 'Zzz… ' + n + ' is sleeping. See you in the morning!'
  else if (S.full <= 0) msg = n + ' is very hungry!'
  else if (S.full < 25) msg = n + ' is hungry. Time to eat!'
  else if (hungryPet) msg = petName(hungryPet.kind) + ' is hungry. Tap Feed!'
  else if (S.happy < 35) msg = n + ' is sad. Pet ' + n + ' or do homework!'
  else if (S.food === 0) msg = 'Out of food! Do homework to earn coins.'
  else if (left <= 0) msg = 'You finished your homework today. Let’s play!'
  else msg = ['Pat me or tickle me!', 'Meow! I love you!', 'Purr… I feel great!', 'Let’s do homework together!'][Math.floor(now() / 9e4) % 4]
  $('say').textContent = msg
}

/** Floating heart above the cat. */
export function fx(): void {
  const x = 172 + Math.random() * 56
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'image')
  el.setAttribute('href', art('heart'))
  // just above the cat's head, which is lower for a small kitten
  const y = Math.round(240 - 190 * STAGES[S.stage].size)
  el.setAttribute('x', String(x - 12)); el.setAttribute('y', String(y)); el.setAttribute('width', '24'); el.setAttribute('height', '24')
  el.setAttribute('class', 'pop')
  el.style.transformOrigin = `${x}px ${y + 12}px`
  $('fx').appendChild(el)
  setTimeout(() => el.remove(), 1200)
}

export function grewUp(st: number): void {
  render()
  say(st === 1 ? 'Look! I’m a big kitty now!' : 'I’m all grown up! Thank you for taking care of me!', 4000)
  for (let i = 0; i < 6; i++) setTimeout(fx, i * 180)
  beep(true)
  toast(S.name + ' grew into ' + (st === 1 ? 'a young cat' : 'an adult cat') + '!')
}

/* ---------- actions ---------- */
export function feed(): void {
  tick()
  if (S.food <= 0 && foodNeeded(S) > 0) { toast('Out of food. Visit the shop!'); return }
  const r = feedAll(S)
  if (r.allFull) { toast((S.pets.length ? 'Everyone is' : S.name + ' is') + ' full right now. Come back later!'); return }
  if (!r.cat && !r.pets.length) { toast('Not enough food. Visit the shop!'); return }
  save()
  if (r.short) toast('Not enough food for everyone. Buy more in the shop!')
  if (r.pets.length) petsAte(r.pets.map((p) => p.id))
  beep(true)
  if (!r.cat) { render(); return }
  meow()
  eating = true
  $<SVGElement>('kibble').style.display = ''; $<SVGElement>('bowlEmpty').style.display = 'none'
  render()
  setTimeout(() => { eating = false; $<SVGElement>('kibble').style.display = 'none'; $<SVGElement>('bowlEmpty').style.display = ''; render() }, 2200)
}

/* ---------- calling the cat: say its name (online), or just tap ---------- */
let calling = false
export function call(): void {
  tick()
  const btn = $('aCall')
  if (!S.alive) { say('There is no cat to call yet. Adopt one in the shop!'); return }
  // tapping again while listening: the cat answers right away
  if (calling) { calling = false; btn.classList.remove('listening'); stopListening(); answerCall(); return }
  if (asleep()) { say('Zzz… ' + S.name + '’s ear twitched, but ' + S.name + ' is fast asleep.'); return }
  // Indonesian listening suits a name said by an Indonesian child best; English if that isn't available
  const lang = voiceUsable('id') ? 'id' : voiceUsable('en') ? 'en' : null
  if (!lang) { answerCall(); return }
  calling = true
  btn.classList.add('listening')
  say(`Say “${S.name}”!`, 6000)
  // listen() starts the microphone inside this tap, as the browser requires;
  // the cat answers as soon as its name is heard, without waiting for listening to end
  listen(lang, undefined, { maxMs: 4000, doneWhen: (h) => heardName(h, S.name) }).then((r) => {
    if (!calling) return
    calling = false
    btn.classList.remove('listening')
    if (!r.ok) {
      // no microphone, no internet or nothing heard: the cat answers the tap anyway
      if (r.why !== 'aborted') answerCall()
      return
    }
    if (heardName(r.heard, S.name)) answerCall()
    else say(`Mrrp? Call my name: ${S.name}!`, 3000)
  }, () => { calling = false; btn.classList.remove('listening'); answerCall() })
}

function answerCall(): void {
  if (S.sick) { sound('cat-call', 0.5); say('Mew… I hear you, but I feel sick.'); return }
  called = true
  sound('cat-call')
  S.happy = clamp(S.happy + 3, 0, 100)
  save()
  say(pick(['Meow? Yes, I’m here!', 'Mrrp! You called me?', 'I’m coming!', 'Here I am!']), 2400)
  fx()
  setTimeout(() => { called = false; render() }, 2400)
}

export function play(): void {
  tick()
  const m = $<SVGElement>('mover'), toy = $<SVGElement>('toy')
  if (m.classList.contains('run')) return
  if (!S.alive) { say('Adopt a cat in the shop to play with the yarn!'); return }
  if (asleep()) { say('Shh… ' + S.name + ' is sleeping. Let’s play tomorrow!'); return }
  if (S.sick) { say(S.name + ' is too sick to play. Buy medicine first.'); return }
  if (S.full < 25) { say(S.name + ' is too hungry to play. Food first!'); return }
  S.happy = clamp(S.happy + 12, 0, 100); S.full = clamp(S.full - 5, 0, 100)
  save()
  toy.style.display = ''; toy.classList.add('toyrun'); m.classList.add('run')
  say(pick(['I’ll catch it!', 'Yarn! Yarn!', 'Here I come!']), 2000); beep(true); meow()
  setTimeout(() => { say(pick(['Got it! That was fun!', 'Again! Again!', 'I love playing with you!']), 2200); fx(); fx() }, 2400)
  setTimeout(() => { m.classList.remove('run'); toy.classList.remove('toyrun'); toy.style.display = 'none'; render() }, 3700)
}

/* ---------- touching the cat: tap = pat, rub back and forth = tickle ---------- */
function love(n: number): void {
  const t = now()
  if (t - lastLove < 900) return
  lastLove = t
  S.happy = clamp(S.happy + (S.sick ? Math.ceil(n / 2) : n), 0, 100)
  save()
}
function anim(c: 'pat' | 'tickle'): void {
  const e = $<SVGGElement>('cat')
  e.classList.remove('pat', 'tickle')
  void e.getBBox() // restart the animation
  e.classList.add(c)
  setTimeout(() => e.classList.remove(c), 1000)
}
function pat(): void {
  anim('pat'); fx()
  if (asleep() && !S.sick) { say('Purr… zzz…'); return }
  touch = 'love'; setTimeout(() => (touch = null), 1500)
  say(S.sick ? 'Thank you… I still feel sick.' : pick(['Purrr… I love you!', 'Mmm, that feels nice!', 'Purr purr!', 'More pats, please!']))
  if (S.sick) beep(true)
  else sound('cat-purr', 0.9)
}
function tickle(): void {
  if (S.sick || asleep()) { pat(); return }
  anim('tickle'); fx(); fx(); fx()
  touch = 'laugh'; setTimeout(() => (touch = null), 1800)
  say(pick(['Hehe! That tickles!', 'Hahaha! Stop it!', 'Meow-ha-ha!']))
  giggle(); meow()
}
function initTouch(): void {
  const c = $<SVGGElement>('cat')
  let down = false, dist = 0, px = 0, turns = 0, dir = 0
  c.addEventListener('pointerdown', (e) => {
    down = true; dist = 0; turns = 0; dir = 0; px = e.clientX
    try { c.setPointerCapture(e.pointerId) } catch { /* ignore */ }
  })
  c.addEventListener('pointermove', (e) => {
    if (!down) return
    const dx = e.clientX - px
    px = e.clientX; dist += Math.abs(dx)
    const d = Math.sign(dx)
    if (d && dir && d !== dir) turns++
    if (d) dir = d
    if (turns >= 2 && dist > 60) { down = false; tick(); love(8); tickle() }
  })
  c.addEventListener('pointerup', () => { if (!down) return; down = false; tick(); love(dist > 40 ? 5 : 4); pat() })
  c.addEventListener('pointercancel', () => (down = false))
}

/** Now and then a happy cat runs around the room. */
function maybeRun(): void {
  const m = $<SVGElement>('mover')
  if (S.alive && !document.hidden && !isOpen() && !eating && !react && mood() === 'happy' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    m.classList.add('run')
    say(pick(['Zoom zoom!', 'Wheee!', 'Catch me!']), 3600)
    setTimeout(() => m.classList.remove('run'), 3700)
  }
  setTimeout(maybeRun, 25000 + R(25000))
}

