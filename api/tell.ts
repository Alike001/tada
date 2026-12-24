// Child's voice + picture in, parts out. Nothing is stored or logged.
import { Busy, hear, look, split } from '../lib/groq.ts'
import { readParts, type Word } from '../lib/parts.ts'

const LIMIT = 4_000_000
const PER_HOUR = 12, seen = new Map<string, number[]>() // kept in memory only, forgotten within the hour
/** One visitor cannot use up the free AI for everyone. Over the limit, the child points by hand instead. */
function tooMany(req: Request, now = Date.now()) {
  const who = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  for (const [k, v] of seen) { const left = v.filter(t => now - t < 3_600_000); if (left.length) seen.set(k, left); else seen.delete(k) }
  const mine = seen.get(who) ?? []
  if (mine.length >= PER_HOUR) return true
  seen.set(who, [...mine, now]); return false
}
const bad = (status: number, error: string) => Response.json({ error }, { status })

export async function POST(req: Request): Promise<Response> {
  if (Number(req.headers.get('content-length')) > LIMIT) return bad(413, 'too-big')
  let form: FormData
  try { form = await req.formData() } catch { return bad(400, 'bad-request') }
  const voice = form.get('voice'), picture = form.get('picture'), width = Number(form.get('width')), height = Number(form.get('height'))
  if (!(voice instanceof File) || !(picture instanceof File) || picture.type !== 'image/jpeg' || !(width > 0 && height > 0)) return bad(400, 'bad-request')

  if (tooMany(req)) return bad(429, 'busy')

  let words: Word[]
  try { words = await hear(voice, voice.type.includes('mp4') ? 'talk.mp4' : voice.type.includes('wav') ? 'talk.wav' : 'talk.webm') } catch (e) { return bad(503, e instanceof Busy ? 'busy' : 'failed') }
  if (words.length < 2) return bad(422, 'no-words')

  // 1. see and split  2. split only, the child points  3. the browser splits on pauses
  try {
    const url = `data:image/jpeg;base64,${Buffer.from(await picture.arrayBuffer()).toString('base64')}`
    const parts = readParts(await look(url, words), words, width, height)
    if (parts.length) return Response.json({ parts, found: true })
  } catch { /* fall through to the next way */ }
  try {
    const parts = readParts(await split(words), words, width, height).map(p => ({ ...p, box: null }))
    if (parts.length) return Response.json({ parts, found: false })
  } catch { /* fall through */ }
  return bad(503, 'busy')
}
