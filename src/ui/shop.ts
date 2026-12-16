/** The shop: food, medicine for each sick animal, blankets (with a colour), hamsters and rabbits, a new cat. */
import { beep } from '../audio'
import { art } from '../art'
import { BLANKETS, BLANKET_COLOURS, CFG, PETS } from '../config'
import { adoptCat, buyBlanket, buyPet, cure, medPrice, sickLevel } from '../care'
import { S, save } from '../state'
import type { BlanketKind, PetKind } from '../types'
import { $, esc } from '../util'
import { X, openSheet, toast } from './sheet'

export function openShop(): void {
  let q = 1
  const draw = () => {
    const cost = q * CFG.FOOD_PRICE
    const sick = [
      ...(S.alive && S.sick ? [{ id: 'cat', name: esc(S.name), level: sickLevel(S) }] : []),
      ...S.pets.filter((p) => p.sick).map((p) => ({ id: p.id, name: 'Your ' + PETS[p.kind].name.toLowerCase(), level: sickLevel(p) })),
    ]
    const room = CFG.MAX_PETS - S.pets.length
    const btn = (id: string, price: number, ok = true, label = `Buy for ${price}`) =>
      `<button class="buy" id="${id}" ${S.coins < price || !ok ? 'disabled' : ''}>${label}</button>`

    openSheet(`<div class="sh-top"><h2>Pet shop</h2><div class="pill"><i class="coin"></i>${S.coins}</div>${X}</div>
 ${S.alive ? '' : `<div class="row"><img class="shopimg" src="${art('cat-happy')}" alt=""><div class="t"><h3>Adopt a cat</h3><p>A new kitten for your room · ${CFG.CAT_PRICE} coins</p></div>${btn('bCat', CFG.CAT_PRICE)}</div>`}
 <div class="row"><img class="shopimg" src="${art('food-bag')}" alt=""><div class="t"><h3>Food bag</h3><p>${CFG.MEALS_PER_BAG} meals per bag · ${CFG.FOOD_PRICE} coin each</p></div>
 <div class="step"><button id="mn" aria-label="Fewer">−</button><output>${q}</output><button id="pl" aria-label="More">+</button></div>
 ${btn('bf', cost)}</div>
 ${sick.length
    ? sick.map((a) => `<div class="row"><img class="shopimg" src="${art('medicine')}" alt=""><div class="t"><h3>Medicine</h3><p>${a.name} ${a.level === 2 ? 'is very, very sick!' : a.level === 1 ? 'is very sick' : 'is sick'} · ${medPrice(S, a.id)} coins</p></div>${btn('m-' + a.id, medPrice(S, a.id))}</div>`).join('')
    : `<div class="row"><img class="shopimg" src="${art('medicine')}" alt=""><div class="t"><h3>Medicine</h3><p>Makes a sick pet well again</p></div><button class="buy" disabled>Nobody is sick</button></div>`}
 <h3 class="shop-sec">New friends · ${S.pets.length} of ${CFG.MAX_PETS}</h3>
 ${(Object.keys(PETS) as PetKind[]).map((k) => `<div class="row"><img class="shopimg" src="${art(k + '-sit')}" alt=""><div class="t"><h3>${PETS[k].name}</h3><p>Eats ${PETS[k].portion === 0.25 ? '¼' : '½'} meal · needs care like the cat</p></div>${btn('p-' + k, PETS[k].price, room > 0, room > 0 ? `Buy for ${PETS[k].price}` : 'Room is full')}</div>`).join('')}
 <h3 class="shop-sec">Blankets</h3>
 ${(Object.keys(BLANKETS) as BlanketKind[]).map((k) => {
    const owned = S.blankets[k]
    return `<div class="row"><img class="shopimg" src="${art(`blanket-${k}-${owned || 'pink'}`)}" alt=""><div class="t"><h3>${BLANKETS[k].name}</h3><p>${BLANKETS[k].about} · ${owned ? 'yours!' : BLANKETS[k].price + ' coins'}</p></div>${owned ? `<button class="buy" id="b-${k}">Colour</button>` : btn('b-' + k, BLANKETS[k].price)}</div>`
  }).join('')}
 ${S.coins < CFG.FOOD_PRICE ? '<p class="kind" style="text-align:center;margin-top:14px">Not enough coins. Do homework to earn more!</p>' : ''}`, () => {
      $('mn').onclick = () => { q = Math.max(1, q - 1); draw() }
      $('pl').onclick = () => { q = Math.min(20, q + 1); draw() }
      $('bf').onclick = () => {
        if (S.coins < cost) return
        S.coins -= cost; S.food += q * CFG.MEALS_PER_BAG; save(); beep(true)
        toast('Bought ' + q * CFG.MEALS_PER_BAG + ' meals!')
        q = 1; draw()
      }
      for (const a of sick) $('m-' + a.id).onclick = () => {
        if (!cure(S, a.id)) return
        save(); beep(true); toast(`${a.id === 'cat' ? S.name : a.name} feels better!`); draw()
      }
      for (const k of Object.keys(PETS) as PetKind[]) $('p-' + k).onclick = () => {
        if (!buyPet(S, k)) return
        save(); beep(true); toast(`Welcome, little ${PETS[k].name.toLowerCase()}!`); draw()
      }
      for (const k of Object.keys(BLANKETS) as BlanketKind[]) $('b-' + k).onclick = () => pickColour(k)
      const cat = document.getElementById('bCat')
      if (cat) cat.onclick = adopt
    })
  }

  /** Choose a colour: buying the blanket, or changing the colour of one already bought (free). */
  const pickColour = (k: BlanketKind) => {
    const owned = S.blankets[k]
    openSheet(`<div class="sh-top"><h2>${BLANKETS[k].name}</h2>${X}</div>
 <p class="lead">${owned ? 'Pick a new colour (free).' : `Pick a colour. It costs ${BLANKETS[k].price} coins.`}</p>
 <div class="swatches">${BLANKET_COLOURS.map((c) => `<button class="swatch${owned === c.id ? ' on' : ''}" data-c="${c.id}"><img src="${art(`blanket-${k}-${c.id}`)}" alt="">${c.name}</button>`).join('')}</div>
 <button class="big ghost" id="back">Back to the shop</button>`, () => {
      document.querySelectorAll<HTMLButtonElement>('.swatch').forEach((b) => (b.onclick = () => {
        const c = BLANKET_COLOURS.find((x) => x.id === b.dataset.c)
        if (!c) return
        if (!buyBlanket(S, k, c.id)) { toast('Not enough coins yet. Do homework to earn more!'); return }
        save(); beep(true)
        toast(owned ? `Now it’s ${c.name.toLowerCase()}!` : `A ${c.name.toLowerCase()} ${BLANKETS[k].name.toLowerCase()}! ${S.alive ? S.name + ' will sleep on it tonight.' : ''}`)
        draw()
      }))
      $('back').onclick = draw
    })
  }

  const adopt = () => {
    openSheet(`<div class="sh-top"><h2>Adopt a cat</h2>${X}</div><p class="lead">What will you call your new kitten?</p>
 <input class="nm" id="nm" maxlength="14" autocomplete="off" aria-label="Cat name"><button class="big" id="ok">Adopt for ${CFG.CAT_PRICE} coins</button><button class="big ghost" id="back">Back to the shop</button>`, () => {
      const i = $<HTMLInputElement>('nm')
      $('ok').onclick = () => {
        if (!i.value.trim()) { toast('Give your kitten a name first.'); return }
        if (!adoptCat(S, i.value)) { toast('Not enough coins yet.'); return }
        save(); beep(true); toast(`Welcome home, ${S.name}!`); draw()
      }
      $('back').onclick = draw
    })
  }
  draw()
}
