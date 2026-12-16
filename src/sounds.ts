/** Pet sounds (src/assets/sounds/*.mp3, made by scripts/art/prepare_pets.py from CC0 Freesound recordings).
 *  Played with Web Audio so they start instantly and can overlap. Grown-ups can turn them off. */
import { S } from './state'

const files = import.meta.glob('./assets/sounds/*.mp3', { eager: true, import: 'default', query: '?url' }) as Record<string, string>
export type SoundName = 'cat-meow-1' | 'cat-meow-2' | 'cat-call' | 'cat-purr' | 'hamster-squeak' | 'rabbit-sound'

let ac: AudioContext | null = null
const buffers = new Map<string, Promise<AudioBuffer | null>>()

function ctx(): AudioContext | null {
  try {
    const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
    const C = W.AudioContext || W.webkitAudioContext
    return C ? (ac ||= new C()) : null
  } catch { return null }
}

function load(name: SoundName): Promise<AudioBuffer | null> {
  const url = files[`./assets/sounds/${name}.mp3`]
  const a = ctx()
  if (!url || !a) return Promise.resolve(null)
  let p = buffers.get(name)
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('sound ' + r.status))))
      .then((b) => new Promise<AudioBuffer>((res, rej) => a.decodeAudioData(b, res, rej)))
      .catch(() => { buffers.delete(name); return null })
    buffers.set(name, p)
  }
  return p
}

/** Play a sound if pet sounds are on. Call from a tap so the browser allows audio. */
export function sound(name: SoundName, volume = 0.8): void {
  if (!S.set.petSounds) return
  const a = ctx()
  if (!a) return
  if (a.state === 'suspended') a.resume().catch(() => {})
  load(name).then((buf) => {
    if (!buf) return
    const src = a.createBufferSource(), g = a.createGain()
    g.gain.value = volume
    src.buffer = buf
    src.connect(g); g.connect(a.destination)
    src.start()
  }).catch(() => {})
}

export const meow = (): void => sound(Math.random() < 0.5 ? 'cat-meow-1' : 'cat-meow-2')
