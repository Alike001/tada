import sample from '../src/sample.json'
import * as sound from '../src/sound.ts'
import type { Scene } from '../src/touch.ts'
export const scene = { ...sample, src: '/sample/drawing.jpg', voice: async () => sound.decode(await (await fetch('/sample/voice.mp3')).blob()) } as unknown as Scene
const cut = (d: string, pos: string, size: string) => `<div class="cut" style="background:url(/sample/drawing.jpg) ${pos}/${size}">${d}</div>`
export const how = `<section class="how"><h2>The child tells the story. AI only finds the place.</h2>
<div>${cut('', '50% 40%', '110%')}<h3>Tell</h3><p>Take a photo of the drawing and talk about it, the way you would to Mum.</p></div>
<div><div class="cut" style="background:url(/sample/check.jpg) 0/100% 100%"><i></i></div><h3>Check</h3><p>Tada finds each part. The child says yes, or points to the right place.</p></div>
<div>${cut('', '92% 8%', '330%')}<h3>Touch</h3><p>Mum slides a finger. A soft tone leads the way to each part, in her child’s own voice.</p></div></section>
<p class="note">Design sample. The drawing is real, shared by <a href="https://commons.wikimedia.org/wiki/File:Barnebilde_tegning_med_sol_og_blomster.jpg">Øyvind Holmstad</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>), straightened and brightened. Tobi, his words and his voice are made up.</p>`
