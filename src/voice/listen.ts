/**
 * Listen to one spoken answer with the browser's speech recognition.
 *
 * Privacy and safety:
 *  - The microphone only starts when the child taps the microphone button, and stops after LISTEN_MS.
 *  - The browser sends the voice to Apple (Safari) or Google (Chrome) to turn it into text, so it needs
 *    the internet. The game never records, stores or uploads audio or text itself.
 *  - Results are plain text, cut to MAX_CHARS, and are only ever shown with textContent.
 */
import { MAX_ALTERNATIVES, MAX_CHARS, type VoiceLang } from './match'

interface Alt { transcript: string }
interface ResultList { length: number; [i: number]: { length: number; [j: number]: Alt } }
interface Recognizer {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onaudiostart: (() => void) | null
  onresult: ((e: { results: ResultList }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognizerCtor = new () => Recognizer

export type ListenFail = 'unsupported' | 'offline' | 'denied' | 'nolang' | 'nospeech' | 'aborted' | 'error'
export type ListenResult = { ok: true; heard: string[] } | { ok: false; why: ListenFail }

const LANGS: Record<VoiceLang, string> = { en: 'en-US', ar: 'ar-SA', id: 'id-ID' }
const LISTEN_MS = 8000
/** After a network error, don't offer voice again for a while (Wi-Fi without real internet). */
const NET_PAUSE_MS = 2 * 60_000

let active: Recognizer | null = null
let blocked = false
let netFailAt = 0
const noLang = new Set<VoiceLang>()

function ctor(): RecognizerCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognizerCtor; webkitSpeechRecognition?: RecognizerCtor }
  return w.SpeechRecognition || w.webkitSpeechRecognition
}

/** The browser can listen at all (needs https). */
export const voiceSupported = (): boolean => !!ctor() && window.isSecureContext

/** Offer the microphone now? Needs support, internet, and no recent "not allowed" or network error. */
export function voiceUsable(lang: VoiceLang): boolean {
  return voiceSupported() && !blocked && !noLang.has(lang) && navigator.onLine !== false && Date.now() - netFailAt > NET_PAUSE_MS
}

export function stopListening(): void {
  const r = active
  active = null
  if (r) try { r.abort() } catch { /* already stopped */ }
}

/** Must be called straight from a tap, so the browser allows the microphone. */
export function listen(lang: VoiceLang, onStart?: () => void): Promise<ListenResult> {
  const C = ctor()
  if (!C || !window.isSecureContext) return Promise.resolve({ ok: false, why: 'unsupported' })
  if (navigator.onLine === false) return Promise.resolve({ ok: false, why: 'offline' })
  stopListening()
  return new Promise((resolve) => {
    let r: Recognizer
    try { r = new C() } catch { resolve({ ok: false, why: 'unsupported' }); return }
    active = r
    let settled = false
    const timer = window.setTimeout(() => { try { r.stop() } catch { /* ignore */ } }, LISTEN_MS)
    const finish = (v: ListenResult) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (active === r) active = null
      if (v.ok) { blocked = false; noLang.delete(lang) }
      resolve(v)
    }
    r.lang = LANGS[lang]
    r.continuous = false
    r.interimResults = false
    r.maxAlternatives = MAX_ALTERNATIVES
    r.onaudiostart = () => onStart?.()
    r.onresult = (e) => {
      const heard: string[] = []
      const res = e.results
      for (let i = 0; i < res.length; i++) {
        for (let j = 0; j < res[i].length && heard.length < MAX_ALTERNATIVES; j++) {
          const t = res[i][j]?.transcript
          if (typeof t === 'string' && t.trim()) heard.push(t.trim().slice(0, MAX_CHARS))
        }
      }
      finish(heard.length ? { ok: true, heard } : { ok: false, why: 'nospeech' })
    }
    r.onerror = (e) => {
      switch (e.error) {
        case 'not-allowed': case 'service-not-allowed': case 'audio-capture':
          blocked = true; finish({ ok: false, why: 'denied' }); break
        case 'network':
          netFailAt = Date.now(); finish({ ok: false, why: 'offline' }); break
        case 'language-not-supported':
          noLang.add(lang); finish({ ok: false, why: 'nolang' }); break
        case 'no-speech': finish({ ok: false, why: 'nospeech' }); break
        case 'aborted': finish({ ok: false, why: 'aborted' }); break
        default: finish({ ok: false, why: 'error' })
      }
    }
    r.onend = () => finish({ ok: false, why: 'nospeech' })
    try { r.start() } catch { finish({ ok: false, why: 'error' }) }
  })
}
