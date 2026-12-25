// The heart of Tada: a drawing you explore with a finger and hear in the child's voice.
import { $, esc, outline, wait } from './dom.ts'
import type { Part } from './model.ts'
import { middle, under } from './shape.ts'
import * as sound from './sound.ts'

export type Scene = { title: string; by: string; width: number; height: number; src: string; voice: () => Promise<AudioBuffer>; parts: Part[]; tada?: number[] }

type Options = {
  night?: boolean // hide the drawing; each part appears only once it has been heard
  hint?: string
  part?: (i: number) => void // which part is playing, -1 for none
  finger?: (x: number, y: number) => void // where the finger is, -1 when lifted
}
export function mount(el: HTMLElement, d: Scene, { night = false, hint = '', part, finger: follow }: Options = {}) {
  const mids = d.parts.map(p => middle(p.pts)), ratio = d.width / d.height
  // Named, invisible buttons lie over the parts, so a phone's screen reader finds them where they were drawn. Biggest first: a door stays above its house.
  const spots = () => d.parts.map((p, i) => { const xs = p.pts.map(q => q[0]), ys = p.pts.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys); return { i, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y } }).sort((a, b) => b.w * b.h - a.w * a.h)
    .map(b => `<button class="spot" tabindex="-1" data-i="${b.i}" aria-label="${esc(d.parts[b.i].name)}" style="left:${b.x * 100}%;top:${b.y * 100}%;width:${b.w * 100}%;height:${b.h * 100}%"></button>`).join('')
  el.innerHTML = `
    <div class="pic${night ? ' night' : ''}" style="aspect-ratio:${d.width}/${d.height}"><img alt="Drawing: ${esc(d.title)}. The buttons below play each part." src="${d.src}">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${night ? d.parts.map((p, i) => `<clipPath id="cut${i}"><polygon points="${p.pts.map(q => `${q[0] * 1000},${q[1] * 1000}`).join(' ')}"/></clipPath><image href="${d.src}" width="1000" height="1000" preserveAspectRatio="none" clip-path="url(#cut${i})"/>`).join('') : ''}${d.parts.map(p => `<path d="${outline(p.pts)}"/>`).join('')}</svg>
      ${spots()}<button class="main start">Start with sound</button></div>
    <p class="said">${hint}</p>
    <div class="row"><button class="main close">Close your eyes</button><button class="round">Take me round</button></div>
    <h2>Every part of the drawing</h2>
    <ul class="parts">${d.parts.map((p, i) => `<li><button data-i="${i}">${esc(p.name)}</button></li>`).join('')}</ul>
    <div class="dark" role="dialog" aria-modal="true" aria-label="Close your eyes" hidden><p class="count" aria-live="polite"></p><div class="seen"><img alt="Drawing: ${esc(d.title)}" src="${d.src}"></div><button class="open">Open your eyes</button></div>`
  const pic = $('.pic', el), dark = $('.dark', el), start = $('.start', el), said = $('.said', el), count = $('.count', el), lines = [...el.querySelectorAll('path')]
  let voice: AudioBuffer | undefined, cur = -1, turn = 0, back: HTMLElement | null = null
  const found = new Set<number>(), done = () => dark.classList.contains('done')

  async function ready() {
    if (!voice) said.textContent = 'Getting the sound ready.'
    start.hidden = true
    try { await sound.wake(); voice ??= await d.voice(); return true } catch { start.hidden = false; said.textContent = 'The sound could not be loaded. Please check your connection and try again.'; return false }
  }
  const mark = (i: number) => { el.querySelectorAll('.parts button').forEach((b, k) => b.classList.toggle('on', k === i)); lines.forEach((l, k) => l.classList.toggle('on', k === i)); said.textContent = i < 0 ? '' : d.parts[i].text ? `“${d.parts[i].text}”` : d.parts[i].name; part?.(i) }
  const tally = () => { if (!done()) count.textContent = `Found ${found.size} of ${d.parts.length}` }

  async function hear(i: number) {
    cur = i; mark(i); found.add(i); tally(); el.querySelectorAll('image')[i]?.classList.add('found'); navigator.vibrate?.(18)
    await sound.say(voice!, d.parts[i].start, d.parts[i].end, mids[i][0])
    if (!dark.hidden && !done() && found.size === d.parts.length) {
      dark.classList.add('done'); count.textContent = 'You found everything.'
      if (d.tada) await sound.say(voice!, d.tada[0], d.tada[1])
    }
  }
  function lead(x: number, y: number) {
    const left = d.parts.map((_, i) => i).filter(i => !found.has(i)), pool = left.length ? left : d.parts.map((_, i) => i)
    const [far, i] = pool.map(i => [Math.hypot(mids[i][0] - x, (mids[i][1] - y) / ratio), i]).sort((a, b) => a[0] - b[0])[0]
    sound.guide(mids[i][0] - x, far)
  }
  function finger(box: HTMLElement) {
    let down = false
    const go = (e: PointerEvent) => {
      const r = box.getBoundingClientRect(), W = box === dark ? Math.min(r.width, r.height * ratio) : r.width, H = W / ratio
      const x = (e.clientX - r.left - (r.width - W) / 2) / W, y = (e.clientY - r.top - (r.height - H) / 2) / H
      if (box === pic) follow?.(Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y)))
      const p = under(x, y, d.parts, W, H), i = p ? d.parts.indexOf(p) : -1
      if (i >= 0) { sound.quiet(); if (i !== cur) hear(i) } else {
        if (!sound.talking()) { cur = -1; mark(-1); said.textContent = 'Nobody talked about this spot. Follow the tone.' }
        lead(x, y)
      }
    }
    box.addEventListener('pointerdown', e => {
      if ((e.target as HTMLElement).closest('.start,.open') || done() || !voice || !sound.awake()) return
      e.preventDefault(); turn++; down = true; cur = -1
      try { box.setPointerCapture(e.pointerId) } catch { /* finger already gone */ }
      go(e)
    })
    box.addEventListener('pointermove', e => { if (down && !done()) go(e) })
    for (const n of ['pointerup', 'pointercancel'] as const) box.addEventListener(n, () => { down = false; sound.quiet(); follow?.(-1, -1); if (voice) sound.wake() })
  }
  finger(pic); finger(dark)

  // The finger needs the whole picture on screen. Checked again after loading, because late fonts can push it down.
  const show = () => { const r = pic.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) pic.scrollIntoView({ block: 'center', behavior: 'instant' }) }
  start.onclick = async () => { show(); const ok = await ready(); await document.fonts.ready; show(); if (ok) said.textContent = 'Now slide a finger over the drawing. The tone rises as you get closer.' }
  // A screen reader's double tap arrives as a click with no finger behind it
  pic.onclick = async e => { const b = (e.target as HTMLElement).closest<HTMLElement>('.spot'); if (b && !sound.talking() && await ready()) { turn++; hear(Number(b.dataset.i)) } }
  $('.parts', el).onclick = async e => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; turn++; if (await ready()) hear(Number(b.dataset.i)) }
  $('.round', el).onclick = async () => {
    const mine = ++turn; if (!await ready()) return
    for (let i = 0; i < d.parts.length && mine === turn; i++) { await hear(i); await wait(350) }
    if (mine === turn) mark(-1)
  }
  $('.close', el).onclick = async () => {
    back = document.activeElement as HTMLElement; turn++; sound.hush(); mark(-1); found.clear(); cur = -1
    dark.classList.remove('done'); dark.hidden = false; tally(); $('.open', el).focus()
    document.documentElement.requestFullscreen?.().catch(() => {})
    if (!await ready()) open()
  }
  const open = () => { turn++; sound.hush(); sound.quiet(); dark.hidden = true; cur = -1; if (document.fullscreenElement) document.exitFullscreen(); back?.focus() }
  $('.open', el).onclick = open
  const keys = (e: KeyboardEvent) => { if (dark.hidden) return; if (e.key === 'Escape') open(); if (e.key === 'Tab') { e.preventDefault(); $('.open', el).focus() } }
  addEventListener('keydown', keys)
  return () => { turn++; sound.hush(); sound.quiet(); removeEventListener('keydown', keys) }
}
