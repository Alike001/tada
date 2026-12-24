import { Readable } from 'node:stream'
import { build, defineConfig, loadEnv, type Plugin } from 'vite'

// Runs the same api/ file locally that the host runs online.
const api = (): Plugin => ({
  name: 'api',
  configureServer(server) {
    server.middlewares.use('/api/tell', async (req, res) => {
      const { POST } = (await server.ssrLoadModule('/api/tell.ts')) as typeof import('./api/tell.ts')
      if (req.method !== 'POST') { res.statusCode = 405; return res.end() }
      const out = await POST(new Request('http://localhost/api/tell', { method: 'POST', headers: req.headers as Record<string, string>, body: Readable.toWeb(req) as ReadableStream, duplex: 'half' } as RequestInit))
      res.statusCode = out.status
      out.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(Buffer.from(await out.arrayBuffer()))
    })
  },
})
// The player is built on its own, so it can travel inside the file sent to family.
const player = (): Plugin => ({
  name: 'player',
  resolveId: id => (id === 'virtual:player' ? '\0player' : undefined),
  async load(id) {
    if (id !== '\0player') return
    const out = await build({ configFile: false, publicDir: false, logLevel: 'warn', build: { write: false, lib: { entry: 'src/player.ts', formats: ['iife'], name: 'Tada' } } })
    const chunk = [out].flat().flatMap(o => ('output' in o ? o.output : [])).find(o => o.type === 'chunk')
    return `export default ${JSON.stringify(chunk!.code)}`
  },
})
export default defineConfig(({ mode }) => {
  process.env.GROQ_API_KEY ??= loadEnv(mode, '.', 'GROQ').GROQ_API_KEY ?? ''
  return { plugins: [api(), player()] }
})
