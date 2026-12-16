/** Blankets in the child's own colours: drawing them, and the colour mixer in the shop.
 *  The blanket pictures are white; her colours are multiplied in, so folds, dots and outlines keep their shading. */
import { art } from '../art'
import { BLANKETS, BLANKET_PALETTE } from '../config'
import type { BlanketKind, BlanketLook, BlanketStyle } from '../types'
import { $, esc } from '../util'

const SIZE = 384
const bases = new Map<BlanketKind, Promise<HTMLImageElement>>()
const cache = new Map<string, string>()

function base(kind: BlanketKind): Promise<HTMLImageElement> {
  let p = bases.get(kind)
  if (!p) {
    p = new Promise((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = rej
      i.src = art('blanket-' + kind)
    })
    bases.set(kind, p)
  }
  return p
}

const RAINBOW = ['#ff8a8a', '#ffc078', '#ffe680', '#a8e6a1', '#8fd3ff', '#a9a4ff', '#e3a6ff']

/** Paint one blanket with a look onto a canvas. */
export function paint(ctx: CanvasRenderingContext2D, img: HTMLImageElement, look: BlanketLook, w = SIZE, h = SIZE): void {
  ctx.clearRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'source-over'
  ctx.drawImage(img, 0, 0, w, h)
  let fill: string | CanvasGradient | CanvasPattern = look.a
  if (look.style === 'mix') {
    const g = ctx.createLinearGradient(w * 0.15, 0, w * 0.85, 0)
    g.addColorStop(0, look.a); g.addColorStop(1, look.b)
    fill = g
  } else if (look.style === 'rainbow') {
    const g = ctx.createLinearGradient(w * 0.12, h * 0.2, w * 0.88, h * 0.8)
    RAINBOW.forEach((c, i) => g.addColorStop(i / (RAINBOW.length - 1), c))
    fill = g
  } else if (look.style === 'stripes') {
    const t = document.createElement('canvas'), s = Math.round(w / 9)
    t.width = t.height = s * 2
    const c = t.getContext('2d')!
    c.fillStyle = look.a; c.fillRect(0, 0, s * 2, s * 2)
    c.fillStyle = look.b
    // diagonal stripes that join up when repeated
    c.beginPath(); c.moveTo(0, s); c.lineTo(s, 0); c.lineTo(s * 2, 0); c.lineTo(0, s * 2); c.closePath(); c.fill()
    c.beginPath(); c.moveTo(s, s * 2); c.lineTo(s * 2, s); c.lineTo(s * 2, s * 2); c.closePath(); c.fill()
    fill = ctx.createPattern(t, 'repeat') || look.a
  }
  // multiply keeps the drawing's shading; then keep only the blanket's own shape
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(img, 0, 0, w, h)
  ctx.globalCompositeOperation = 'source-over'
}

const key = (kind: BlanketKind, l: BlanketLook) => `${kind}|${l.style}|${l.a}|${l.b}`

/** The blanket as a picture URL. Calls `ready` once it is drawn the first time. */
export function blanketURL(kind: BlanketKind, look: BlanketLook, ready: () => void): string | null {
  const k = key(kind, look)
  const hit = cache.get(k)
  if (hit) return hit
  base(kind).then((img) => {
    const c = document.createElement('canvas')
    c.width = c.height = SIZE
    paint(c.getContext('2d')!, img, look)
    if (cache.size > 30) cache.clear()
    cache.set(k, c.toDataURL('image/png'))
    ready()
  }).catch(() => {})
  return null
}

/* ---------------- colour mixer ---------------- */

function hsl(h: number, l: number): string {
  // saturation fixed at 75%: bright, friendly colours at any lightness
  const s = 0.75, L = l / 100
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const c = L - s * Math.min(L, 1 - L) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(c * 255).toString(16).padStart(2, '0')
  }
  return '#' + f(0) + f(8) + f(4)
}

