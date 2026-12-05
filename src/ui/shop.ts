import { beep } from '../audio'
import { CFG } from '../config'
import { S, save } from '../state'
import { $, clamp } from '../util'
import { art } from '../art'
import { X, openSheet, toast } from './sheet'

export function openShop(): void {
  let q = 1
  const draw = () => {
    const cost = q * CFG.FOOD_PRICE
    openSheet(`<div class="sh-top"><h2>Pet shop</h2><div class="pill"><i class="coin"></i>${S.coins}</div>${X}</div>
 <div class="row"><img class="shopimg" src="${art('food-bag')}" alt=""><div class="t"><h3>Food bag</h3><p>${CFG.MEALS_PER_BAG} meals per bag · ${CFG.FOOD_PRICE} coin each</p></div>
 <div class="step"><button id="mn" aria-label="Fewer">−</button><output>${q}</output><button id="pl" aria-label="More">+</button></div>
 <button class="buy" id="bf" ${S.coins < cost ? 'disabled' : ''}>Buy for ${cost}</button></div>
 <div class="row"><img class="shopimg" src="${art('medicine')}" alt=""><div class="t"><h3>Medicine</h3><p>Makes a sick cat well again · ${CFG.MED_PRICE} coins</p></div>
 <button class="buy" id="bm" ${S.coins < CFG.MED_PRICE || !S.sick ? 'disabled' : ''}>${S.sick ? 'Buy for ' + CFG.MED_PRICE : 'Not sick'}</button></div>
 ${S.coins < CFG.FOOD_PRICE ? '<p class="kind" style="text-align:center;margin-top:14px">Not enough coins. Do homework to earn more!</p>' : ''}`, () => {
      $('mn').onclick = () => { q = Math.max(1, q - 1); draw() }
      $('pl').onclick = () => { q = Math.min(20, q + 1); draw() }
      $('bf').onclick = () => {
        if (S.coins < cost) return
        S.coins -= cost; S.food += q * CFG.MEALS_PER_BAG; save(); beep(true)
        toast('Bought ' + q * CFG.MEALS_PER_BAG + ' meals!')
        q = 1; draw()
      }
      $('bm').onclick = () => {
        if (S.coins < CFG.MED_PRICE || !S.sick) return
        S.coins -= CFG.MED_PRICE; S.sick = false; S.empty = 0; S.happy = clamp(S.happy + 15, 0, 100)
        save(); beep(true); toast(S.name + ' feels better!'); draw()
      }
    })
  }
  draw()
}
