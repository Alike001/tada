export const $ = <T extends HTMLElement = HTMLElement>(s: string, e: ParentNode = document) => e.querySelector<T>(s)!
export const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
export const outline = (pts: [number, number][]) => 'M' + pts.map(p => `${(p[0] * 1000).toFixed(1)} ${(p[1] * 1000).toFixed(1)}`).join('L') + 'Z'
