/** One round of homework or murojaah: showing questions, hints and second tries, then the results. */
import { beep } from '../audio'
import { CFG } from '../config'
import { SK, SKILL_IDS, TIERS, levelUps, record, skOf, sticker, tierOf } from '../skills'
import { speak } from '../speech'
import { S, asleep, hourTxt, save } from '../state'
import type { Question, QuizMode, SkillId } from '../types'
import { playAyah, stopAyah } from '../murojaah/audio'
import { $, R, clamp, esc, now, pick } from '../util'
import { fx } from '../ui/scene'
import { X, openSheet } from '../ui/sheet'
import { openShop } from '../ui/shop'
import { makeQuiz } from './index'
import { art } from '../art'

/** ok = right first try, help = right after a hint, no = not right. */
type Result = 'ok' | 'help' | 'no'

let Q: Question[] = []
let qi = 0
let res: Result[] = []
let picked: number[] = []
let tries = 0
let paid = true
let mode: QuizMode = 'homework'
let before: Record<string, number> = {}

const PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>'
const SPEAKER = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'

/** The Homework button: closed at bedtime, practice-only after the day's coin rounds. */
export function openHomework(): void {
  const nm = esc(S.name)
  if (asleep()) {
    openSheet(`<div class="sh-top"><h2>Good night!</h2>${X}</div><p class="lead">${nm} is fast asleep. Homework opens again at ${hourTxt(S.set.wake)}.</p><p>Sleep well, and see you tomorrow!</p><button class="big" data-close>OK</button>`)
    return
  }
  if (S.rounds >= S.set.rounds) {
    openSheet(`<div class="sh-top"><h2>All coins earned today!</h2>${X}</div><p class="lead">You did great homework today, and ${nm} is proud of you. New coin rounds come tomorrow.</p><p>You can still practice for fun. There are no coins, but you can still win stickers.</p><button class="big" id="prac">Practice for fun</button><button class="big ghost" data-close>Not now</button>`,
      () => ($('prac').onclick = () => startQuiz(false)))
    return
  }
  startQuiz(true)
}

/** The green "Murojaah & Arabic" button: choose Juz 30 murojaah or Arabic words and daily talk.
 *  Both share the daily coin rounds and bedtime with homework. */
export function openIslamic(): void {
  const nm = esc(S.name)
  if (asleep()) {
    openSheet(`<div class="sh-top"><h2>Good night!</h2>${X}</div><p class="lead">${nm} is fast asleep. Murojaah and Arabic open again at ${hourTxt(S.set.wake)}.</p><button class="big" data-close>OK</button>`)
    return
  }
  const n = S.set.surahs.length
  openSheet(`<div class="sh-top"><h2>Murojaah & Arabic</h2>${X}</div>
 <button class="act quran pick" id="goQ"><img src="${art('icon-murojaah')}" alt=""><span class="qt">Murojaah · Juz 30<span>${n ? `${n} memorized surah${n > 1 ? 's' : ''}` : 'Ask a grown-up to set up'}</span></span></button>
 <button class="act quran pick ar2" id="goA"><img src="${art('icon-arabic')}" alt=""><span class="qt">Arabic<span>Words and daily talk</span></span></button>`, () => {
    $('goQ').onclick = openMurojaah
    $('goA').onclick = openArabic
  })
}

/** Arabic words and daily talk. */
export function openArabic(): void {
  if (S.rounds >= S.set.rounds) {
    openSheet(`<div class="sh-top"><h2>All coins earned today!</h2>${X}</div><p class="lead">You worked hard today. New coin rounds come tomorrow.</p><p>You can still practice Arabic for fun. There are no coins, but you can still win stickers.</p><button class="big" id="prac">Arabic for practice</button><button class="big ghost" data-close>Not now</button>`,
      () => ($('prac').onclick = () => startQuiz(false, 'arabic')))
    return
  }
  startQuiz(true, 'arabic')
}

