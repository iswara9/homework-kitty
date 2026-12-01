import { SK, SKILL_IDS, TIERS, skOf, stickerCount, sticker, tierOf } from '../skills'
import { X, openSheet } from './sheet'

export function openStickerBook(): void {
  openSheet(`<div class="sh-top"><h2>Sticker book</h2>${X}</div>
 <p class="kind">${stickerCount()} of ${SKILL_IDS.length * 3} stickers. Win them by answering right on the first try.</p>
 <div class="book">${SKILL_IDS.map((id) => {
    const k = skOf(id), t = tierOf(id), next = TIERS[t]
    return `<div class="stk">${sticker(id, t, 84)}<b>${SK[id][1]}</b><span>${SK[id][0]} · level ${k.lv}</span><span class="tiers">${TIERS.map((x, i) => `<i style="background:${i < t ? x[2] : 'var(--line)'}"></i>`).join('')}</span><small>${next ? `${k.r} of ${next[0]} for ${next[1].toLowerCase()}` : 'All stickers won!'}</small></div>`
  }).join('')}</div>`)
}
