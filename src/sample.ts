import json from './sample.json'
import { wait } from './dom.ts'
import * as sound from './sound.ts'
import type { Scene } from './touch.ts'

export const picture = () => get(src)
const src = '/sample/drawing.jpg'
/** Weak connections drop, so try a few times before giving up. */
async function get(url: string, tries = 4): Promise<Blob> {
  for (let i = 1; ; i++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw Error(`${url} ${r.status}`); return await r.blob() } catch (e) { if (i >= tries) throw e; await wait(i * 400) }
  }
}
let file: Promise<Blob> | undefined, voice: Promise<AudioBuffer> | undefined
/** Called as soon as the page opens, so sound is ready before anyone presses Start. */
export const tobi = () => (file ??= get('/sample/voice.mp3').catch(e => { file = undefined; throw e }))
export const sample = {
  ...json, src,
  voice: () => (voice ??= tobi().then(sound.decode).catch(e => { voice = undefined; throw e })),
} as unknown as Scene