/** Juz 30 review of the surahs a grown-up marked as memorized. */
export function openMurojaah(): void {
  if (!S.set.surahs.length) {
    openSheet(`<div class="sh-top"><h2>Murojaah · Juz 30</h2>${X}</div><p class="lead">Ask a grown-up to choose the surahs you have memorized.</p><p>Grown-ups: open <b>Grown-ups → Murojaah</b> and tick the surahs.</p><button class="big" data-close>OK</button>`)
    return
  }
  if (S.rounds >= S.set.rounds) {
    openSheet(`<div class="sh-top"><h2>All coins earned today!</h2>${X}</div><p class="lead">MasyaAllah, you worked hard today. New coin rounds come tomorrow.</p><p>You can still do murojaah for practice. There are no coins, but you can still win stickers.</p><button class="big" id="prac">Murojaah for practice</button><button class="big ghost" data-close>Not now</button>`,
      () => ($('prac').onclick = () => startQuiz(false, 'murojaah')))
    return
  }
  startQuiz(true, 'murojaah')
}

export function startQuiz(isPaid: boolean, m: QuizMode = 'homework'): void {
  paid = isPaid
  mode = m
  Q = makeQuiz(undefined, undefined, m)
  qi = 0
  res = []
  levelUps.length = 0
  before = Object.fromEntries(SKILL_IDS.map((id) => [id, tierOf(id)]))
  showQ()
}

const dots = () =>
  `<div class="dots">${Q.map((_, i) => `<i class="${i < res.length ? res[i] : i === qi ? 'now' : ''}"></i>`).join('')}</div>`

function showQ(): void {
  const q = Q[qi]
  picked = []
  tries = 0
  const head = `<div class="sh-top"><h2>Question ${qi + 1} of ${Q.length}</h2><button class="spk" id="spk" aria-label="Read the question out loud">${SPEAKER}</button>${X.replace('Close', 'Stop')}</div>${dots()}<div class="kind">${mode === 'murojaah' ? 'Murojaah · ' : ''}${q.review ? 'Practice again · ' : ''}${q.kind} · level ${skOf(q.skill).lv}${paid ? '' : ' · practice round'}${q.label ? `<br>${esc(q.label)}` : ''}</div>`
  // the play button plays a recitation (murojaah) or reads Arabic with the device's Arabic voice (Arabic lessons)
  const play = (k: string | undefined, i: number | null, small = false) =>
    k ? `<button class="playA${small ? ' small' : ''}" data-k="${k}" aria-label="Listen">${PLAY}</button>`
      : `<button class="playA${small ? ' small' : ''}" data-say="${i === null ? 'q' : i}" aria-label="Listen">${PLAY}</button>`
  const ayah = q.arabic
    ? `<div class="ayah">${q.audio || q.arSpeak ? play(q.audio, null) : ''}<div class="ar-t"><p class="ar" lang="ar" dir="rtl">${q.arabic}</p>${q.arLatin ? `<p class="lat">${esc(q.arLatin)}</p>` : ''}</div></div>`
    : ''
  const options = q.optArabic
    ? `<div class="aopts">${q.opts!.map((o, i) => `<div class="aopt"><button class="opt ar" data-i="${i}" lang="ar" dir="rtl">${o}${q.optLatin ? `<small class="lat" dir="ltr">${esc(q.optLatin[i])}</small>` : ''}</button>${play(q.optAudio?.[i], i, true)}</div>`).join('')}</div>`
    : `<div class="opts">${q.opts?.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('') ?? ''}</div>`
  const body = q.spell
    ? `<div class="clue">${q.clue}</div><div class="slots" id="slots"></div><div class="tiles" id="tiles">${q.letters!.map((c, i) => `<button class="tile" data-i="${i}">${c}</button>`).join('')}</div><button class="big ghost" id="clr">Clear</button>`
    : `${q.pic ? `<div class="pic">${q.pic}</div>` : ''}${ayah}<div class="q${q.arabic || q.optArabic ? ' small' : ''}">${q.q}</div>${q.clue ? `<div class="clue">Clue: ${q.clue}</div>` : ''}${options}`
  openSheet(head + body + `<div class="fb" id="fb" aria-live="polite"></div><button class="big" id="nx" style="display:none">${qi + 1 < Q.length ? 'Next' : 'See my coins'}</button>`, () => {
    const done = () => res.length > qi
    $('spk').onclick = () => { stopAyah(); speak(q.say, true) }
    document.querySelectorAll<HTMLButtonElement>('.playA').forEach((b) => (b.onclick = () => {
      if (b.dataset.k) playAyah(b.dataset.k, b)
      else speak(b.dataset.say === 'q' ? q.arabic! : q.opts![+b.dataset.say!], true, 'ar')
    }))
    if (q.spell) bindSpelling(q, done)
    else bindChoices(q, done)
    $('nx').onclick = () => { stopAyah(); qi++; qi < Q.length ? showQ() : finish() }
    // murojaah plays the recitation instead of reading the question with the computer voice
    if (S.set.voice) {
      if (q.audio) playAyah(q.audio, document.querySelector<HTMLElement>('.ayah .playA'))
      else if (q.arSpeak) speak(q.arabic!, false, 'ar')
      else speak(q.say)
    }
  })
}

