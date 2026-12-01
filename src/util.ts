/** Small helpers shared by the whole game. */
export const $ = <T extends Element = HTMLElement>(id: string): T => document.getElementById(id) as unknown as T
export const now = (): number => Date.now()
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** Escape text before putting it into HTML (the cat's name is typed by the child). */
export const esc = (s: unknown): string =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Random whole number from 0 to n-1. */
export const R = (n: number): number => Math.floor(Math.random() * n)
export const pick = <T>(a: readonly T[]): T => a[R(a.length)]
export const shuf = <T>(arr: readonly T[]): T[] => {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = R(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
/** ["a","b","c"] -> "a, b, or c" (for reading options aloud). */
export const orList = (a: readonly string[]): string =>
  a.length > 1 ? a.slice(0, -1).join(', ') + ', or ' + a[a.length - 1] : (a[0] ?? '')
