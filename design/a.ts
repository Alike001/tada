import './base.css'; import './a.css'
import { mount } from '../src/touch.ts'; import { middle } from '../src/shape.ts'; import { how, scene } from './shared.ts'
const page = document.querySelector<HTMLElement>('#page')!
page.innerHTML = `<div class="top"><span class="logo">Tada</span><a class="btn main" href="#">Add your drawing</a></div>
<section class="hero"><h1>His mum is blind. This is how she sees his drawing.</h1><p class="lead">Slide a finger over it and hear Tobi explain every part.</p><div id="it"></div></section>${how}`
const it = document.querySelector<HTMLElement>('#it')!; mount(it, scene)
// Tobi's own words sit around the drawing, each joined to its part by a pencil line
const quotes = [...it.querySelectorAll<HTMLElement>('.parts button')], wires = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); wires.classList.add('wires'); it.append(wires)
quotes.forEach((b, i) => { b.setAttribute('aria-label', scene.parts[i].text); b.textContent = scene.parts[i].text; b.parentElement!.classList.add('q' + i) })
const draw = () => {
  const o = it.getBoundingClientRect(), p = it.querySelector('.pic')!.getBoundingClientRect(); wires.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`)
  wires.innerHTML = quotes.map((b, i) => { const r = b.getBoundingClientRect(), m = middle(scene.parts[i].pts), left = r.right < p.left + 20, x = (left ? r.right + 4 : r.left - 4) - o.left, y = r.top + r.height / 2 - o.top, X = p.left - o.left + m[0] * p.width, Y = p.top - o.top + m[1] * p.height
    return `<path d="M${x} ${y}Q${(x + X) / 2} ${y - 14} ${X} ${Y}"/><circle cx="${X}" cy="${Y}" r="6"/>` }).join('')
}
document.fonts.ready.then(draw); new ResizeObserver(draw).observe(it)
