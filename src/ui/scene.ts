/** The room: drawing the cat, its moods, and everything the child can do directly to it. */
import sceneSvg from './scene.svg?raw'
import { beep, giggle } from '../audio'
import { CFG, STAGES } from '../config'
import { stickerCount } from '../skills'
import { S, asleep, fmt, hourTxt, mood, rollDay, save, sim } from '../state'
import { $, R, clamp, now, pick } from '../util'
import { isOpen, toast } from './sheet'

let eating = false
let joy = false
let react: string | null = null
let reactTimer: number | undefined
let lastLove = 0

export function mountScene(): void {
  $('say').insertAdjacentHTML('beforebegin', sceneSvg)
  initTouch()
  setTimeout(maybeRun, 12000)
}

/** Bring the game up to the current time, then redraw. */
export function tick(): void {
  const t = now()
  sim(S, (t - S.last) / 36e5, S.last)
  S.last = t
  const grew = rollDay(S, t)
  save()
  render()
  if (grew >= 0) setTimeout(() => grewUp(grew), 600)
}

/** Show a short speech bubble for `ms` milliseconds. */
export function say(t: string, ms = 2200): void {
  react = t
  clearTimeout(reactTimer)
  reactTimer = window.setTimeout(() => { react = null; render() }, ms)
  render()
}

/** The window follows the device's clock: sunrise, day, sunset, night. */
function skyNow(): void {
  const h = new Date().getHours()
  const P =
    h >= 5 && h < 7 ? { sky: '#ffc8a2', orb: '#ffb347', cy: 96, stars: false, shade: 0.06 }
    : h >= 7 && h < 17 ? { sky: '#9fdcf5', orb: '#ffd166', cy: 62, stars: false, shade: 0 }
    : h >= 17 && h < 19 ? { sky: '#ff9f80', orb: '#ff7b47', cy: 98, stars: false, shade: 0.08 }
    : { sky: '#1d2a5a', orb: '#f4f1de', cy: 62, stars: true, shade: 0.2 }
  $<SVGElement>('winSky').style.fill = P.sky
  const o = $<SVGElement>('sunMoon')
  o.style.fill = P.orb
  o.setAttribute('cy', String(P.cy))
  $<SVGElement>('stars').style.display = P.stars ? '' : 'none'
  $<SVGElement>('nightShade').setAttribute('opacity', String(P.shade))
}

export function render(): void {
  skyNow()
  $('catName').textContent = S.name
  $('coins').textContent = String(S.coins)
  $('food').textContent = fmt(S.food)
  $('stkN').textContent = String(stickerCount())
  const st = STAGES[S.stage]
  $<SVGElement>('sizer').setAttribute('transform', `translate(200 286) scale(${st.size}) translate(-200 -286)`)
  // growing counts days with 3 meals and no sickness, so show that rather than calendar days
  $('stageT').textContent = `${st.name} · ${S.care} day${S.care === 1 ? '' : 's'} of care · fed ${Math.min(S.feeds, CFG.FEEDS_FOR_CARE_DAY)} of ${CFG.FEEDS_FOR_CARE_DAY} today`
  const night = asleep()
  const m = eating || (react && !S.sick && joy && !night) ? 'eat' : mood()
  $<SVGElement>('scene').setAttribute('class', 'mood-' + m)

  const bar = (b: string, t: string, v: number, txt: string) => {
    $(b).style.width = v + '%'
    $(b).style.background = v < 25 ? 'var(--warn)' : v < 55 ? 'var(--gold)' : 'var(--good)'
    $(t).textContent = txt
  }
  bar('fullB', 'fullT', Math.round(S.full), Math.round(S.full) + '%')
  bar('hapB', 'hapT', Math.round(S.happy), Math.round(S.happy) + '%')
  bar('hltB', 'hltT', S.sick ? 15 : 100, S.sick ? 'Sick' : 'Good')

  const por = STAGES[S.stage].portion
  $('feedSub').textContent = S.food >= por ? `Eats ${fmt(por)} · ${fmt(S.food)} left` : 'Not enough food!'
  const left = S.set.rounds - S.rounds
  $('quizSub').textContent = night ? 'Opens at ' + hourTxt(S.set.wake) : left > 0 ? `${left} coin round${left > 1 ? 's' : ''} left` : 'Practice for fun'
  $('playSub').textContent = night ? 'Shh… sleeping' : 'Chase the yarn'
  $('quranSub').textContent = night ? 'Opens at ' + hourTxt(S.set.wake) : 'Juz 30 · Arabic words and talk'

  const n = S.name
  let msg: string
  if (react) msg = react
  else if (eating) msg = night ? 'Yawn… yum. Thank you!' : 'Yum yum! Thank you!'
  else if (S.sick) msg = n + ' feels sick. Buy medicine in the shop.'
  else if (night) msg = S.full < 25 ? n + ' is sleeping, but a little hungry. Zzz…' : 'Zzz… ' + n + ' is sleeping. See you in the morning!'
  else if (S.full <= 0) msg = n + ' is very hungry!'
  else if (S.full < 25) msg = n + ' is hungry. Time to eat!'
  else if (S.happy < 35) msg = n + ' is sad. Pet ' + n + ' or do homework!'
  else if (S.food === 0) msg = 'Out of food! Do homework to earn coins.'
  else if (left <= 0) msg = 'You finished your homework today. Let’s play!'
  else msg = ['Pat me or tickle me!', 'Meow! I love you!', 'Purr… I feel great!', 'Let’s do homework together!'][Math.floor(now() / 9e4) % 4]
  $('say').textContent = msg
}

