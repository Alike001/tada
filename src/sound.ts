// The child's voice, and the soft tone that leads the finger to it.
let ac: AudioContext | undefined, tone: OscillatorNode, level: GainNode, side: StereoPannerNode
let now: AudioBufferSourceNode | undefined

/** Must be called from a finished tap: phones allow no sound before that. */
export async function wake() {
  if (!ac) {
    ac = new AudioContext()
    tone = ac.createOscillator(); level = ac.createGain(); side = ac.createStereoPanner()
    level.gain.value = 0
    tone.connect(level).connect(side).connect(ac.destination); tone.start()
  }
  if (ac.state !== 'running') await ac.resume()
}
export const awake = () => ac?.state === 'running'
export const talking = () => !!now
export const decode = async (b: Blob) => (ac ??= new AudioContext(), ac).decodeAudioData(await b.arrayBuffer())
export const context = () => ac!

export function hush() { if (now) { now.onended = null; try { now.stop() } catch { /* already over */ } now = undefined } }
export function quiet() { if (ac) level?.gain.setTargetAtTime(0, ac.currentTime, 0.03) }

export function say(voice: AudioBuffer, start: number, end: number, x = 0.5): Promise<void> {
  hush(); quiet()
  return new Promise(done => {
    const src = ac!.createBufferSource(), pan = ac!.createStereoPanner()
    src.buffer = voice; pan.pan.value = (x - 0.5) * 1.5
    src.connect(pan).connect(ac!.destination)
    src.onended = () => { now = undefined; done() }
    now = src; src.start(0, start, Math.max(0.05, end - start))
  })
}
/** Higher is closer; left and right say which way to go. */
export function guide(dx: number, distance: number) {
  if (!awake() || now) return quiet()
  const near = Math.max(0, 1 - distance / 0.6), t = ac!.currentTime
  tone.frequency.setTargetAtTime(170 + near * near * 520, t, 0.04)
  side.pan.setTargetAtTime(Math.max(-1, Math.min(1, dx / 0.26)), t, 0.05)
  level.gain.setTargetAtTime(0.07, t, 0.05)
}