function bindChoices(q: Question, done: () => boolean): void {
  document.querySelectorAll<HTMLButtonElement>('.opt').forEach((b) => (b.onclick = () => {
    if (done()) return
    if (q.opts![+b.dataset.i!] === q.ans) { b.classList.add('ok'); finalize(tries ? 'help' : 'ok') }
    else if (!tries) { tries = 1; b.classList.add('no'); b.disabled = true; hintNow(q) }
    else {
      b.classList.add('no')
      document.querySelectorAll<HTMLButtonElement>('.opt').forEach((o) => { if (q.opts![+o.dataset.i!] === q.ans) o.classList.add('ok') })
      finalize('no')
    }
  }))
}

function bindSpelling(q: Question, done: () => boolean): void {
  const letters = q.letters!
  const first = () => letters.findIndex((c) => c === q.ans[0])
  const slots = () => {
    $('slots').innerHTML = [...q.ans].map((_, i) => `<div class="slot ${picked[i] != null ? 'f' : ''}">${picked[i] != null ? letters[picked[i]] : ''}</div>`).join('')
    document.querySelectorAll<HTMLButtonElement>('.tile').forEach((b) => (b.disabled = picked.includes(+b.dataset.i!)))
  }
  // after a wrong try, the first letter stays in place as the hint
  const reset = () => { picked = tries ? [first()] : []; slots() }
  reset()
  document.querySelectorAll<HTMLButtonElement>('.tile').forEach((b) => (b.onclick = () => {
    if (done()) return
    picked.push(+b.dataset.i!)
    slots()
    if (picked.length === q.ans.length) {
      const w = picked.map((i) => letters[i]).join('')
      if (w === q.ans) finalize(tries ? 'help' : 'ok')
      else if (!tries) { tries = 1; reset(); hintNow(q) }
      else finalize('no')
    }
  }))
  $('clr').onclick = () => { if (!done()) reset() }
}

function hintNow(q: Question): void {
  beep(false)
  const fb = $('fb')
  fb.className = 'fb hint'
  fb.textContent = 'Almost! Hint: ' + q.hint + ' Try again.'
  stopAyah()
  if (S.set.voice) speak(q.hintSay || 'Almost! ' + q.hint + ' Try again.')
}

