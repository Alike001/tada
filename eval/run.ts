import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { look } from '../lib/groq.ts'
import { readParts, type Word } from '../lib/parts.ts'
const D = process.argv[2] // folder with truth.py and img/
process.env.GROQ_API_KEY ??= /GROQ_API_KEY=["']?([^"'\n]+)/.exec(readFileSync(new URL('../.env', import.meta.url), 'utf8'))![1]
const truth: Record<string, [string, number[][] | null][]> = JSON.parse(execFileSync('python3', ['-c', 'import json,sys;sys.path.insert(0,sys.argv[1]);import truth;print(json.dumps(truth.T))', D]).toString())
const size = JSON.parse(execFileSync('python3', ['-c', 'import json,sys;from PIL import Image;print(json.dumps({k:Image.open(f"{sys.argv[1]}/img/{k}.jpg").size for k in sys.argv[2:]}))', D, ...Object.keys(truth)]).toString())
const iou = (a: number[], b: number[]) => { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w <= 0 || h <= 0) return 0; const i = w * h, s = (r: number[]) => (r[2] - r[0]) * (r[3] - r[1]); return i / (s(a) + s(b) - i) }
// answers already received are kept and never asked for again
const file = new URL(process.argv[3] ?? './out.json', import.meta.url), old: { k: string; raw: unknown }[] = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
const log: unknown[] = []; const n = { said: 0, split: 0, drawn: 0, found: 0, wrong: 0, none: 0, absent: 0, refused: 0 }
for (const [k, lines] of Object.entries(truth)) {
  const t0 = Date.now(), words: Word[] = [], at: number[][] = []
  for (const [s] of lines) { const w = s.split(' '); at.push([words.length, words.length + w.length - 1]); for (const x of w) words.push({ word: x, start: words.length * 0.4, end: words.length * 0.4 + 0.35 }) }
  const kept = old.find(o => o.k === k)
  let raw: unknown = kept?.raw
  if (!kept) try { raw = await look('data:image/jpeg;base64,' + readFileSync(`${D}/img/${k}.jpg`).toString('base64'), words) } catch (e) { console.log(k, 'ERROR', String(e)); process.exitCode = 1; break }
  const parts = readParts(raw, words, size[k][0], size[k][1]); log.push({ k, raw, parts })
  lines.forEach(([s, ok], i) => {
    const p = parts.find(p => p.from <= at[i][0] + 1 && p.to >= at[i][1] - 1), own = !!p && Math.abs(p.from - at[i][0]) <= 1 && Math.abs(p.to - at[i][1]) <= 1
    n.said++; if (own) n.split++
    const b = p?.box && [p.box[0] * 1000, p.box[1] * 1000, (p.box[0] + p.box[2]) * 1000, (p.box[1] + p.box[3]) * 1000]
    let r: string
    if (!ok) { n.absent++; r = b ? 'boxed something absent' : (n.refused++, 'refused') }
    else { n.drawn++; const c = b && [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; r = !b ? (n.none++, 'no box') : ok.some(a => c![0] >= a[0] && c![0] <= a[2] && c![1] >= a[1] && c![1] <= a[3] && iou(a, b) >= 0.3) ? (n.found++, 'right') : (n.wrong++, 'WRONG') }
    if (r !== 'right' || !own) console.log(k, own ? '' : 'NOT SPLIT', r, '|', s, '|', p?.name ?? '-')
  })
  await new Promise(r => setTimeout(r, kept ? 0 : Math.max(0, 22000 - Date.now() + t0)))
}
writeFileSync(file, JSON.stringify(log, null, 1)); console.log(n, 'split', (n.split / n.said * 100).toFixed(1) + '%', 'found', (n.found / n.drawn * 100).toFixed(1) + '%')
