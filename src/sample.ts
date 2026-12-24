import json from './sample.json'
import * as sound from './sound.ts'
import type { Scene } from './touch.ts'

const src = '/sample/drawing.jpg'
let voice: Promise<AudioBuffer> | undefined
export const sample = {
  ...json, src,
  voice: () => (voice ??= fetch('/sample/voice.mp3').then(r => r.blob()).then(sound.decode).catch(e => { voice = undefined; throw e })),
} as unknown as Scene
