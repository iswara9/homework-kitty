/** Recitation (Mishary Rashid Alafasy, from EveryAyah.com), one file per ayah.
 *  The build downloads Juz 30 into the site (public/audio) so it can be kept for offline use;
 *  if that didn't happen, it streams from EveryAyah. */
import { hush } from '../speech'
import { toast } from '../ui/sheet'
import { ayahKey, surahByN } from './data'

const REMOTE = 'https://everyayah.com/data/Alafasy_64kbps/'
/** Must match the runtime cache name in vite.config.ts. */
export const AUDIO_CACHE = 'quran-audio'

export const audioUrl = (key: string): string =>
  __AUDIO_LOCAL__ ? `${import.meta.env.BASE_URL}audio/alafasy/${key}.mp3` : `${REMOTE}${key}.mp3`

let player: HTMLAudioElement | null = null
let current = ''
let activeBtn: HTMLElement | null = null

const mark = (b: HTMLElement | null) => {
  activeBtn?.classList.remove('playing')
  activeBtn = b
  activeBtn?.classList.add('playing')
}

/** Play an ayah. Tapping the same button while it plays stops it. */
export function playAyah(key: string, btn: HTMLElement | null = null): void {
  hush()
  player ||= new Audio()
  if (current === key && !player.paused) { stopAyah(); return }
  current = key
  player.src = audioUrl(key)
  player.onended = () => { mark(null); current = '' }
  mark(btn)
  player.play().catch(() => {
    mark(null)
    toast('Could not play the recitation. It needs internet the first time.')
  })
}

export function stopAyah(): void {
  if (player && !player.paused) player.pause()
  current = ''
  mark(null)
}

/** Download the recitation of these surahs into the offline cache (only when the site has its own copy). */
export async function saveForOffline(surahs: number[]): Promise<void> {
  if (!__AUDIO_LOCAL__ || !('caches' in window)) return
  try {
    const cache = await caches.open(AUDIO_CACHE)
    for (const n of surahs) {
      for (let i = 1; i <= surahByN(n).verses.length; i++) {
        const url = new URL(audioUrl(ayahKey(n, i)), location.href).href
        if (await cache.match(url)) continue
        const r = await fetch(url)
        if (r.ok) await cache.put(url, r)
      }
    }
  } catch { /* offline or storage full: it will be cached when played instead */ }
}
