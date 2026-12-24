// The one real AI description quoted on the landing page: node --env-file=.env eval/describe.ts
import { readFileSync, writeFileSync } from 'node:fs'
const model = 'qwen/qwen3.8-27b', ask = 'Describe this picture for a blind person in two or three sentences.'
const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({
  model, reasoning_effort: 'none', temperature: 0, max_completion_tokens: 250,
  messages: [{ role: 'user', content: [{ type: 'text', text: ask }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + readFileSync('public/sample/drawing.jpg', 'base64') } }] }] }) })
if (!r.ok) { console.log('failed', r.status); process.exit(1) }
const said = (await r.json()).choices[0].message.content
writeFileSync('eval/describe.json', JSON.stringify({ model, date: new Date().toISOString().slice(0, 10), ask, said }, null, 1)); console.log(said)
