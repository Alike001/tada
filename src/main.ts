import './style.css'
import { $, esc } from './dom.ts'
import { make } from './make.ts'
import { all, load, remove } from './model.ts'
import sample from './sample.json'
import * as sound from './sound.ts'
import { mount, type Scene } from './touch.ts'

const app = $('#app')
let leave = () => {}
const fetched = async () => sound.decode(await (await fetch('/sample/voice.mp3')).blob())

async function home() {
  app.innerHTML = `<h1>Touch the drawing. Hear the child who made it.</h1>
    <p class="lead">Tobi drew this for his mum, who is blind. Press start, then slide a finger over it.</p><div id="try"></div>
    <h2>Your drawings</h2><div id="mine"></div><p><a class="btn main" href="#/new">Add a drawing</a></p>
    <p class="small">The drawing is real. Tobi, his words and his voice are made up for this sample: the voice is a computer voice made to sound younger. <a href="https://commons.wikimedia.org/wiki/File:Barnebilde_tegning_med_sol_og_blomster.jpg">Drawing shared by Øyvind Holmstad</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, straightened and brightened.</p>`
  const off = mount($('#try'), { ...sample, src: '/sample/drawing.jpg', voice: fetched } as unknown as Scene)
  const urls: string[] = [], mine = await all().catch(() => [])
  $('#mine').innerHTML = mine.length ? `<ul class="gallery">${mine.map(d => { const u = URL.createObjectURL(d.picture); urls.push(u); return `<li><a href="#/see/${d.id}"><img alt="" src="${u}"><b>${esc(d.title)}</b>${d.by ? ` by ${esc(d.by)}` : ''}</a></li>` }).join('')}</ul>` : '<p>None yet. They stay on this device.</p>'
  return () => { off(); urls.forEach(URL.revokeObjectURL) }
}
async function see(id: string) {
  const d = await load(id).catch(() => undefined)
  if (!d) { app.innerHTML = '<h1>That drawing is not on this device</h1><p><a class="btn" href="#/">Go back</a></p>'; return () => {} }
  const src = URL.createObjectURL(d.picture)
  app.innerHTML = `<p><a href="#/">All drawings</a></p><h1 tabindex="-1">${esc(d.title)}</h1><p class="lead">${d.by ? `By ${esc(d.by)}. ` : ''}Press start, then slide a finger over it.</p><div id="it"></div><p><button class="delete">Delete this drawing</button></p>`
  $('h1').focus()
  $('.delete').onclick = async () => { if (confirm(`Delete “${d.title}” and the voice with it? This cannot be undone.`)) { await remove(id); location.hash = '#/' } }
  const off = mount($('#it'), { ...d, src, voice: () => sound.decode(d.voice) })
  return () => { off(); URL.revokeObjectURL(src) }
}
let visit = 0
async function route() {
  const mine = ++visit; leave(); leave = () => {}; scrollTo(0, 0)
  const [, page, id] = location.hash.split('/')
  const off = page === 'new' ? make(app, id => { location.hash = `#/see/${id}` }) : page === 'see' ? await see(id) : await home()
  if (mine === visit) leave = off; else off()
}
addEventListener('hashchange', route); route()
