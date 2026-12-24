import './style.css'
import './land.css'
import { $, esc } from './dom.ts'
import { land } from './land.ts'
import { make } from './make.ts'
import { all, load, remove } from './model.ts'
import * as sound from './sound.ts'
import { mount } from './touch.ts'

const app = $('#app')
let leave = () => {}, here = ''

async function mine() {
  const urls: string[] = [], list = await all().catch(() => [])
  app.innerHTML = `<h1 tabindex="-1">Your drawings</h1>${list.length ? `<p class="lead">Saved on this device only.</p><ul class="gallery">${list.map(d => { const u = URL.createObjectURL(d.picture); urls.push(u); return `<li><a href="#/see/${d.id}"><img alt="" src="${u}"><b>${esc(d.title)}</b>${d.by ? ` by ${esc(d.by)}` : ''}</a></li>` }).join('')}</ul>` : '<p class="lead">None yet. The first one takes about two minutes.</p>'}<p class="after"><a class="btn main" href="#/new">Add a drawing</a></p>`
  $('h1').focus()
  return () => urls.forEach(u => URL.revokeObjectURL(u))
}
async function see(id: string) {
  const d = await load(id).catch(() => undefined)
  if (!d) { app.innerHTML = '<h1 tabindex="-1">That drawing is not on this device</h1><p class="after"><a class="btn" href="#/mine">Your drawings</a></p>'; $('h1').focus(); return () => {} }
  const src = URL.createObjectURL(d.picture)
  app.innerHTML = `<h1 tabindex="-1">${esc(d.title)}</h1><p class="lead">${d.by ? `By ${esc(d.by)}. ` : ''}Press start, then slide a finger over it.</p><div id="it"></div><p class="after"><button class="delete">Delete this drawing</button></p>`
  $('h1').focus()
  $('.delete').onclick = async () => { if (confirm(`Delete “${d.title}” and the voice with it? This cannot be undone.`)) { await remove(id); location.hash = '#/mine' } }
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
  const off = page === 'new' ? make(app, id => { location.hash = `#/see/${id}` }) : page === 'see' ? await see(id) : page === 'mine' ? await mine() : land(app)
  if (turn !== visit) return off()
  leave = off
  if (spot) document.querySelector(spot)?.scrollIntoView()
}
addEventListener('hashchange', route); route()
