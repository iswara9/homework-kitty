/** Grown-ups area: a small multiplication gate, the weekly report, settings and test buttons. */
import { AYAT_MINUTE_CHOICES, BLANKETS, CFG, MAX_ROUNDS, PETS } from '../config'
import type { QuizMode } from '../types'

const ROUND_KINDS: [QuizMode, string][] = [['homework', 'Homework'], ['murojaah', 'Murojaah'], ['arabic', 'Arabic'], ['english', 'English']]
const ROUND_CHOICES = Array.from({ length: MAX_ROUNDS + 1 }, (_, i) => i)
import { SK, SKILL_IDS, skOf, tierOf } from '../skills'
import { S, ageDays, dayKey, exportCode, hourTxt, keyDate, parseCode, replaceWith, reset, save, stageOf } from '../state'
import type { SkillId } from '../types'
import { $, R, esc } from '../util'
import { grewUp, render, tick } from './scene'
import { SURAHS } from '../murojaah/data'
import { saveForOffline } from '../murojaah/audio'
import { refreshAyatCard } from '../murojaah/ayatCard'
import { X, close, openSheet, toast } from './sheet'
import { listen, voiceSupported, type ListenResult } from '../voice/listen'
import type { VoiceLang } from '../voice/match'

export function openGrownups(): void {
  const a = 6 + R(4), b = 3 + R(7)
  openSheet(`<div class="sh-top"><h2>Grown-ups only</h2>${X}</div><p>Please answer to continue.</p><div class="q">${a} × ${b} = ?</div>
 <input class="nm" id="gate" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Answer"><button class="big" id="gOk">Continue</button><p class="fb no" id="gErr"></p>`, () => {
    const go = () => {
      if (+$<HTMLInputElement>('gate').value === a * b) report()
      else $('gErr').textContent = 'Not quite. This part is for grown-ups.'
    }
    $('gOk').onclick = go
    $('gate').onkeydown = (e) => { if (e.key === 'Enter') go() }
  })
}

type Pair = [number, number]
/** Totals for the last 7 days. */
export function weekStats(): { days: number; rounds: number; per: Partial<Record<SkillId, Pair>> } {
  const cut = new Date()
  cut.setHours(0, 0, 0, 0)
  cut.setDate(cut.getDate() - 6)
  const per: Partial<Record<SkillId, Pair>> = {}
  let rounds = 0, days = 0
  for (const k of Object.keys(S.log).filter((k) => keyDate(k) >= cut)) {
    const d = S.log[k]
    rounds += d.rounds || 0
    if (d.rounds) days++
    for (const id of Object.keys(d.a) as SkillId[]) {
      const p = (per[id] ||= [0, 0])
      p[0] += d.a[id]![0]
      p[1] += d.a[id]![1]
    }
  }
  return { days, rounds, per }
}

const pct = (p: Pair): number => (p[0] + p[1] ? Math.round((100 * p[0]) / (p[0] + p[1])) : 0)

