import { loadEnv } from 'vite'

// En local corre las funciones de /api dentro del servidor de Vite (en Vercel las corre la plataforma).
// Lee TURSO_* y PANEL_* de .env / .env.local.
const routes = [
  [/^\/api\/content\/?$/, '/api/content.js', () => ({})],
  [/^\/api\/auth\/?$/, '/api/auth.js', () => ({})],
  [/^\/api\/leads\/?$/, '/api/leads.js', () => ({})],
  [/^\/api\/upload\/?$/, '/api/upload.js', () => ({})],
  [/^\/api\/media\/([^/]+)$/, '/api/media/[file].js', (m) => ({ file: decodeURIComponent(m[1]) })],
]

const readBody = (req) => new Promise((ok, fail) => {
  const chunks = []
  req.on('data', (c) => chunks.push(c)).on('end', () => ok(Buffer.concat(chunks).toString('utf8'))).on('error', fail)
})

export default function viteApi() {
  return {
    name: 'gecko-api',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, server.config.root, ''))
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://local')
        const hit = routes.map(([re, file, params]) => { const m = url.pathname.match(re); return m && { file, params: params(m) } }).find(Boolean)
        if (!hit) return next()
        req.query = { ...Object.fromEntries(url.searchParams), ...hit.params }
        if (!['GET', 'HEAD'].includes(req.method)) {
          const raw = await readBody(req)
          req.body = (req.headers['content-type'] || '').includes('json') && raw ? JSON.parse(raw) : raw
        }
        res.status = (s) => { res.statusCode = s; return res }
        res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)) }
        res.send = (b) => res.end(b)
        try {
          const mod = await server.ssrLoadModule(hit.file)
          await mod.default(req, res)
        } catch (e) {
          console.error(e)
          if (!res.headersSent) res.status(500).json({ error: e.message })
        }
      })
    },
  }
}
