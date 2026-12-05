/** Read aloud with the browser's built-in voice (works offline on iPad). */
import { $ } from './util'
import { toast } from './ui/sheet'

let voice: SpeechSynthesisVoice | null = null
let arVoice: SpeechSynthesisVoice | null = null
let current: SpeechSynthesisUtterance | null = null

function pickVoice(): void {
  try {
    const v = speechSynthesis.getVoices()
    voice =
      v.find((x) => /^en[-_]US/i.test(x.lang) && /samantha|google|female|zira|aria/i.test(x.name)) ||
      v.find((x) => /^en[-_](US|GB|AU)/i.test(x.lang)) ||
      v.find((x) => /^en/i.test(x.lang)) ||
      null
    arVoice = v.find((x) => /^ar[-_]SA/i.test(x.lang)) || v.find((x) => /^ar/i.test(x.lang)) || null
  } catch { /* no voices */ }
}
if ('speechSynthesis' in window) {
  pickVoice()
  try { speechSynthesis.onvoiceschanged = pickVoice } catch { /* ignore */ }
}

const spkOn = (on: boolean) => $('spk')?.classList.toggle('talk', on)

/** Speak `t`. `manual` = the child tapped the speaker, so tell them if nothing can be heard.
 *  `lang` 'ar' uses the device's Arabic voice (fine for words, not for Quran recitation). */
export function speak(t: string, manual = false, lang: 'en' | 'ar' = 'en'): void {
  try {
    const ss = window.speechSynthesis
    if (!ss || !window.SpeechSynthesisUtterance) {
      if (manual) toast('Reading aloud is not available in this browser.')
      return
    }
    if (!voice) pickVoice()
    const v = lang === 'ar' ? arVoice : voice
    if (lang === 'ar' && !v && manual) toast('This device has no Arabic voice. Add one in the device language settings.')
    let started = false
    const make = () => {
      const u = new SpeechSynthesisUtterance(t)
      u.lang = v ? v.lang : lang === 'ar' ? 'ar-SA' : 'en-US'
      if (v) u.voice = v
      u.rate = 0.85; u.pitch = 1.1; u.volume = 1
      u.onstart = () => { started = true; spkOn(true) }
      u.onend = u.onerror = () => spkOn(false)
      current = u
      return u
    }
    if (ss.speaking || ss.pending) ss.cancel()
    try { ss.resume() } catch { /* ignore */ }
    const u = make()
    ss.speak(u)
    // Some browsers drop speech that comes right after a cancel: try once more.
    setTimeout(() => { if (!started && current === u && !ss.speaking) { ss.cancel(); ss.speak(make()) } }, 400)
    if (manual) setTimeout(() => { if (!started && !ss.speaking) toast('No sound? Turn the volume up and check the device is not on silent.') }, 2500)
  } catch { /* ignore */ }
}

export function hush(): void {
  try { speechSynthesis.cancel() } catch { /* ignore */ }
}
