// Carga única de casos en la base. Se borra en el commit siguiente.
// No pisa casos que ya existan y solo corrige Club Rambla si sigue en Arquigrafía.
import { projects } from '../src/data/seed.js'

const url = process.env.TURSO_DATABASE_URL || ''
const local = url.startsWith('file:')
if (!local && process.env.VERCEL_ENV !== 'production') { console.log('carga única: fuera de producción, no hace nada'); process.exit(0) }
if (!url) { console.error('carga única: falta TURSO_DATABASE_URL en el build'); process.exit(1) }

const { createClient } = await import(local ? '@libsql/client' : '@libsql/client/web')
const c = createClient({ url: url.replace(/^libsql:/, 'https:'), authToken: process.env.TURSO_AUTH_TOKEN })
const NUEVOS = ['chevrolet-sonic', 'chevrolet-spark-captiva', 'grupo-randazzo', 'dale-104-1', 'vidrieras-fiat', 'test-drive-chevrolet', 'golazzo-2026']
const get = (slug) => { const p = projects.find((x) => x.slug === slug); if (!p) throw new Error(`falta ${slug} en seed.js`); return p }

const { rows } = await c.execute("select max(sort) m from items where type = 'projects'")
const base = Number(rows[0].m ?? 0) + 1
const now = new Date().toISOString()
const ops = NUEVOS.map((slug, i) => ({
  sql: "insert into items (type, slug, data, published, sort, updated_at) values ('projects', ?, ?, 1, ?, ?) on conflict (type, slug) do nothing",
  args: [slug, JSON.stringify({ ...get(slug), order: base + i }), base + i, now],
}))

const old = (await c.execute("select data from items where type = 'projects' and slug = 'club-rambla'")).rows[0]
if (old) {
  const data = JSON.stringify({ ...JSON.parse(old.data), ...get('club-rambla'), hotspots: [] })
  ops.push({ sql: "update items set data = ?, updated_at = ? where type = 'projects' and slug = 'club-rambla' and json_extract(data, '$.unit') = 'arquigrafia'", args: [data, now] })
}
const res = await c.batch(ops, 'write')
console.log('carga única: filas escritas', res.map((r) => r.rowsAffected).join(','))