function finalize(r: Result): void {
  const q = Q[qi]
  res.push(r)
  record(q.skill, r === 'ok')
  if (q.rid) S.review = S.review.filter((x) => x.id !== q.rid)
  if (r !== 'ok') {
    // missed: comes back for practice in a couple of days
    const c: Question = { ...q }
    delete c.review
    delete c.rid
    S.review.push({ id: now() + '-' + R(1e6), due: now() + CFG.REVIEW_DAYS * 864e5, q: c })
    if (S.review.length > 40) S.review.shift()
  }
  save()
  beep(r !== 'no')
  const ans = q.spell ? q.ans.toUpperCase() : q.ans
  const quran = mode === 'murojaah'
  const msg = r === 'ok' ? pick(quran ? ['MasyaAllah, great job!', 'MasyaAllah!', 'Well done!', 'Barakallah, you got it!'] : ['Great job!', 'You got it!', 'Super!', 'Well done!'])
    : r === 'help' ? 'You got it with a hint. Well done!'
    : q.optArabic ? `Good try! The right ${q.optAudio ? 'ayah' : 'answer'} is shown in green. We will practice it again soon.`
    : `Good try! The answer is ${ans}. We will practice it again soon.`
  stopAyah()
  const fb = $('fb')
  fb.className = 'fb ' + (r === 'no' ? 'no' : 'ok')
  fb.textContent = msg
  if (S.set.voice) speak(msg)
  document.querySelectorAll<HTMLButtonElement>('.opt,.tile').forEach((b) => (b.disabled = true))
  $('nx').style.display = 'block'
  const clr = document.getElementById('clr')
  if (clr) clr.style.display = 'none'
}

function finish(): void {
  const c = res.filter((r) => r === 'ok').length
  const earn = paid ? c * CFG.COINS_PER_CORRECT : 0
  S.coins += earn
  S.happy = clamp(S.happy + 10, 0, 100)
  if (paid) S.rounds++
  const d = (S.log[S.day] ||= { rounds: 0, a: {} })
  d.rounds = (d.rounds || 0) + 1
  save()
  const news = SKILL_IDS.filter((id) => tierOf(id) > before[id])
  const left = S.set.rounds - S.rounds, nm = esc(S.name)
  const quran = mode === 'murojaah'
  const title = quran ? 'Murojaah' : mode === 'arabic' ? 'Arabic' : 'Homework'
  const newStickers = (ids: SkillId[]) => ids.map((id) => `<div>${sticker(id, tierOf(id), 92)}<span>${TIERS[tierOf(id) - 1][1]} ${SK[id][1]}</span></div>`).join('')
  openSheet(`<div class="sh-top"><h2>${title} done!</h2>${X}</div>${dots()}
 <div class="result"><div class="kind">You got ${c} of ${Q.length} right on the first try${paid ? ' and earned' : ''}</div>
 ${paid ? `<div class="n"><i class="coin" style="display:inline-block;width:48px;height:48px;vertical-align:-4px"></i> ${earn}</div>` : '<p class="lead">Practice round: no coins, but your brain got stronger!</p>'}
 ${news.length ? `<div class="news"><b>New sticker${news.length > 1 ? 's' : ''}!</b><div class="newrow">${newStickers(news)}</div></div>` : ''}
 ${levelUps.length ? `<p class="lvup">Level up! ${levelUps.map((id) => `${SK[id][0]} is now level ${skOf(id).lv}`).join(' · ')}</p>` : ''}
 <p>${c === Q.length ? `${quran ? 'MasyaAllah, perfect!' : 'Perfect!'} ${nm} is so proud of you!` : `${nm} says thank you!`}</p>
 ${paid && left <= 0 ? `<p class="lead">That was your last coin round today. Great work! Time to rest your brain and play with ${nm}.</p>` : ''}</div>
 ${asleep() ? '' : left > 0 ? `<button class="big" id="again">More ${mode === 'arabic' ? title : title.toLowerCase()} (${left} coin round${left > 1 ? 's' : ''} left)</button>` : ''}
 <button class="big ghost" id="toShop">Go to the shop</button>${left <= 0 ? `<button class="big ghost" data-close>Back to ${nm}</button>` : ''}`, () => {
    const again = document.getElementById('again')
    if (again) again.onclick = () => startQuiz(true, mode)
    $('toShop').onclick = openShop
  })
  fx()
  if (news.length) for (let i = 0; i < 5; i++) setTimeout(fx, i * 200)
  if (S.set.voice) speak(news.length ? 'You won a new sticker!' : c === Q.length ? 'Perfect!' : title + ' done!')
}
