import { S, save } from '../state'
import { $ } from '../util'
import { render } from './scene'
import { X, close, openSheet } from './sheet'

export function openRename(): void {
  openSheet(`<div class="sh-top"><h2>Name your cat</h2>${X}</div>
 <input class="nm" id="nm" maxlength="14" autocomplete="off"><button class="big" id="nmOk">Save name</button>`, () => {
    const i = $<HTMLInputElement>('nm')
    i.value = S.name
    $('nmOk').onclick = () => {
      const v = i.value.trim()
      if (v) { S.name = v; save(); render() }
      close()
    }
  })
}
