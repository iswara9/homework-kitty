/** The game's pictures (src/assets/art/*.webp, made by scripts/art/prepare.py). */
const files = import.meta.glob('./assets/art/*.webp', { eager: true, import: 'default' }) as Record<string, string>

/** URL of a picture by name, e.g. art('cat-happy'). */
export function art(name: string): string {
  const url = files[`./assets/art/${name}.webp`]
  if (!url) throw new Error('missing picture: ' + name)
  return url
}

/** True if the picture exists (for optional pictures that may arrive later). */
export const hasArt = (name: string): boolean => `./assets/art/${name}.webp` in files

/** Fill in every element marked data-art="name": <img> gets src, SVG <image> gets href. */
export function applyArt(root: ParentNode = document): void {
  root.querySelectorAll<Element>('[data-art]').forEach((el) => {
    const url = art(el.getAttribute('data-art')!)
    if (el instanceof HTMLImageElement) el.src = url
    else el.setAttribute('href', url)
  })
}
