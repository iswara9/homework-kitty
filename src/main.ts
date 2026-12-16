/** Start-up: draw the room, load the saved game, connect the buttons, keep time ticking. */
import '@fontsource/fredoka/latin-400.css'
import '@fontsource/fredoka/latin-500.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import '@fontsource/amiri-quran/arabic-400.css'
import './styles.css'
import { registerSW } from 'virtual:pwa-register'
import { openHomework, openIslamic } from './quiz/flow'
import { stopAyah } from './murojaah/audio'
import { refreshAyatCard } from './murojaah/ayatCard'
import { load } from './state'
import { openGrownups } from './ui/grownups'
import { openRename } from './ui/name'
import { call, feed, mountScene, play, render, tick } from './ui/scene'
import { initSheets, setAfterClose } from './ui/sheet'
import { openShop } from './ui/shop'
import { openStickerBook } from './ui/stickers'
import { $ } from './util'
import { applyArt } from './art'
import { S } from './state'
import { X, openSheet } from './ui/sheet'

/** The Home Screen app on iPad/iPhone starts with its own empty game. The first time it opens with a new cat,
 *  explain how to bring the cat over from Safari. */
function hintMoveProgress(): void {
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone
  const isNew = S.care === 0 && !Object.keys(S.log).length && !Object.keys(S.sk).length
  let shown = false
  try { shown = localStorage.getItem('homework-kitty-move-hint') === '1'; localStorage.setItem('homework-kitty-move-hint', '1') } catch { /* ignore */ }
  if (!standalone || !isNew || shown) return
  openSheet(`<div class="sh-top"><h2>Played in Safari before?</h2>${X}</div>
 <p class="lead">This Home Screen app keeps its own game. To bring your cat here:</p>
 <ol><li>Open the game in Safari, go to <b>Grown-ups → Move progress</b> and tap <b>Copy my progress</b>.</li>
 <li>Come back here, open <b>Grown-ups → Move progress</b>, paste, and tap <b>Load this progress</b>.</li></ol>
 <button class="big" data-close>OK</button>`)
}

mountScene()
applyArt()
initSheets()
setAfterClose(() => { stopAyah(); render() })
load()

$('aFeed').onclick = feed
$('aPlay').onclick = play
$('aShop').onclick = () => { tick(); openShop() }
$('aStick').onclick = () => { tick(); openStickerBook() }
$('aQuiz').onclick = () => { tick(); openHomework() }
$('aQuran').onclick = () => { tick(); openIslamic() }
$('nameBtn').onclick = () => (S.alive ? openRename() : openShop())
$('aCall').onclick = call
$('aParent').onclick = openGrownups

tick()
refreshAyatCard()
hintMoveProgress()
setInterval(tick, 30000)
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick() })

// Offline support. Installed copies update themselves when a new version is online.
registerSW({ immediate: true })

/** Remove caches left by the old hand-written service worker (kitty-v1 … kitty-v8),
 *  but only once the new one is in charge, so the game keeps working offline in between. */
async function removeOldCaches(): Promise<void> {
  if (!('caches' in window) || !('serviceWorker' in navigator)) return
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg?.active || reg.waiting || reg.installing) return
  const keys = await caches.keys()
  if (!keys.some((k) => k.startsWith('workbox-precache'))) return
  await Promise.all(keys.filter((k) => k.startsWith('kitty-')).map((k) => caches.delete(k)))
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.ready.then(removeOldCaches).catch(() => {})
  navigator.serviceWorker.addEventListener('controllerchange', () => { removeOldCaches().catch(() => {}) })
}
