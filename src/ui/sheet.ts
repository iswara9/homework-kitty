/** The pop-up sheets (quiz, shop, sticker book, grown-ups) and small toast messages. */
import { hush } from '../speech'
import { $ } from '../util'

export const X = '<button class="x" data-close aria-label="Close">×</button>'

let onClose: (() => void) | null = null
let afterAnyClose: () => void = () => {}
/** Called after every sheet closes (main uses it to redraw the room). */
export function setAfterClose(fn: () => void): void { afterAnyClose = fn }

export function openSheet(html: string, after?: () => void, closeCb?: () => void): void {
  const sheet = $('sheet')
  sheet.innerHTML = html
  $('veil').classList.add('on')
  sheet.scrollTop = 0
  onClose = closeCb || null
  sheet.querySelectorAll<HTMLElement>('[data-close]').forEach((b) => (b.onclick = close))
  after?.()
}

export function close(): void {
  hush()
  $('veil').classList.remove('on')
  const c = onClose
  onClose = null
  c?.()
  afterAnyClose()
}

export const isOpen = (): boolean => $('veil').classList.contains('on')

export function initSheets(): void {
  $('veil').onclick = (e) => { if (e.target === $('veil')) close() }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) close() })
}

let toastTimer: number | undefined
export function toast(t: string): void {
  const e = $('toast')
  e.textContent = t
  e.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => e.classList.remove('on'), 2200)
}
