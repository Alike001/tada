// Runs inside the single file you send to family. It carries everything it needs, so it works with no internet.
import hand from '@fontsource/gochi-hand/files/gochi-hand-latin-400-normal.woff2?inline'
import css from './style.css?inline'
import { $, esc } from './dom.ts'
import * as sound from './sound.ts'
import { mount, type Scene } from './touch.ts'

const { voice, ...d } = JSON.parse($('#tada').textContent!) as Omit<Scene, 'voice'> & { voice: string }
document.head.append(Object.assign(document.createElement('style'), { textContent: `@font-face{font-family:'Gochi Hand';src:url(${hand})}${css}` }))
document.body.innerHTML = `<main><h1>${esc(d.title)}</h1><p class="lead">${d.by ? `By ${esc(d.by)}. ` : ''}Press start, then slide a finger over it.</p><div id="it"></div><p class="small">Made with Tada.</p></main>`
mount($('#it'), { ...d, voice: () => sound.decode(new Blob([Uint8Array.from(atob(voice), c => c.charCodeAt(0))])) })