const STYLES: { id: BlanketStyle; name: string; two: boolean }[] = [
  { id: 'plain', name: 'One colour', two: false },
  { id: 'mix', name: 'Mix two', two: true },
  { id: 'stripes', name: 'Stripes', two: true },
  { id: 'rainbow', name: 'Rainbow', two: false },
]

/** The mixer: style, colour 1 and 2 (ready colours or her own with sliders), live preview.
 *  `onSave` gets the finished look; `extra` is HTML for the buttons under it. */
export function mixerHTML(kind: BlanketKind, owned: boolean): string {
  return `<p class="lead">${owned ? 'Change the colours as often as you like (free).' : `Make it yours! It costs ${BLANKETS[kind].price} coins.`}</p>
 <canvas id="bprev" class="bprev" width="${SIZE}" height="${SIZE}" aria-label="Your blanket"></canvas>
 <div class="bstyles" role="radiogroup" aria-label="Style">${STYLES.map((s) => `<button class="bstyle" data-st="${s.id}" role="radio">${s.name}</button>`).join('')}</div>
 <div class="bslots" id="bslots"><button class="bslot" data-slot="a">Colour 1<i id="swa"></i></button><button class="bslot" data-slot="b">Colour 2<i id="swb"></i></button></div>
 <div id="bpick">
  <div class="bpal">${BLANKET_PALETTE.map((c) => `<button class="bdot" data-hex="${c.hex}" style="background:${c.hex}" aria-label="${esc(c.name)}"></button>`).join('')}</div>
  <p class="bown">Make your own colour</p>
  <label class="bsl">Colour <input type="range" id="bhue" min="0" max="359" value="330"></label>
  <label class="bsl">Light <input type="range" id="blight" min="35" max="92" value="78"></label>
 </div>`
}

export function bindMixer(kind: BlanketKind, start: BlanketLook, onChange: (l: BlanketLook) => void): void {
  const look: BlanketLook = { ...start }
  let slot: 'a' | 'b' = 'a'
  const cv = $<HTMLCanvasElement>('bprev')
  const ctx = cv.getContext('2d')!
  const draw = () => {
    base(kind).then((img) => paint(ctx, img, look)).catch(() => {})
    document.querySelectorAll<HTMLButtonElement>('.bstyle').forEach((b) => {
      const on = b.dataset.st === look.style
      b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on))
    })
    const st = STYLES.find((s) => s.id === look.style)!
    $('bslots').style.display = st.two ? '' : 'none'
    $('bpick').style.display = look.style === 'rainbow' ? 'none' : ''
    if (!st.two) slot = 'a'
    document.querySelectorAll<HTMLButtonElement>('.bslot').forEach((b) => b.classList.toggle('on', b.dataset.slot === slot))
    $('swa').style.background = look.a
    $('swb').style.background = look.b
    document.querySelectorAll<HTMLButtonElement>('.bdot').forEach((b) => b.classList.toggle('on', b.dataset.hex === look[slot]))
    onChange({ ...look })
  }
  document.querySelectorAll<HTMLButtonElement>('.bstyle').forEach((b) => (b.onclick = () => {
    look.style = b.dataset.st as BlanketStyle
    if (look.style !== 'plain' && look.style !== 'rainbow' && look.b === look.a) look.b = '#ffffff'
    draw()
  }))
  document.querySelectorAll<HTMLButtonElement>('.bslot').forEach((b) => (b.onclick = () => { slot = b.dataset.slot as 'a' | 'b'; draw() }))
  document.querySelectorAll<HTMLButtonElement>('.bdot').forEach((b) => (b.onclick = () => { look[slot] = b.dataset.hex!; draw() }))
  const hue = $<HTMLInputElement>('bhue'), light = $<HTMLInputElement>('blight')
  const fromSliders = () => { look[slot] = hsl(+hue.value, +light.value); draw() }
  hue.oninput = fromSliders
  light.oninput = fromSliders
  draw()
}
