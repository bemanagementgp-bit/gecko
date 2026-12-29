import { randomBytes } from 'node:crypto'
import { db, handle, body, requireLogin, httpError, sign, same } from '../server/db.js'
import { avisar, avisoActivo } from '../server/aviso.js'

// Consultas de los formularios del sitio.
// POST {action: 'create', …}          → guarda la consulta (público) y devuelve { id, token }
// POST {action: 'file', id, token, …} → suma un archivo a esa consulta (público, con el token)
// GET                                 → lista (panel) · GET ?file=<id> → descarga un archivo (panel)
// POST {action: 'status' | 'remove'}  → cambia el estado o elimina (panel)
const STATUS = ['Nueva', 'Contactada', 'Cerrada']
const MAX_FILE = 3 * 1024 * 1024 // Vercel acepta hasta 4,5 MB por pedido y el base64 suma un tercio
const MAX_FILES = 5
const EXT = /\.(pdf|ai|svg|eps|dwg|png|jpe?g|webp)$/i
const HOUR = 60 * 60 * 1000

const text = (v, max) => String(v ?? '').trim().slice(0, max)
// objeto plano de textos cortos: es lo único que se guarda de lo que manda el navegador
const flat = (o, max) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 20)
  .map(([k, v]) => [text(k, 60), text(v, max)]).filter(([k, v]) => k && v))
const fileToken = (id, exp) => `${exp}.${sign(`lead-file:${id}:${exp}`)}`

async function create(c, req, b) {
  const datos = flat(b.datos, 3000)
  if (!datos.Nombre || !(datos['Teléfono'] || datos.Email || datos.Contacto)) throw httpError(400, 'Faltan tu nombre y un teléfono o email.')
  // freno de abuso: hasta 8 consultas por conexión cada 10 minutos (se guarda una huella, no la IP)
  const ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'local'
  const source = sign(`ip:${ip}`).slice(0, 16)
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString()
  const { rows } = await c.execute({ sql: 'select count(*) as n from leads where source = ? and created_at > ?', args: [source, since] })
  if (Number(rows[0].n) >= 8) throw httpError(429, 'Recibimos varias consultas seguidas desde tu conexión. Probá en unos minutos o escribinos por WhatsApp.')
  const id = randomBytes(9).toString('hex')
  const data = { origen: text(b.origen, 160), perfil: text(b.perfil, 60), pagina: text(b.pagina, 200), eventId: text(b.eventId, 80), utm: flat(b.utm, 300), datos }
  await c.execute({ sql: 'insert into leads (id, data, status, source, created_at) values (?, ?, ?, ?, ?)', args: [id, JSON.stringify(data), STATUS[0], source, new Date().toISOString()] })
  await avisar(id, data)
  return { ok: true, id, token: fileToken(id, Date.now() + HOUR) }
}

async function addFile(c, b) {
  const id = text(b.id, 40)
  const exp = String(b.token || '').split('.')[0]
  if (!same(String(b.token || ''), fileToken(id, exp)) || !(Number(exp) > Date.now())) throw httpError(403, 'No se pudo adjuntar el archivo.')
  const name = text(b.name, 400).replace(/[\\/\u0000-\u001f]/g, '_').slice(-160)
  if (!EXT.test(name)) throw httpError(400, 'Ese tipo de archivo no se puede adjuntar.')
  const bytes = Buffer.from(String(b.data || ''), 'base64')
  if (!bytes.length) throw httpError(400, 'El archivo llegó vacío.')
  if (bytes.length > MAX_FILE) throw httpError(413, 'El archivo es muy pesado.')
  // la condición va dentro del insert para que valga aunque lleguen varios archivos a la vez
  const r = await c.execute({
    sql: `insert into lead_files (id, lead_id, name, size, bytes) select ?, ?, ?, ?, ?
          where exists (select 1 from leads where id = ?) and (select count(*) from lead_files where lead_id = ?) < ?`,
    args: [randomBytes(9).toString('hex'), id, name, bytes.length, bytes, id, id, MAX_FILES],
  })
  if (!r.rowsAffected) throw httpError(400, 'No se pueden adjuntar más archivos.')
  return { ok: true }
}

export default handle(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'GET') {
    requireLogin(req)
    const c = await db()
    if (req.query?.file) {
      const { rows } = await c.execute({ sql: 'select name, bytes from lead_files where id = ?', args: [String(req.query.file)] })
      if (!rows.length) throw httpError(404, 'No existe.')
      // lo subió un visitante: siempre se descarga, nunca se abre dentro del sitio
      res.setHeader('Content-Type', 'application/octet-stream')
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(rows[0].name).replace(/['()*]/g, (x) => `%${x.charCodeAt(0).toString(16)}`)}`)
      return res.status(200).send(Buffer.from(rows[0].bytes))
    }
    const [leads, files] = await c.batch([
      'select id, data, status, created_at from leads order by created_at desc limit 500',
      'select id, lead_id, name, size from lead_files',
    ], 'read')
    return res.status(200).json({
      ok: true,
      aviso: avisoActivo(),
      leads: leads.rows.map((r) => ({
        ...JSON.parse(r.data), id: r.id, status: r.status, fecha: r.created_at,
        archivos: files.rows.filter((f) => f.lead_id === r.id).map((f) => ({ id: f.id, name: f.name, size: Number(f.size) })),
      })),
    })
  }

  if (req.method !== 'POST') throw httpError(405, 'Método no permitido.')
  const b = body(req)
  if (b.action === 'create') return res.status(200).json(await create(await db(), req, b))
  if (b.action === 'file') return res.status(200).json(await addFile(await db(), b))

  requireLogin(req)
  const c = await db()
  const id = text(b.id, 40)
  if (b.action === 'status') {
    if (!STATUS.includes(b.status)) throw httpError(400, 'Estado inválido.')
    await c.execute({ sql: 'update leads set status = ? where id = ?', args: [b.status, id] })
  } else if (b.action === 'remove') {
    await c.batch([
      { sql: 'delete from lead_files where lead_id = ?', args: [id] },
      { sql: 'delete from leads where id = ?', args: [id] },
    ], 'write')
  } else {
    throw httpError(400, 'Acción desconocida.')
  }
  res.status(200).json({ ok: true })
})
