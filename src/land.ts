// The landing page. Its first screen is the product itself, working.
import { $, esc, outline } from './dom.ts'
import { sample, tobi } from './sample.ts'
import { middle } from './shape.ts'
import * as sound from './sound.ts'
import { mount } from './touch.ts'

const { parts, src, width, height } = sample
const path = (i: number, cls = '') => `<path class="${cls}" transform="scale(1 ${height / 1000})" d="${outline(parts[i].pts)}"/>`
/** A close-up of the drawing: x, y, width in picture pixels, always 4 by 3. */
const crop = (x: number, y: number, w: number, over = '', image = '') => `<svg class="crop" viewBox="${x} ${y} ${w} ${w * 0.75}" aria-hidden="true"><image href="${src}" width="${width}" height="${height}" ${image}/>${over}</svg>`

export function land(app: HTMLElement) {
  app.innerHTML = `
<section class="first">
  <div class="say"><h1 tabindex="-1">Children’s drawings that talk.</h1>
  <p class="lead">Your child tells you about their drawing. You slide a finger over it and hear each part in their own voice, even if you can’t see it.</p>
  <ol class="quick"><li><b>Photo.</b> Snap the drawing.</li><li><b>Talk.</b> The child says what’s in it.</li><li><b>Touch.</b> You slide a finger and listen.</li></ol></div>
  <div class="split">
    <div class="light"><p class="tag">What Tobi drew</p>
      <div class="twin"><img alt="A child’s drawing: a tall purple and green house, a mother in a red dress, a small child beside her, a very tall flower and a big sun." src="${src}" width="${width}" height="${height}">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${parts.map(p => `<path d="${outline(p.pts)}"/>`).join('')}</svg><i class="finger" hidden></i></div>
      <p class="under">He made it for his mum.</p></div>
    <div class="black"><p class="tag">What his mum sees</p><div id="try"></div></div>
  </div>
  <p class="small honest">This is a sample. The drawing is a real child’s, shared under an open licence. Tobi, his words and his computer-made voice are invented.</p>
</section>

<section class="story" id="story"><h2>“Look what I made you!”</h2>
  <p class="lead">Every parent hears it. But if you are blind, a drawing is a flat sheet of paper. You can ask an app what is on it, and it will answer.</p>
  <div class="cols"><figure><figcaption>What AI said about this drawing</figcaption><blockquote class="ai">This is a colorful child's drawing made with crayons or colored pencils, depicting a cheerful outdoor scene. It features a large house with a rainbow-colored roof and purple windows, standing next to <mark>two smiling stick figures—one in red and one in pink</mark>—on a green grassy field. A bright yellow sun shines in the blue sky above, surrounded by several simple flowers with green stems and variously colored petals.</blockquote></figure>
  <figure><figcaption>What Tobi says</figcaption><blockquote class="kid">This is you, Mummy! You’ve got your red dress on. And this little one is me. I’m right next to you.</blockquote></figure></div>
  <p class="turn">AI can tell her there are two people. Only her child can tell her <b>it’s them</b>.</p>
  <p class="small">The AI answer is real and word for word; the highlight is ours. It is from Qwen 3.8 27B, asked once on 24 December 2026 to describe the picture for a blind person. Tobi’s words are invented for this sample.</p>
</section>

<section class="words" id="words"><h2>Every word is the child’s own.</h2>
  <p class="lead">Tada never makes up a description. It joins what your child said to the place they meant. Press any of Tobi’s words to hear him.</p>
  <div class="around"><img alt="" src="${src}" width="${width}" height="${height}" loading="lazy">
  <ul>${parts.map((p, i) => `<li class="q${i}"><button data-i="${i}">${esc(p.text)}</button></li>`).join('')}</ul><svg class="wires" aria-hidden="true"></svg></div>
  <p class="problem" role="alert"></p>
</section>

<section class="how" id="how"><h2>Three steps, and a child can do two of them.</h2>
  <div class="step3">${crop(255, 10, 330)}<h3>Tell</h3><p>Take a photo of the drawing. Your child presses one button and talks about it, the way they would to you.</p></div>
  <div class="step3">${crop(500, 215, 330, path(2, 'dots'))}<h3>Check</h3><p>AI finds the place for each thing they said. Your child says “Yes”, or touches the right spot. Nothing is saved without that.</p></div>
  <div class="step3 dim">${crop(500, 215, 330, `<clipPath id="only">${path(2)}</clipPath><image href="${src}" width="${width}" height="${height}" clip-path="url(#only)"/>`, 'opacity="0"')}<h3>Touch</h3><p>Slide a finger. A soft tone rises as you get closer to something, and then you hear your child.</p></div>
  <p class="go"><a class="btn main" href="#/new">Add a drawing</a> <a class="btn" href="#/new/tobi">Try it with Tobi’s drawing</a> <span>No account. Nothing to install.</span></p>
</section>

<section class="why" id="why"><h2>The research points the same way.</h2>
  <div class="cols"><div><p class="big">21%</p><p>of blind and low-vision people who use AI picture descriptions said a mistake had harmed them. For sighted people it was 9%.</p>
    <p class="small"><a href="https://afb.org/sites/default/files/2026-09/New%20Doors%20New%20Locks%20-%20AI%20Blindness%20Report%20-%20Accessible.pdf">American Foundation for the Blind, August 2026</a>. The survey is about picture descriptions of every kind, not only drawings.</p></div>
  <div><blockquote>“I hate that AI dude!”</blockquote><p>The son of a parent in the study, who is blind or has low vision, after AI got a picture wrong. In that study, parents preferred the child’s own story, and children wanted to correct the AI before their parent heard it.</p>
    <p class="small"><a href="https://arxiv.org/abs/2407.18874">Chheda-Kothary, Wobbrock and Froehlich, 2024</a>. The study spoke with 14 blind and low-vision people, and five families.</p></div></div>
  <p class="lead">In another study, blind people treasured the descriptions that people around them had given them. But in a long recording, it was hard to find the moment they wanted. In Tada, you find it by touching it. <a href="https://doi.org/10.1145/3613904.3641940">Yoo and others, CHI 2024</a></p>
  <p class="lead">So in Tada the child is the storyteller. AI does the slow, fiddly job in the middle: hearing where one thing ends and the next begins, and finding each one on the paper.</p>
</section>

<section class="proof" id="proof"><h2>We tested the AI, and we show where it fails.</h2>
  <p class="lead">Ten real children’s drawings, with 64 sentences we wrote about them. We set the pass marks before we ran it.</p>
  <table><tbody>
    <tr><th scope="row">Split the talk into the right sentences</th><td>59 of 64</td></tr>
    <tr><th scope="row">Found the right place on the drawing</th><td>48 of 54</td></tr>
    <tr><th scope="row">Refused to point at things that weren’t drawn</th><td>10 of 10</td></tr></tbody></table>
  <p>It picked the wrong place six times in 54. That is why your child checks every part.</p>
</section>

<section class="ask" id="questions"><h2>Good questions</h2>
  <details><summary>Where do our photos and voices go?</summary><p>Finished drawings are saved on your device, not on our server. To match words to places, the photo and recording are sent once to Groq, an AI service. Tada does not keep a copy.</p></details>
  <details><summary>Can Grandma hear it too?</summary><p>Yes. Tada makes one file with the drawing and the voice inside. She opens it in a web browser, even with no internet. Some phones, iPhones especially, may only show a preview until it is opened in a browser. Anyone who has the file can hear the voice, so send it only to people you trust.</p></details>
  <details><summary>What if I touch something the child didn’t talk about?</summary><p>You hear only the soft tone, which leads you to the nearest thing they did talk about. Tada never fills the gap with a guess.</p></details>
  <details><summary>What if the AI is busy, or there is no internet?</summary><p>If the AI can’t be reached, Tada splits the talk at its pauses and your child touches the place for each one. Drawings already saved are on your device, but you still need a connection to open this website.</p></details>
  <details><summary>Does it work with a screen reader or a keyboard?</summary><p>Every part of a drawing is also a button with a name, so you can explore without sliding. We have not yet tested with people who use a screen reader every day.</p></details>
  <details><summary>Is it only for blind parents?</summary><p>No. They are who we built it for first. A grandparent, or a parent who wants to remember what a drawing meant, can use it the same way.</p></details>
  <details><summary>Has a blind parent tried it?</summary><p>Not yet. The need comes from published research, and our tests used invented talks. Some families in that research also liked raised paper they could feel. Trying Tada with real families is the next step.</p></details>
  <details><summary>Has anyone done something like this before?</summary><p>Yes, parts of it. Microsoft’s <a href="https://techcrunch.com/2019/03/12/blind-users-can-now-explore-photos-by-touch-with-microsofts-seeing-ai">Seeing AI</a> lets you touch a photo and hear AI name what is there. <a href="https://github.com/makeabilitylab/ArtInsight">ArtInsight</a>, from the University of Washington, describes children’s art with AI and records the child. Tada shares none of its code, and joins the two ideas: you touch a place, and it is the child who answers.</p></details>
</section>

<section class="end"><h2>There’s a drawing on your fridge right now.</h2><p class="lead">Ask the artist about it.</p><a class="btn" href="#/new">Add a drawing</a></section>
<footer><p>Drawing shared by <a href="https://commons.wikimedia.org/wiki/File:Barnebilde_tegning_med_sol_og_blomster.jpg">Øyvind Holmstad</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, straightened and brightened.</p><p>Made by Hammed Ali Oyeleye for Slay Hacks 2026.</p></footer>`

  tobi().catch(() => {}) // Start asks again if this fails
  // Sighted visitors watch the finger on the left while the right stays dark.
  const twin = $('.twin', app), finger = $('.finger', twin), lines = [...twin.querySelectorAll('path')]
  const off = mount($('#try', app), sample, {
    night: true, hint: 'She is blind. Find it the way she does.',
    part: i => lines.forEach((l, k) => l.classList.toggle('on', k === i)),
    finger: (x, y) => { finger.hidden = x < 0; finger.style.left = `${x * 100}%`; finger.style.top = `${y * 100}%` },
  })
  // Tobi's words, each joined to its part by a pencil line.
  const box = $('.around', app), wires = $('.wires', app) as unknown as SVGElement, quotes = [...box.querySelectorAll('button')]
  const draw = () => {
    const o = box.getBoundingClientRect(), p = $('img', box).getBoundingClientRect()
    wires.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`)
    wires.innerHTML = quotes.map((b, i) => {
      const r = b.getBoundingClientRect(), [mx, my] = middle(parts[i].pts), x = (r.right < p.left + 20 ? r.right + 4 : r.left - 4) - o.left, y = r.top + r.height / 2 - o.top
      const X = p.left - o.left + mx * p.width, Y = p.top - o.top + my * p.height
      return `<path d="M${x} ${y}Q${(x + X) / 2} ${y - 14} ${X} ${Y}"/><circle cx="${X}" cy="${Y}" r="6"/>`
    }).join('')
  }
  const watch = new ResizeObserver(draw); watch.observe(box); document.fonts.ready.then(draw)
  box.onclick = async e => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return
    const i = Number(b.dataset.i), p = parts[i]
    try { await sound.wake(); const v = await sample.voice(); quotes.forEach(q => q.classList.toggle('on', q === b)); await sound.say(v, p.start, p.end, middle(p.pts)[0]); b.classList.remove('on') }
    catch { $('.words .problem', app).textContent = 'The sound could not be loaded. Please check your connection and try again.' }
  }
  return () => { off(); watch.disconnect() }
}
