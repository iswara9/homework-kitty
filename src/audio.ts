/** Little sound effects made with the Web Audio API (no audio files). */
let ac: AudioContext | null = null
const ctx = (): AudioContext => {
  const W = window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
  return (ac ||= new (W.AudioContext || W.webkitAudioContext!)())
}

export function beep(ok: boolean): void {
  try {
    const a = ctx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime
    o.connect(g); g.connect(a.destination)
    o.frequency.setValueAtTime(ok ? 660 : 240, t)
    if (ok) o.frequency.setValueAtTime(880, t + 0.12)
    g.gain.setValueAtTime(0.12, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35)
    o.start(t); o.stop(t + 0.36)
  } catch { /* no audio */ }
}

export function giggle(): void {
  try {
    const a = ctx(), t = a.currentTime
    for (let i = 0; i < 4; i++) {
      const o = a.createOscillator(), g = a.createGain()
      o.connect(g); g.connect(a.destination)
      o.frequency.setValueAtTime(700 + i * 90, t + i * 0.09)
      g.gain.setValueAtTime(0.08, t + i * 0.09)
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.08)
      o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.09)
    }
  } catch { /* no audio */ }
}
