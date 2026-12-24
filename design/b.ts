import './base.css'; import './b.css'
import { mount } from '../src/touch.ts'; import { how, scene } from './shared.ts'
document.querySelector('#page')!.innerHTML = `<div class="top"><span class="logo">Tada</span><a class="btn" href="#">Add your drawing</a></div>
<section class="split"><div class="light"><p class="tag">What Tobi drew</p><img alt="A child’s drawing of a house, a mother, a child, a tall flower and the sun" src="/sample/drawing.jpg"><h1>He drew this for his mum.</h1></div>
<div class="black"><p class="tag">What his mum sees</p><div id="it"></div><p class="h">She is blind. Slide a finger here to find it the way she does.</p></div></section>${how}`
mount(document.querySelector('#it')!, scene, true)
