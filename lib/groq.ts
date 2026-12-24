import type { Word } from './parts.ts'
import { prompt } from './parts.ts'

const API = 'https://api.groq.com/openai/v1'
export class Busy extends Error {}

async function call(path: string, body: BodyInit, headers: Record<string, string> = {}) {
  const key = process.env.GROQ_API_KEY
  if (!key) throw new Busy('no key')
  const send = () => fetch(API + path, { method: 'POST', body, headers: { authorization: `Bearer ${key}`, ...headers }, signal: AbortSignal.timeout(20_000) })
  // a dropped connection is common on a weak network, so try again; a real answer, even a refusal, is final
  const res = await send().catch(send).catch(send).catch(() => { throw new Busy('no connection') })
  if (!res.ok) throw new Busy(`groq ${res.status}`) // never pass the provider's message on: it can contain account details
  return res.json()
}

export async function hear(audio: Blob, name: string): Promise<Word[]> {
  const form = new FormData()
  form.set('file', audio, name)
  form.set('model', 'whisper-large-v3-turbo')
  form.set('response_format', 'verbose_json')
  form.append('timestamp_granularities[]', 'word')
  form.set('temperature', '0')
  const { words } = (await call('/audio/transcriptions', form)) as { words?: Word[] }
  return (words ?? []).map(({ word, start, end }) => ({ word, start, end }))
}

export async function look(picture: string, words: Word[]): Promise<unknown> {
  const reply = (await call('/chat/completions', JSON.stringify({
    model: 'qwen/qwen3.8-27b', reasoning_effort: 'none', temperature: 0, max_completion_tokens: 900,
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: picture } }, { type: 'text', text: prompt(words) }] }],
  }), { 'content-type': 'application/json' })) as { choices: { message: { content: string } }[] }
  return JSON.parse(reply.choices[0].message.content)
}

/** Backup for when the picture model is out of free requests: split the talk only, and let the child point. */
export async function split(words: Word[]): Promise<unknown> {
  const reply = (await call('/chat/completions', JSON.stringify({
    model: 'openai/gpt-oss-20b', reasoning_effort: 'low', temperature: 0, max_completion_tokens: 1500,
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: prompt(words) + '\nYou cannot see the picture this time, so every "box" is null.' }],
  }), { 'content-type': 'application/json' })) as { choices: { message: { content: string } }[] }
  return JSON.parse(reply.choices[0].message.content)
}
