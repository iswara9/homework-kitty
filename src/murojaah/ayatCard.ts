/** A short ayah with its meaning in Bahasa Indonesia, shown above the cat.
 *  How often it changes is set in Grown-ups (3 minutes by default).
 *  Uses the memorized surahs when a grown-up has chosen some, otherwise all of Juz 30. */
import { S } from '../state'
import { $, esc, pick } from '../util'
import { playAyah } from './audio'
import { SURAHS, ayahKey, memorized } from './data'

const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>'
let currentKey = ''
let timer: number | undefined

/** The translation is shown exactly as published; its footnote numbers (e.g. "Tidak!892") are shown small. */
const withFootnoteMarks = (t: string) => esc(t).replace(/(?<=[^\s\d])(\d+)/g, '<sup>$1</sup>')

/** Short enough to show in full on a phone (an ayah is never cut off). */
const fits = (ar: string, id: string) => ar.length <= 110 && id.length <= 150

function choices(): { key: string; ar: string; id: string; ref: string }[] {
  const pool = S.set.surahs.length ? memorized(S.set.surahs) : SURAHS
  return pool.flatMap((s) => s.verses.map((v, i) => ({ key: ayahKey(s.n, i + 1), ar: v.ar, id: v.id, ref: `QS. ${s.latin} (${s.n}): ${i + 1}` })))
    .filter((a) => fits(a.ar, a.id))
}

function show(): void {
  const el = $('ayat')
  if (!S.set.ayatCard) { el.hidden = true; return }
  const list = choices()
  if (!list.length) { el.hidden = true; return }
  let a = pick(list), g = 0
  while (a.key === currentKey && list.length > 1 && g++ < 10) a = pick(list)
  currentKey = a.key
  el.hidden = false
  el.innerHTML = `<button class="playA small" data-k="${a.key}" aria-label="Listen to this ayah">${PLAY}</button>
 <div class="ayat-t"><p class="ar" lang="ar" dir="rtl">${a.ar}</p><p class="tr" lang="id">“${withFootnoteMarks(a.id)}”</p><span class="ref">${esc(a.ref)} · Terjemah Kemenag, QuranEnc.com</span></div>`
  const b = el.querySelector<HTMLElement>('.playA')!
  b.onclick = () => playAyah(a.key, b)
  el.classList.remove('fade')
  void el.offsetWidth // restart the fade-in
  el.classList.add('fade')
}

/** Start, or restart after the grown-ups change the surahs or switch the card on/off. */
export function refreshAyatCard(): void {
  clearInterval(timer)
  show()
  timer = window.setInterval(() => { if (!document.hidden) show() }, Math.max(1, S.set.ayatMinutes || 3) * 60 * 1000)
}
