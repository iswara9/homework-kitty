// Downloads the Juz 30 recitation (one file per ayah) into public/audio/<reciter>/ so the game can
// play it from its own site and keep it for offline use. Already-downloaded files are skipped.
// Recitation: Mishary Rashid Alafasy, from EveryAyah.com. Run: npm run audio
// Never fails the build: if downloads fail, the game streams from EveryAyah instead.
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { readFileSync } from 'node:fs'

const RECITER = { dir: 'alafasy', source: 'https://everyayah.com/data/Alafasy_64kbps' }
const data = JSON.parse(readFileSync(new URL('../src/murojaah/juz30.json', import.meta.url), 'utf8'))
const outDir = new URL(`../public/audio/${RECITER.dir}/`, import.meta.url)
mkdirSync(outDir, { recursive: true })

const keys = data.surahs.flatMap((s) => s.verses.map((_, i) => String(s.n).padStart(3, '0') + String(i + 1).padStart(3, '0')))
const todo = keys.filter((k) => { const f = new URL(`${k}.mp3`, outDir); return !existsSync(f) || statSync(f).size < 1000 })
console.log(`audio: ${keys.length - todo.length} of ${keys.length} already downloaded, fetching ${todo.length}`)

let failed = 0
async function get(k) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(`${RECITER.source}/${k}.mp3`)
      if (!r.ok) throw new Error('HTTP ' + r.status)
      const buf = Buffer.from(await r.arrayBuffer())
      if (buf.length < 1000) throw new Error('too small')
      writeFileSync(new URL(`${k}.mp3`, outDir), buf)
      return
    } catch (e) {
      if (attempt === 3) { failed++; console.warn(`audio: ${k} failed (${e.message})`) }
      else await new Promise((r) => setTimeout(r, 1000 * attempt))
    }
  }
}
const queue = [...todo]
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await get(queue.shift()) }))
console.log(failed ? `audio: ${failed} files failed; the game will stream those from EveryAyah` : 'audio: all files ready')
