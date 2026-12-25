// Packs one drawing, its voice and the player into a single web page to send to family.
import player from 'virtual:player'
import type { Drawing } from './model.ts'
import { decode } from './sound.ts'

const base64 = async (b: Blob) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }

/** Phones record in different formats and can't all play each other's, so the voice is sent as plain WAV. */
export async function wav(voice: Blob, seconds = Infinity, rate = 16_000) {
  const heard = await decode(voice), off = new OfflineAudioContext(1, Math.max(1, Math.ceil(Math.min(seconds, heard.duration) * rate)), rate), src = off.createBufferSource()
  src.buffer = heard; src.connect(off.destination); src.start()
  const pcm = (await off.startRendering()).getChannelData(0), out = new DataView(new ArrayBuffer(44 + pcm.length * 2)), text = (at: number, s: string) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); out.setUint32(4, 36 + pcm.length * 2, true); text(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true)
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); text(36, 'data'); out.setUint32(40, pcm.length * 2, true)
  pcm.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true))
  return new Blob([out], { type: 'audio/wav' })
}
export async function pack(d: Drawing) {
  const { picture, voice, id: _, made: __, ...rest } = d
  // "<" is written as \u003c so a name can never end the data early and become code
  const data = JSON.stringify({ ...rest, src: `data:image/jpeg;base64,${await base64(picture)}`, voice: await base64(await wav(voice)) }).replace(/</g, '\\u003c')
  const title = d.title.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body><p>To hear this drawing, open this file in a web browser such as Chrome.</p><script type="application/json" id="tada">${data}</script><script>${player.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
  return new File([page], `${d.title.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'drawing'}.html`, { type: 'text/html' })
}
/** Can this device pass a file straight to other apps? Phones mostly can, laptops mostly can't. */
export const canSend = () => !!navigator.canShare?.({ files: [new File([''], 'a.html', { type: 'text/html' })] })
/** Opens the phone's own share list, or saves the file where there isn't one. */
export async function send(d: Drawing): Promise<'sent' | 'saved' | 'closed'> {
  const file = await pack(d)
  if (navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file], title: d.title }); return 'sent' } catch (e) { if ((e as Error).name === 'AbortError') return 'closed' }
  const url = URL.createObjectURL(file), a = Object.assign(document.createElement('a'), { href: url, download: file.name })
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return 'saved'
}
