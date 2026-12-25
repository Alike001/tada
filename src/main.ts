import './fonts.css'
import './style.css'
import './land.css'
import { $, ask, esc } from './dom.ts'
import { land } from './land.ts'
import { make } from './make.ts'
import { all, load, remove, type Drawing } from './model.ts'
import { canSend, send } from './send.ts'
import * as sound from './sound.ts'
import { mount } from './touch.ts'

const app = $('#app')
let leave = () => {}, here = ''

/** Asks first, because the voice cannot be brought back. */
async function removed(d: Drawing) {
  if (!await ask(`Delete “${d.title}”?`, 'The drawing and the voice will both be gone from this device. You can’t get them back.', 'Delete it', 'Keep it')) return false
  await remove(d.id); return true
}
async function mine(): Promise<() => void> {
  const urls: string[] = [], list = await all().catch(() => [])
  const card = (d: Drawing) => {
    const u = URL.createObjectURL(d.picture), n = d.parts.length; urls.push(u)
    return `<li><a href="#/see/${d.id}"><img alt="" src="${u}"><b>${esc(d.title)}</b></a><p>${d.by ? `By ${esc(d.by)}. ` : ''}${n} ${n === 1 ? 'part' : 'parts'} to find.</p><p class="row"><a class="btn main" href="#/see/${d.id}" aria-label="Open ${esc(d.title)}">Open</a><button data-id="${d.id}" aria-label="Delete ${esc(d.title)}">Delete</button></p></li>`
  }
  app.innerHTML = `<h1 tabindex="-1">Your drawings</h1>${list.length ? `<p class="lead">Saved on this device only.</p><ul class="gallery">${list.map(card).join('')}</ul>` : '<p class="lead">None yet. The first one takes about two minutes.</p>'}<p class="row after"><a class="btn main" href="#/new">Add a drawing</a>${list.length ? '' : '<a class="btn" href="#/new/tobi">Try it with Tobi’s drawing</a>'}</p>`
  $('h1').focus()
  const free = () => urls.forEach(u => URL.revokeObjectURL(u))
  app.querySelectorAll<HTMLButtonElement>('.gallery button').forEach(b => { b.onclick = async () => { if (await removed(list.find(d => d.id === b.dataset.id)!)) route() } })
  return free
}
async function see(id: string) {
  const d = await load(id).catch(() => undefined)
  if (!d) { app.innerHTML = '<h1 tabindex="-1">That drawing is not on this device</h1><p class="after"><a class="btn" href="#/mine">Your drawings</a></p>'; $('h1').focus(); return () => {} }
  const src = URL.createObjectURL(d.picture)
  app.innerHTML = `<h1 tabindex="-1">${esc(d.title)}</h1><p class="lead">${d.by ? `By ${esc(d.by)}. ` : ''}Press start, then slide a finger over it.</p><div id="it"></div><h2>Send it to family</h2><p>${canSend() ? 'One file, with the drawing and the voice inside.' : 'This saves one file to your downloads, with the drawing and the voice inside. Attach it to an email or a message.'} They open it in a web browser. No app, no account.</p><p class="row after"><button class="main send">${canSend() ? 'Send this drawing' : 'Save the file to send'}</button><button class="delete">Delete this drawing</button></p><p class="status" role="status"></p>`
  $('h1').focus()
  $('.send').onclick = async () => {
    const b = $<HTMLButtonElement>('.send'), say = $('.status'); b.disabled = true; say.textContent = 'Packing the drawing.'
    try { say.textContent = { sent: 'Sent.', saved: 'Saved to your downloads. Now attach it to a message.', closed: '' }[await send(d)] } catch { say.textContent = 'The file could not be made. Please try again.' }
    b.disabled = false
  }
  $('.delete').onclick = async () => { if (await removed(d)) location.hash = '#/mine' }
  const off = mount($('#it'), { ...d, src, voice: () => sound.decode(d.voice) })
  return () => { off(); URL.revokeObjectURL(src) }
}
let visit = 0
async function route() {
  const [, page = '', id] = location.hash.split('/'), spot = /^#\w/.test(location.hash) ? location.hash : ''
  const now = `${page}/${id ?? ''}`
  if (spot && here === '/') return // a link inside the landing page: the browser scrolls
  const turn = ++visit; leave(); leave = () => {}; here = now; scrollTo(0, 0)
  app.className = page ? '' : 'land'
  const off = page === 'new' ? make(app, id => { location.hash = `#/see/${id}` }, id === 'tobi') : page === 'see' ? await see(id) : page === 'mine' ? await mine() : land(app)
  if (turn !== visit) return off()
  leave = off
  if (spot) document.querySelector(spot)?.scrollIntoView()
}
addEventListener('hashchange', route); route()
