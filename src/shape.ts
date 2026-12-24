import type { Point } from './model.ts'

export const middle = (v: Point[]): Point => [v.reduce((s, p) => s + p[0], 0) / v.length, v.reduce((s, p) => s + p[1], 0) / v.length]
export const boxed = ([x, y, w, h]: number[]): Point[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
/** A round spot where the child pointed. `ratio` is picture width / height. */
export const spot = (x: number, y: number, ratio: number, r = 0.09): Point[] =>
  Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * Math.PI; return [clamp(x + r * Math.cos(a)), clamp(y + r * ratio * Math.sin(a))] })
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const area = (v: Point[]) => Math.abs(v.reduce((s, a, i) => { const b = v[(i + 1) % v.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) / 2

function inside(x: number, y: number, v: Point[]) {
  let r = false
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) { const [a, b] = v[i], [c, d] = v[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r }
  return r
}
function distance(x: number, y: number, v: Point[], W: number, H: number) {
  return Math.min(...v.map((a, i) => {
    const b = v[(i + 1) % v.length], dx = (b[0] - a[0]) * W, dy = (b[1] - a[1]) * H, px = (x - a[0]) * W, py = (y - a[1]) * H
    const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(px - t * dx, py - t * dy)
  }))
}
/** Which part is under the finger? The smallest one wins, so a door inside a house can be found. A fingertip is wide, so a near miss counts. */
export function under<T extends { pts: Point[] }>(x: number, y: number, parts: T[], W: number, H: number, finger = 18): T | null {
  const hit = parts.filter(p => inside(x, y, p.pts)).sort((a, b) => area(a.pts) - area(b.pts))[0]
  if (hit) return hit
  const [d, p] = parts.map(p => [distance(x, y, p.pts, W, H), p] as const).sort((a, b) => a[0] - b[0])[0] ?? [Infinity, null]
  return d <= finger ? p : null
}