/** Floating heart above the cat. */
export function fx(): void {
  const x = 170 + Math.random() * 60
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  el.innerHTML = `<path d="M${x} 110s-14-9-14-19a7 7 0 0 1 14-3 7 7 0 0 1 14 3c0 10-14 19-14 19z" fill="#ff7b93"/>`
  el.setAttribute('class', 'pop')
  el.style.transformOrigin = x + 'px 100px'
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
  const por = STAGES[S.stage].portion
  if (S.food < por) { toast(`${S.name} needs ${fmt(por)} meal${por > 1 ? 's' : ''} of food. Visit the shop!`); return }
  if (S.full > 75) { toast(S.name + ' is full right now. Come back later!'); return }
  S.food -= por; S.feeds++; S.full = 100; S.empty = 0; S.happy = clamp(S.happy + 8, 0, 100)
  save()
  if (S.feeds === CFG.FEEDS_FOR_CARE_DAY && !S.sickToday) setTimeout(() => say(`That’s ${CFG.FEEDS_FOR_CARE_DAY} meals today! I’m growing, thank you!`, 3200), 2300)
  eating = true
  $<SVGElement>('kibble').style.display = ''
  render(); beep(true)
  setTimeout(() => { eating = false; $<SVGElement>('kibble').style.display = 'none'; render() }, 2200)
}

export function play(): void {
  tick()
  const m = $<SVGElement>('mover'), toy = $<SVGElement>('toy')
  if (m.classList.contains('run')) return
  if (asleep()) { say('Shh… ' + S.name + ' is sleeping. Let’s play tomorrow!'); return }
  if (S.sick) { say(S.name + ' is too sick to play. Buy medicine first.'); return }
  if (S.full < 25) { say(S.name + ' is too hungry to play. Food first!'); return }
  S.happy = clamp(S.happy + 12, 0, 100); S.full = clamp(S.full - 5, 0, 100)
  save()
  toy.style.display = ''; toy.classList.add('toyrun'); m.classList.add('run'); joy = true
  say(pick(['I’ll catch it!', 'Yarn! Yarn!', 'Here I come!']), 2000); beep(true)
  setTimeout(() => { say(pick(['Got it! That was fun!', 'Again! Again!', 'I love playing with you!']), 2200); fx(); fx() }, 2400)
  setTimeout(() => { m.classList.remove('run'); toy.classList.remove('toyrun'); toy.style.display = 'none'; joy = false; render() }, 3700)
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
  joy = true; setTimeout(() => (joy = false), 1500)
  say(S.sick ? 'Thank you… I still feel sick.' : pick(['Purrr… I love you!', 'Mmm, that feels nice!', 'Purr purr!', 'More pats, please!']))
  beep(true)
}
function tickle(): void {
  if (S.sick || asleep()) { pat(); return }
  anim('tickle'); fx(); fx(); fx()
  joy = true; setTimeout(() => (joy = false), 1800)
  say(pick(['Hehe! That tickles!', 'Hahaha! Stop it!', 'Meow-ha-ha!']))
  giggle()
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
  if (!document.hidden && !isOpen() && !eating && !react && mood() === 'happy' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    m.classList.add('run')
    say(pick(['Zoom zoom!', 'Wheee!', 'Catch me!']), 3600)
    setTimeout(() => m.classList.remove('run'), 3700)
  }
  setTimeout(maybeRun, 25000 + R(25000))
}

