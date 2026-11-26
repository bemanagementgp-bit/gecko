import { db, handle, httpError } from '../../server/db.js'

// Sirve las fotos subidas desde el panel. Nunca cambian (cada subida tiene id nuevo): caché de un año.
export default handle(async (req, res) => {
  const key = String(req.query.file || '')
  if (!/^[a-z0-9]+-(640|1600)\.webp$/.test(key)) throw httpError(404, 'No existe.')
  const c = await db()
  const { rows } = await c.execute({ sql: 'select bytes, mime from media where key = ?', args: [key] })
  if (!rows.length) throw httpError(404, 'No existe.')
  res.setHeader('Content-Type', rows[0].mime)
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  res.status(200).send(Buffer.from(rows[0].bytes))
})
