export const $ = <T extends HTMLElement = HTMLElement>(s: string, e: ParentNode = document) => e.querySelector<T>(s)!
export const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
export const outline = (pts: [number, number][]) => 'M' + pts.map(p => `${(p[0] * 1000).toFixed(1)} ${(p[1] * 1000).toFixed(1)}`).join('L') + 'Z'
/** A yes or no question in Tada's own style. Escape, or a click outside, means no. */
export const ask = (question: string, detail: string, yes: string, no: string) => new Promise<boolean>(answer => {
  const box = document.createElement('dialog'); box.setAttribute('aria-labelledby', 'ask-q')
  box.innerHTML = `<h2 id="ask-q">${esc(question)}</h2><p>${esc(detail)}</p><form method="dialog" class="row"><button class="main" value="no" autofocus>${esc(no)}</button><button value="yes">${esc(yes)}</button></form>`
  box.onclick = e => { if (e.target === box) box.close('no') }
  box.onclose = () => { box.remove(); answer(box.returnValue === 'yes') }
  document.body.append(box); box.showModal()
})