function report(): void {
  const w = weekStats()
  let right = 0, wrong = 0
  for (const p of Object.values(w.per)) { right += p![0]; wrong += p![1] }
  const total = right + wrong
  const ranked = SKILL_IDS.filter((id) => w.per[id] && w.per[id]![0] + w.per[id]![1] >= 5).sort((a, b) => pct(w.per[b]!) - pct(w.per[a]!))
  const strong = ranked.filter((id) => pct(w.per[id]!) >= 80).slice(0, 3)
  const weak = ranked.filter((id) => pct(w.per[id]!) < 70).reverse().slice(0, 3)
  const sel = (id: string, vals: number[], cur: number, label: (v: number) => string | number) =>
    `<select id="${id}">${vals.map((v) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${label(v)}</option>`).join('')}</select>`
  const nm = esc(S.name)
  const rows = SKILL_IDS.map((id) => {
    const k = skOf(id), p = w.per[id] || [0, 0]
    return `<tr><td>${SK[id][0]}</td><td>${k.lv} of 3</td><td>${p[0] + p[1] ? `${p[0]} of ${p[0] + p[1]} (${pct(p)}%)` : '–'}</td><td>${k.r + k.w ? pct([k.r, k.w]) + '%' : '–'}</td><td>${tierOf(id)} of 3</td></tr>`
  }).join('')

  openSheet(`<div class="sh-top"><h2>Grown-ups</h2>${X}</div>
 <h3 class="sec">This week</h3>
 <div class="stats"><div><b>${w.days}</b><span>days with homework</span></div><div><b>${w.rounds}</b><span>rounds</span></div><div><b>${total}</b><span>questions</span></div><div><b>${total ? Math.round((100 * right) / total) + '%' : '–'}</b><span>right first try</span></div></div>
 <p class="sum"><b>Strong:</b> ${strong.length ? strong.map((id) => SK[id][0]).join(', ') : 'not enough answers yet'}<br>
 <b>Needs practice:</b> ${weak.length ? weak.map((id) => SK[id][0]).join(', ') : ranked.length ? 'nothing stands out. Nice!' : 'not enough answers yet'}<br>
 <b>Waiting to practice again:</b> ${S.review.length} question${S.review.length === 1 ? '' : 's'}</p>
 <table class="rep"><thead><tr><th>Skill</th><th>Level</th><th>This week</th><th>All time</th><th>Stickers</th></tr></thead><tbody>${rows}</tbody></table>
 <p class="kind">Questions follow the Cambridge Primary curriculum, Stages 1 and 2 (English and Mathematics); Arabic and English words and daily phrases are extra. Percentages count answers that were right on the first try. Levels go up after 4 of 5 right in a row and down after 3 of 5 wrong.</p>
 <h3 class="sec">Settings</h3>
 <p class="kind" style="margin-bottom:4px">Coin rounds per day, for each kind of quiz (10 questions each). After that, rounds are practice only. Choose 0 for practice only.</p>
 ${ROUND_KINDS.map(([m, label]) => `<label class="set">${label} ${sel('sR-' + m, ROUND_CHOICES, S.set.limits[m], (v) => v)}</label>`).join('')}
 <label class="set">Bedtime ${sel('sB', [19, 20, 21, 22], S.set.bed, hourTxt)}</label>
 <label class="set">Wake-up time ${sel('sW', [5, 6, 7, 8], S.set.wake, hourTxt)}</label>
 <label class="set">Read questions aloud <input type="checkbox" id="sV" ${S.set.voice ? 'checked' : ''}></label>
 <label class="set">Pet sounds (meows and squeaks) <input type="checkbox" id="sPS" ${S.set.petSounds ? 'checked' : ''}></label>
 <label class="set">Arabic phrases for a <select id="sG"><option value="girl" ${S.set.gender === 'girl' ? 'selected' : ''}>girl</option><option value="boy" ${S.set.gender === 'boy' ? 'selected' : ''}>boy</option></select></label>
 <h3 class="sec">Answer by speaking</h3>
 <p class="kind">In “Finish the sentence”, “Arabic talk” and the English lessons, your child can tap the microphone and say the answer instead of tapping it. A clear answer (75% alike or more) counts as that choice; a close one asks to say it again. This needs the internet: the device sends the voice to Apple or Google to turn it into text. The game keeps no recordings. Without internet these questions are tap-only.</p>
 <label class="set">Answer by speaking <input type="checkbox" id="sVA" ${S.set.voiceAnswers ? 'checked' : ''}></label>
 ${voiceSupported()
    ? '<div class="row2"><button class="big ghost" id="tEn">Test English</button><button class="big ghost" id="tAr">Test Arabic</button></div><p class="kind" id="tOut" aria-live="polite"></p>'
    : '<p class="kind"><b>This browser cannot listen.</b> On iPad use Safari and turn on Dictation (Settings → General → Keyboard → Enable Dictation). On Android use Chrome.</p>'}
 <h3 class="sec">Murojaah · Juz 30</h3>
 <p class="kind">Tick the surahs ${nm} has memorized. Murojaah only asks about these. Their recitation is saved on this device for offline use.</p>
 <div class="surahs" id="surahs">${SURAHS.map((su) => `<label class="sur"><input type="checkbox" value="${su.n}" ${S.set.surahs.includes(su.n) ? 'checked' : ''}><span><b>${su.latin}</b><i lang="ar" dir="rtl">${su.ar}</i><small>${su.n} · ${su.verses.length} ayat</small></span></label>`).join('')}</div>
 <div class="row2"><button class="big ghost" id="surAll">Tick all</button><button class="big ghost" id="surNone">Clear all</button></div>
 <label class="set">Show an ayah above the cat <input type="checkbox" id="sA" ${S.set.ayatCard ? 'checked' : ''}></label>
 <label class="set">Change the ayah every ${sel('sM', AYAT_MINUTE_CHOICES, S.set.ayatMinutes, (v) => `${v} minute${v > 1 ? 's' : ''}`)}</label>
 <p class="kind">Quran text (Uthmani) and Indonesian translation (Kemenag) from The Noble Qur'an Encyclopedia, quranenc.com, via quran-json (CC-BY-SA 4.0). Recitation: Mishary Rashid Alafasy, from EveryAyah.com.</p>
 <h3 class="sec">Vacation mode</h3>
 <p class="kind">Going on a trip, or a busy week without the iPad? Vacation mode pauses hunger, sickness and the sick-day count for every animal, so nobody gets sick or dies while ${esc(S.alive ? S.name : 'the pets')} can't be looked after. The cat's age keeps counting. Turn it off when you're back.</p>
 <label class="set">On vacation <input type="checkbox" id="sVac" ${S.set.vacation ? 'checked' : ''}></label>
 <h3 class="sec">How the cat works</h3>
 <p>${S.alive ? `${nm} grows with age: kitten on days 1–9 (eats ½ meal), young cat on days 10–29 (1 meal), adult from day 30 (2 meals). Today is day ${ageDays(S) + 1}; fed ${S.feeds} time${S.feeds === 1 ? '' : 's'} today.` : `There is no cat right now. A new kitten costs ${CFG.CAT_PRICE} coins in the shop; coins, stickers and levels are kept.`}</p>
 <p>Hamsters (${PETS.hamster.price} coins, eat ¼ meal) and rabbits (${PETS.rabbit.price} coins, eat ½ meal) get hungry and sick like the cat; up to ${CFG.MAX_PETS} live in the room. Medicine: cat ${CFG.MED_PRICE}, rabbit ${PETS.rabbit.med}, hamster ${PETS.hamster.med} coins. <b>An animal that stays sick for ${CFG.DIE_AFTER_SICK_H / 24} days without medicine dies.</b> The game warns after 1 and 2 days. Pets: ${S.pets.length ? S.pets.map((p) => PETS[p.kind].name.toLowerCase() + (p.sick ? ' (sick)' : '')).join(', ') : 'none yet'}.</p>
 <p>Blankets (${BLANKETS.basic.price} and ${BLANKETS.premium.price} coins) are where the cat sleeps at night; with one, the cat wakes up happier.</p>
 <p>Feed about every ${CFG.HOURS_PER_MEAL} hours. Hunger slows down while ${nm} sleeps. If the bowl stays empty for ${CFG.SICK_AFTER_EMPTY_H} hours, ${nm} gets sick until it gets medicine. Each right first-try answer pays ${CFG.COINS_PER_CORRECT} coin, in up to ${S.set.limits.homework} homework, ${S.set.limits.murojaah} murojaah, ${S.set.limits.arabic} Arabic and ${S.set.limits.english} English coin rounds a day. Extra rounds are practice only.</p>
 ${import.meta.env.DEV ? '<h3 class="sec">Testing (only in npm run dev)</h3><button class="big ghost" id="skip">Skip ahead 4 hours</button><button class="big ghost" id="addDay">Make the cat 1 day older</button>' : ''}
 <h3 class="sec">Move progress</h3>
 <p class="kind">On iPad and iPhone, the Home Screen app and Safari keep separate games. To continue the same cat somewhere else: copy the progress here, then open Grown-ups there and paste it. Also works between devices.</p>
 <button class="big ghost" id="cpy">Copy my progress</button>
 <textarea class="nm code" id="code" rows="3" placeholder="Paste a progress code here" aria-label="Progress code"></textarea>
 <button class="big ghost" id="paste">Load this progress</button>
 <h3 class="sec">Start over</h3>
 <button class="big ghost" id="rst">Start over with a new cat</button>`, () => {
    const num = (id: string, set: (v: number) => void) => ($<HTMLSelectElement>(id).onchange = (e) => { set(+(e.target as HTMLSelectElement).value); save(); render() })
    for (const [m] of ROUND_KINDS) num('sR-' + m, (v) => (S.set.limits[m] = v))
    num('sB', (v) => (S.set.bed = v))
    num('sW', (v) => (S.set.wake = v))
    $<HTMLInputElement>('sV').onchange = (e) => { S.set.voice = (e.target as HTMLInputElement).checked; save() }
    $<HTMLInputElement>('sPS').onchange = (e) => { S.set.petSounds = (e.target as HTMLInputElement).checked; save() }
    $<HTMLInputElement>('sVac').onchange = (e) => {
      tick() // count the time up to now before pausing, or nothing before resuming
      S.set.vacation = (e.target as HTMLInputElement).checked
      S.last = Date.now(); save(); render()
      toast(S.set.vacation ? 'Vacation mode on: everyone is resting.' : 'Welcome back! Vacation mode is off.')
    }
    $<HTMLSelectElement>('sG').onchange = (e) => { S.set.gender = (e.target as HTMLSelectElement).value as 'girl' | 'boy'; save() }
    const boxes = () => [...document.querySelectorAll<HTMLInputElement>('#surahs input')]
    const saveSurahs = () => {
      const before = new Set(S.set.surahs)
      S.set.surahs = boxes().filter((b) => b.checked).map((b) => +b.value)
      save(); refreshAyatCard()
      // runs in the background; it handles its own errors (offline, storage full)
      void saveForOffline(S.set.surahs.filter((n) => !before.has(n)))
    }
    boxes().forEach((b) => (b.onchange = saveSurahs))
    $('surAll').onclick = () => { boxes().forEach((b) => (b.checked = true)); saveSurahs() }
    $('surNone').onclick = () => { boxes().forEach((b) => (b.checked = false)); saveSurahs() }
    $<HTMLInputElement>('sA').onchange = (e) => { S.set.ayatCard = (e.target as HTMLInputElement).checked; save(); refreshAyatCard() }
    $<HTMLSelectElement>('sM').onchange = (e) => { S.set.ayatMinutes = +(e.target as HTMLSelectElement).value; save(); refreshAyatCard() }
    $<HTMLInputElement>('sVA').onchange = (e) => { S.set.voiceAnswers = (e.target as HTMLInputElement).checked; save() }
    if (voiceSupported()) bindMicTest()
    if (import.meta.env.DEV) bindDevTools()
    const code = $<HTMLTextAreaElement>('code')
    $('cpy').onclick = () => {
      const c = exportCode()
      navigator.clipboard.writeText(c)
        .then(() => toast('Progress copied. Paste it in Grown-ups on the other side.'))
        .catch(() => { code.value = c; code.select(); toast('Select the code and copy it.') })
    }
    $('paste').onclick = () => {
      const s = parseCode(code.value)
      if (!s) { toast('That is not a progress code.'); return }
      $('paste').textContent = `Tap again to replace this cat with ${s.name} (${s.coins} coins, day ${ageDays(s) + 1})`
      $('paste').onclick = () => { replaceWith(s); tick(); refreshAyatCard(); close(); toast(`Welcome back, ${s.name}!`) }
    }
    $('rst').onclick = () => {
      $('rst').textContent = 'Tap again to erase everything'
      $('rst').onclick = () => { reset(); render(); close(); toast('New game started') }
    }
  })
}

const MIC_TEST_FAIL: Record<Exclude<ListenResult, { ok: true }>['why'], string> = {
  unsupported: 'This browser cannot listen.',
  offline: 'No internet connection, or the speech service could not be reached.',
  denied: 'The microphone is blocked. Allow the microphone for this site and turn on Dictation (iPad: Settings → General → Keyboard → Enable Dictation), then try again.',
  nolang: 'This device cannot listen in this language. Add it under Dictation languages, then try again.',
  nospeech: 'Nothing was heard. Tap the test again and speak clearly.',
  aborted: 'Stopped.',
  error: 'Something went wrong. Try again.',
}

/** Microphone test for grown-ups: shows exactly what the device heard (as plain text). */
function bindMicTest(): void {
  const out = $('tOut')
  const test = (lang: VoiceLang, phrase: string) => () => {
    out.textContent = `Listening… say “${phrase}”.`
    listen(lang).then((r) => {
      if (!document.body.contains(out)) return
      out.textContent = r.ok ? `It works! Heard: “${r.heard[0]}”` : MIC_TEST_FAIL[r.why]
    }, () => { out.textContent = MIC_TEST_FAIL.error })
  }
  $('tEn').onclick = test('en', 'hello kitty')
  $('tAr').onclick = test('ar', 'السلام عليكم')
}

/** Testing tools: shown only when running `npm run dev` (import.meta.env.DEV), never in the published game. */
function bindDevTools(): void {
    $('addDay').onclick = () => {
      S.born = dayKey(keyDate(S.born).getTime() - 864e5)
      const st = stageOf(ageDays(S))
      save(); close()
      if (st > S.stage) { S.stage = st; save(); grewUp(st) } else toast('Now day ' + (ageDays(S) + 1))
    }
    $('skip').onclick = () => { S.last -= 4 * 36e5; tick(); toast('Skipped 4 hours') }
}
