import { randomBytes } from 'node:crypto'
import { db, handle, body, requireLogin, httpError } from '../server/db.js'

// POST {files: [{ w: 640|1600, data: base64 webp }]} → { url: "/api/media/<id>" }
// La foto queda en Turso y se sirve desde /api/media/<id>-640.webp y -1600.webp (misma convención que /media).
const MAX = 3 * 1024 * 1024

export default handle(async (req, res) => {
  if (req.method !== 'POST') throw httpError(405, 'Método no permitido.')
  requireLogin(req)
  const { files } = body(req)
  if (!Array.isArray(files) || !files.length) throw httpError(400, 'No llegó ninguna foto.')
  const id = `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`
  const ops = files.map(({ w, data }) => {
    if (![640, 1600].includes(w)) throw httpError(400, 'Tamaño inválido.')
    const bytes = Buffer.from(String(data), 'base64')
    if (bytes.length > MAX) throw httpError(413, 'La foto es muy pesada (máximo 3 MB por tamaño).')
    return { sql: 'insert into media (key, bytes, mime, created_at) values (?, ?, ?, ?)', args: [`${id}-${w}.webp`, bytes, 'image/webp', new Date().toISOString()] }
  })
  const c = await db()
  await c.batch(ops, 'write')
  res.status(200).json({ url: `/api/media/${id}` })
})
