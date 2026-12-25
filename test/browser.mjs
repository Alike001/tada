// The whole product in real Chrome, phone-sized: node test/browser.mjs MIC.wav [live] (needs `npm run dev`, or SITE=https://...)
import { spawn } from 'node:child_process'; import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'
const [mic, live] = process.argv.slice(2), dir = mkdtempSync(tmpdir() + '/tada-'), base = process.env.SITE ?? 'http://localhost:5173/'
const c = spawn('google-chrome', ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + mic + '%noloop', '--user-data-dir=' + dir, 'about:blank'])
const port = await new Promise(r => c.stderr.on('data', d => { const m = /:(\d+)\/devtools/.exec(d); if (m) r(m[1]) }))
const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type == 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
let id = 0; const w = {}, errs = []; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) w[m.id](m.result ?? m.error); if (m.method == 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description) }
const S = (method, params = {}) => new Promise(r => { w[++id] = r; ws.send(JSON.stringify({ id, method, params })) }), J = async x => (await S('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true })).result?.value, z = ms => new Promise(r => setTimeout(r, ms))
const until = async (x, s = 15) => { for (let i = 0; i < s * 5; i++) { if (await J(x)) return true; await z(200) } return false }
const shot = async n => writeFileSync(`${process.env.SHOTS ?? dir}/${live ? 'live' : 'off'}-${n}.png`, Buffer.from((await S('Page.captureScreenshot')).data, 'base64'))
const q = s => `document.querySelector('${s}')`, click = t => J(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('${t}')&&!b.disabled&&b.offsetParent);b?.click();return !!b})()`)
let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) bad++ }
await S('Runtime.enable'); await S('Page.enable'); await S('DOM.enable'); await S('Network.enable'); await S('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await S('Emulation.setTouchEmulationEnabled', { enabled: true })
if (!live) await S('Network.setBlockedURLs', { urls: ['*/api/tell'] })
// The first two tries to load the voice fail, as on a weak connection
await S('Page.addScriptToEvaluateOnNewDocument', { source: "{let n=0;const f=fetch;window.fetch=(u,o)=>String(u).endsWith('voice.mp3')&&n++<2?Promise.reject(new TypeError('dropped')):f(u,o)}" })
await S('Page.navigate', { url: base }); ok('home opens with the sample drawing', await until("document.querySelectorAll('#try .parts button').length==6"))
await J(q('#try .start') + '.click()'); await until(q('#try .said') + ".textContent.startsWith('Now slide')")
for (const [n, [x, y]] of [[.1, .85], [.43, .57], [.61, .5]].entries()) { const p = await J(`(()=>{const b=${q('#try .pic')}.getBoundingClientRect();return{x:b.x+b.width*${x},y:b.y+b.height*${y}}})()`); await S('Input.dispatchTouchEvent', { type: n ? 'touchMove' : 'touchStart', touchPoints: [p] }); await z(300) }
ok('a sliding finger finds the door and Mummy in the dark', await until("document.querySelectorAll('#try image.found').length>=2&&" + q('#try .said') + ".textContent.includes('Mummy')"), await J("(()=>{const r=document.querySelector('#try .pic').getBoundingClientRect();return [document.querySelector('#try .said').textContent,document.querySelectorAll('#try image.found').length+' found',Math.round(r.top)+' to '+Math.round(r.bottom)+' of '+innerHeight].join(', ')})()"))
{ const p = await J(`(()=>{const b=${q('#try .pic')}.getBoundingClientRect();return{x:b.x+b.width*.1,y:b.y+b.height*.1}})()`); await S('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] }); await z(5000); await S('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x + 4, y: p.y }] }) }
ok('a spot nobody talked about says so', await until(q('#try .said') + ".textContent.startsWith('Nobody')"))
ok('the other picture shows where the finger is', await J('!' + q('.finger') + '.hidden')); await S('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
const { nodes } = await S('Accessibility.getFullAXTree'), names = nodes.filter(n => n.role?.value == 'button' && !n.ignored).map(n => n.name?.value)
ok('a screen reader finds every part on the picture and in the list', ['The front door', 'Upstairs', 'Mummy', 'Me', 'The tall flower', 'The sun'].every(n => names.filter(m => m == n).length == 2))
ok('no sideways scroll', await J('document.documentElement.scrollWidth<=innerWidth')); await shot('home')
await S('Page.navigate', { url: base + '#/new' }); await until(q('input[type=file]'))
const { root } = await S('DOM.getDocument'), { nodeId } = await S('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file]' })
await S('DOM.setFileInputFiles', { nodeId, files: [new URL('../public/sample/drawing.jpg', import.meta.url).pathname] })
ok('photo opens', await until(q('.go')))
await click('Start talking'); ok('recording starts', await until(q('.status') + ".textContent.startsWith('Listening.')")); await z(23500); await shot('talk'); const t0 = Date.now(); await click('finished')
ok('parts come back', await until("!!document.querySelector('#app>.count')", 60), `${((Date.now() - t0) / 1000).toFixed(1)}s`)
await z(300); await shot('check')
const total = Number((await J(q('.count') + '.textContent'))?.split(' of ')[1]); ok(live ? 'the six things said come back as six parts' : 'the pauses give parts to point at', live ? total == 6 : total >= 6, String(total))
const seen = []
for (let i = 0; i < total; i++) {
  const found = await J("!!" + q('.pic path.on')); seen.push([await J(q('.said') + '.textContent'), found])
  if (!found || i == 1) { if (found) await click('No, I'); ok('pointing needs a touch first', await J("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('the place')).disabled"))
    const [x, y] = await J(`(()=>{const b=${q('.pic')}.getBoundingClientRect();return[b.x+b.width*(.1+.13*${i%7}),b.y+b.height*.5]})()`)
    await S('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await S('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await z(100); if (i == 1) await shot('point'); await click('the place') } else await click('Yes')
  await z(150)
}
console.log(seen); ok(live ? 'the AI found places' : 'works with no AI at all', live ? seen.filter(s => s[1]).length >= 4 : seen.every(s => !s[1]))
await until(q('form')); await J(q('[name=title]') + ".value='<b>Our</b> house';" + q('[name=by]') + ".value='Tobi'"); await click('Save my drawing')
ok('saved and opened', await until("location.hash.startsWith('#/see/')&&!!" + q('#it .start'))); ok('names are shown as plain text', await J(q('h1') + ".textContent=='<b>Our</b> house'"))
await J(q('#it .parts button') + '.click()'); ok('the voice plays', await until(q('#it path.on') + '!=null'))
await shot('see')
await S('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir }); await J(q('.send') + '.click()'); ok('packs one file for family', await until(q('.status') + ".textContent.startsWith('Saved')"))
let sent; for (let i = 0; i < 25 && !sent; i++) { sent = readdirSync(dir).find(f => f.endsWith('.html')); await z(200) }
const back = await J('location.href'); await S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }); await S('Page.navigate', { url: 'file://' + dir + '/' + encodeURIComponent(sent) })
ok('the file opens with no internet', await until("!!" + q('#it .start')) && await J(q('h1') + ".textContent=='<b>Our</b> house'"), `${sent} ${(statSync(dir + '/' + sent).size / 1e6).toFixed(1)} MB`)
await J(q('#it .parts button') + '.click()'); ok('and the child speaks from it', await until(q('#it path.on') + '!=null')); await shot('sent')
await S('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await S('Page.navigate', { url: back }); await until(q('#it .start')); await S('Page.reload'); ok('still there after closing the app', await until(q('#it .start')))
await S('Page.navigate', { url: base + '#/mine' }); ok('it is in the gallery', await until("document.querySelectorAll('.gallery li').length==1")); await shot('mine')
await click('Delete'); await until("!!document.querySelector('dialog[open]')"); await shot('ask'); await click('Keep it'); await z(300); ok('saying no keeps the drawing', await J("document.querySelectorAll('.gallery li').length==1"))
await click('Delete'); await until("!!document.querySelector('dialog[open]')"); await click('Delete it'); ok('a drawing can be deleted from the list', await until("!document.querySelector('.gallery')&&document.body.textContent.includes('None yet')"))
await S('Page.navigate', { url: base + '#/new/tobi' }); ok('Tobi’s drawing opens with no photo needed', await until("!!" + q('.tobi'))); ok('the button is on screen without scrolling', await J(q('.tobi') + '.getBoundingClientRect().bottom<=innerHeight')); await shot('tobi')
if (!live) { await click('Use Tobi'); ok('it works with no microphone', await until(q('#app>.count') + "?.textContent.startsWith('Part 1 of')")) }
ok('no errors on the page', !errs.length, errs.join()); console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); c.kill(); await new Promise(r => c.exitCode ?? c.signalCode ?? c.on('exit', r)); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); process.exit(bad ? 1 : 0)
