// Turns the AI's answer into parts we can trust. Pure functions, no network.
export type Word = { word: string; start: number; end: number }
export type Box = [x: number, y: number, w: number, h: number] // fractions of the picture, 0 to 1
export type Part = { name: string; text: string; from: number; to: number; start: number; end: number; box: Box | null }

const bare = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '')

/** The model's boxes are scaled by the picture's longer side, not per side. */
export function toBox(raw: unknown, width: number, height: number): Box | null {
  if (!Array.isArray(raw) || raw.length !== 4 || !raw.every(n => typeof n === 'number' && Number.isFinite(n))) return null
  const long = Math.max(width, height) / 1000
  const clamp = (n: number) => Math.min(1, Math.max(0, n))
  const [x1, y1, x2, y2] = [clamp((raw[0] * long) / width), clamp((raw[1] * long) / height), clamp((raw[2] * long) / width), clamp((raw[3] * long) / height)]
  const w = x2 - x1, h = y2 - y1
  return w < 0.01 || h < 0.01 ? null : [x1, y1, w, h]
}

/** A label may only use words the child said. Anything else is replaced by the child's own first words. */
export function childsName(name: unknown, said: string[]): string {
  const heard = new Set(said.map(bare))
  if (Array.isArray(name)) name = name.join(' ')
  const words = typeof name === 'string' ? name.trim().split(/\s+/).filter(Boolean) : []
  const own = words.length > 0 && words.length <= 5 && words.every(w => heard.has(bare(w)))
  const label = (own ? words : said.slice(0, 5)).join(' ').replace(/[.,!?;:]+$/, '')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/** Checks the AI's answer against the real words, so it can never add, move or invent speech. */
export function readParts(answer: unknown, words: Word[], width: number, height: number): Part[] {
  const list = Array.isArray(answer) ? answer : (answer as { parts?: unknown })?.parts // the model sends either form
  if (!Array.isArray(list)) return []
  const out: Part[] = []
  let next = 0
  const sorted = list.filter(p => Number.isInteger(p?.from) && Number.isInteger(p?.to)).sort((a, b) => a.from - b.from)
  for (const p of sorted) {
    const from = Math.max(next, p.from), to = Math.min(words.length - 1, p.to)
    if (to < from) continue
    const said = words.slice(from, to + 1)
    out.push({
      name: childsName(p.name, said.map(w => w.word)),
      text: said.map(w => w.word.trim()).join(' '),
      from, to,
      // a little air around the words, but never past the middle of the pause next to them
      start: Math.max(from ? (words[from - 1].end + said[0].start) / 2 : 0, said[0].start - 0.15),
      end: Math.min(to + 1 < words.length ? (words[to].end + words[to + 1].start) / 2 : Infinity, words[to].end + 0.3),
      box: toBox(p.box, width, height),
    })
    next = to + 1
  }
  return out
}

export const prompt = (words: Word[]) => `A child is telling their blind parent about the drawing in the picture. These are the child's words, numbered from 0:
${words.map((w, i) => `${i}:${w.word.trim()}`).join(' ')}

Split the talk into parts. A part is a run of words about one thing in the drawing. Keep everything the child says about that thing together, in whole sentences. Leave out words that are not about the drawing.
For each part give:
- "from" and "to": the first and last word numbers
- "name": 1 to 4 of the child's own words that name the thing, copied exactly
- "box": [x1, y1, x2, y2] tightly around that thing in the drawing, or null if you cannot see it in the drawing. Children draw loosely, so trust their name for a shape, but never choose a box for something that is not drawn.
Do not describe the drawing yourself.
Answer in JSON: {"parts":[{"from":0,"to":5,"name":"...","box":[0,0,0,0]}]}`
