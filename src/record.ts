// Records the child, and can find the pauses in the talk without any AI.
export type Talk = { blob: Blob; stop: () => void }
const MAX = 90_000

export async function record(onLevel: (n: number, seconds: number) => void) {
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  const type = ['audio/webm;codecs=opus', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported(t))
  const rec = new MediaRecorder(mic, { ...(type && { mimeType: type }), audioBitsPerSecond: 48_000 }), bits: Blob[] = [], t0 = Date.now()
  const ac = new AudioContext(), ear = ac.createAnalyser(), data = new Uint8Array(512)
  ear.fftSize = 512; ac.createMediaStreamSource(mic).connect(ear)
  const beat = setInterval(() => { ear.getByteTimeDomainData(data); onLevel(Math.max(...data.map(v => Math.abs(v - 128))) / 128, (Date.now() - t0) / 1000) }, 100)
  const stop = () => { if (rec.state !== 'inactive') rec.stop() }
  const limit = setTimeout(stop, MAX)
  const blob = new Promise<Blob>(ok => {
    rec.ondataavailable = e => bits.push(e.data)
    rec.onstop = () => { clearInterval(beat); clearTimeout(limit); mic.getTracks().forEach(t => t.stop()); ac.close(); ok(new Blob(bits, { type: (rec.mimeType || 'audio/webm').split(';')[0] })) }
  })
  rec.start()
  return { stop, blob }
}

/** Splits a talk where the child paused. Used when the AI cannot be reached. */
export function pauses(samples: Float32Array, rate: number, gap = 0.6): { start: number; end: number }[] {
  const n = Math.round(rate * 0.03), loud: number[] = []
  for (let i = 0; i + n <= samples.length; i += n) { let s = 0; for (let k = i; k < i + n; k++) s += samples[k] ** 2; loud.push(Math.sqrt(s / n)) }
  const top = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.95)] ?? 0, floor = Math.max(0.004, top * 0.12)
  const out: { start: number; end: number }[] = []
  loud.forEach((l, i) => {
    if (l < floor) return
    const a = i * 0.03, last = out.at(-1)
    if (last && a - last.end < gap) last.end = a + 0.03; else out.push({ start: a, end: a + 0.03 })
  })
  return out.filter(p => p.end - p.start > 0.25).map(p => ({ start: Math.max(0, p.start - 0.1), end: p.end + 0.2 }))
}
