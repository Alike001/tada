// Add a drawing: photo, talk, check every part, save.
import { $, esc, outline } from './dom.ts'
import { save, type Drawing, type Part, type Point } from './model.ts'
import { pauses, record } from './record.ts'
import { boxed, middle, spot } from './shape.ts'
import { sample } from './sample.ts'
import { wav } from './send.ts'
import * as sound from './sound.ts'

type Found = { name: string; text: string; start: number; end: number; box: number[] | null }

async function shrink(file: File, max = 1280) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }), s = Math.min(1, max / Math.max(img.width, img.height))
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * s), height: Math.round(img.height * s) })
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); img.close()
  return { picture: await new Promise<Blob>((ok, no) => c.toBlob(b => (b ? ok(b) : no()), 'image/jpeg', 0.85)), width: c.width, height: c.height }
}

/** `practice` starts with Tobi's drawing and voice, so anyone can see it work with no drawing and no microphone. */
export function make(el: HTMLElement, done: (id: string) => void, practice = false) {
  let gone = false, stopTalk = () => {}, url = ''
  const step = (n: number, title: string, body: string) => { el.innerHTML = `<ol class="steps">${['Photo', 'Talk', 'Check'].map((s, i) => `<li${i + 1 === n ? ' aria-current="step"' : ''}>${i + 1}. ${s}</li>`).join('')}</ol><h1 tabindex="-1">${title}</h1>${body}`; $('h1', el).focus() }
  const picture = (w: number, h: number) => `<div class="pic" style="aspect-ratio:${w}/${h}"><img alt="The drawing" src="${url}"><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path/></svg></div>`

  function photo(problem = '') {
    step(1, 'Take a photo of the drawing', `<p class="lead">Then the person who drew it talks about it out loud, and Tada finds each thing they say.</p>
      ${problem && `<p class="problem" role="alert">${problem}</p>`}<label class="btn main">Take or choose a photo<input type="file" accept="image/*"></label>
      <p class="small">Lay the drawing flat in good light, and fill the photo with the paper.</p>
      <p class="after">No drawing with you? <a href="#/new/tobi">Try it with Tobi’s drawing</a></p>`)
    $<HTMLInputElement>('input', el).onchange = async e => {
      const file = (e.target as HTMLInputElement).files?.[0]; if (!file) return
      try { const p = await shrink(file); if (gone) return; url = URL.createObjectURL(p.picture); talk(p) } catch { photo('That picture could not be opened. Please try another one.') }
    }
  }

  function talk(p: Awaited<ReturnType<typeof shrink>>, problem = '') {
    step(2, practice ? 'Tobi has told his mum about this drawing' : 'Now talk about your drawing, out loud', `<p class="lead">${practice ? 'Let AI listen to Tobi and find each thing he talks about. Or talk about the drawing yourself.' : 'Press the button, then say three or four things you drew. For example: “This is you, Mummy.” “This is our dog.”'}</p>${picture(p.width, p.height)}
      ${problem && `<p class="problem" role="alert">${problem}</p>`}
      <div class="row">${practice ? '<button class="main tobi">Use Tobi’s voice</button>' : ''}<button class="${practice ? '' : 'main '}go">${practice ? 'Talk myself' : 'Start talking'}</button><span class="meter" aria-hidden="true"><i></i></span></div><p class="status" role="status"></p>
      <p class="small">When you finish, the photo and your voice are sent to Groq, an AI service, to match your words to the drawing. Tada does not keep a copy. Everything is saved on this device only.</p>`)
    const go = $<HTMLButtonElement>('.go', el), status = $('.status', el), bar = $('.meter i', el)
    go.onclick = async () => {
      let r: Awaited<ReturnType<typeof record>>
      go.disabled = true
      try { r = await record((n, s) => { bar.style.width = Math.min(100, n * 160) + '%'; if (s > 80) status.textContent = 'Nearly out of time.' }) } catch { return talk(p, 'Tada needs the microphone to hear you. Please allow it, then try again.') }
      if (gone) return r.stop()
      stopTalk = r.stop; go.disabled = false; go.textContent = 'I’m finished'; go.onclick = r.stop; status.textContent = 'Listening. Say what one thing is, stop for a moment, then say the next.'; $('.tobi', el)?.remove()
      use(await r.blob)
    }
    const tobi = el.querySelector<HTMLButtonElement>('.tobi')
    if (tobi) tobi.onclick = async () => {
      tobi.disabled = true
      try { await sound.wake(); use(await wav(await (await fetch('/sample/voice.mp3')).blob(), sample.parts.at(-1)!.end)) } catch { if (!gone) talk(p, 'Tobi’s voice could not be loaded. Please check your connection and try again.') }
    }
    async function use(voice: Blob) {
      if (gone) return
      go.disabled = true; bar.style.width = '0'; status.textContent = practice ? 'Listening to the talk and looking at the drawing. This takes about ten seconds.' : 'Finding everything you talked about. This takes about ten seconds.'
      try {
        await sound.wake(); const heard = await sound.decode(voice), parts = await find(p, voice, heard); if (gone) return
        if (!parts.length) return talk(p, 'Tada could not hear any words. Try again, a little closer to the phone.')
        check(p, voice, heard, parts)
      } catch { if (!gone) talk(p, 'Something went wrong with that recording. Please try again.') }
    }
  }

  async function find(p: { picture: Blob; width: number; height: number }, voice: Blob, heard: AudioBuffer): Promise<Found[]> {
    const form = new FormData()
    form.set('picture', p.picture, 'drawing.jpg'); form.set('voice', voice, 'talk'); form.set('width', String(p.width)); form.set('height', String(p.height))
    try {
      const r = await fetch('/api/tell', { method: 'POST', body: form, signal: AbortSignal.timeout(50_000) })
      if (r.ok) return (await r.json()).parts
      if (r.status === 422) return []
    } catch { /* no connection: carry on without AI */ }
    return pauses(heard.getChannelData(0), heard.sampleRate).map((s, i) => ({ ...s, name: `Part ${i + 1}`, text: '', box: null }))
  }

  /** Nothing is kept until the child agrees, because the AI is sometimes wrong. */
  function check(p: { picture: Blob; width: number; height: number }, voice: Blob, heard: AudioBuffer, parts: Found[]) {
    const kept: Part[] = [], ratio = p.width / p.height
    const next = (i: number) => {
      if (i >= parts.length) return kept.length ? name() : talk(p, 'No parts were kept. Let’s try telling it again.')
      const part = parts[i]
      step(3, part.box ? 'Did I find the right place?' : 'Where is this on your drawing?', `<p class="count">Part ${i + 1} of ${parts.length}</p>${picture(p.width, p.height)}
        <p class="said">${part.text ? `“${esc(part.text)}”` : ''}</p><p class="ask" role="status"></p><div class="row answers"></div>`)
      const pic = $('.pic', el), line = el.querySelector('path')!, ask = $('.ask', el), row = $('.answers', el)
      let pts: Point[] | null = part.box && boxed(part.box)
      const play = () => sound.say(heard, part.start, Math.min(part.end, heard.duration), pts ? middle(pts)[0] : 0.5)
      const draw = () => { line.setAttribute('d', pts ? outline(pts) : ''); line.classList.toggle('on', !!pts) }
      const keep = () => { sound.hush(); kept.push({ name: part.name, text: part.text, start: part.start, end: Math.min(part.end, heard.duration), pts: pts! }); next(i + 1) }
      const button = (label: string, f: () => void, main = false) => { const b = document.createElement('button'); b.textContent = label; if (main) b.className = 'main'; b.onclick = f; row.append(b); return b }
      const point = () => {
        pts = null; draw(); ask.textContent = 'Touch the place on the drawing.'; pic.classList.add('pointing'); row.innerHTML = ''
        const ok = button('That’s the place', keep, true); ok.disabled = true
        button('Hear it again', play); button('Leave it out', () => { sound.hush(); next(i + 1) })
        pic.onpointerdown = e => { const r = pic.getBoundingClientRect(); pts = spot((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, ratio); draw(); ok.disabled = false }
      }
      draw()
      if (pts) { ask.textContent = 'Is this it?'; button('Yes', keep, true); button('No, I’ll show you', point); button('Hear it again', play); button('Leave it out', () => { sound.hush(); next(i + 1) }) } else point()
      play()
    }
    const name = () => {
      step(3, 'Give your drawing a name', `<form><label>Name of the drawing<input name="title" maxlength="60" required autocomplete="off"></label>
        <label>Who drew it?<input name="by" maxlength="30" autocomplete="off"></label><button class="main">Save my drawing</button><p class="problem" role="alert"></p></form>`)
      $('form', el).onsubmit = async e => {
        e.preventDefault(); const f = new FormData(e.target as HTMLFormElement)
        const d: Drawing = { id: crypto.randomUUID(), title: String(f.get('title')).trim() || 'My drawing', by: String(f.get('by')).trim(), ...p, voice, parts: kept, made: Date.now() }
        try { await save(d); done(d.id) } catch { $('.problem', el).textContent = 'This device could not save the drawing. It may be full, or in private browsing.' }
      }
    }
    next(0)
  }
  if (practice) {
    step(2, 'Getting Tobi’s drawing', '')
    fetch(sample.src).then(r => r.blob()).then(picture => { if (gone) return; url = URL.createObjectURL(picture); talk({ picture, width: sample.width, height: sample.height }) }).catch(() => { if (!gone) { practice = false; photo('Tobi’s drawing could not be loaded. You can use your own.') } })
  } else photo()
  return () => { gone = true; stopTalk(); sound.hush(); if (url) URL.revokeObjectURL(url) }
}
