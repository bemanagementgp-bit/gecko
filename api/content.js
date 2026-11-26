import { db, handle, body, requireLogin, httpError, TYPES } from '../server/db.js'

// GET  /api/content            → todo el contenido (público; el sitio filtra lo no publicado)
// POST /api/content {action}   → save | remove | reorder | import (requiere sesión del panel)

const row = (type, x) => ({
  sql: `insert into items (type, slug, data, published, sort, updated_at) values (?, ?, ?, ?, ?, ?)
        on conflict (type, slug) do update set data = excluded.data, published = excluded.published,
        sort = excluded.sort, updated_at = excluded.updated_at`,
  args: [type, x.slug, JSON.stringify(x), x.published === false ? 0 : 1, Math.round(x.order ?? 0), new Date().toISOString()],
})

const checkType = (t) => { if (!TYPES.includes(t)) throw httpError(400, 'Tipo de contenido inválido.') }

export default handle(async (req, res) => {
  const c = await db()

  if (req.method === 'GET') {
    const { rows } = await c.execute('select type, data, published, sort from items order by sort')
    const out = Object.fromEntries(TYPES.map((t) => [t, []]))
    for (const r of rows) {
      if (!out[r.type]) continue
      out[r.type].push({ ...JSON.parse(r.data), published: Boolean(r.published), order: Number(r.sort) })
    }
    // el CDN lo guarda 10 s y sirve la versión anterior mientras busca la nueva
    res.setHeader('Cache-Control', req.query?.fresh ? 'no-store' : 'public, s-maxage=10, stale-while-revalidate=300')
    return res.status(200).json({ ok: true, empty: rows.length === 0, ...out })
  }

  if (req.method !== 'POST') throw httpError(405, 'Método no permitido.')
  requireLogin(req)
  const { action, type, item, prevSlug, slug, slugs, all } = body(req)

  if (action === 'save') {
    checkType(type)
    if (!item?.slug) throw httpError(400, 'Falta el identificador (slug).')
    const ops = [row(type, item)]
    if (prevSlug && prevSlug !== item.slug) ops.push({ sql: 'delete from items where type = ? and slug = ?', args: [type, prevSlug] })
    await c.batch(ops, 'write')
  } else if (action === 'remove') {
    checkType(type)
    await c.execute({ sql: 'delete from items where type = ? and slug = ?', args: [type, slug] })
  } else if (action === 'reorder') {
    checkType(type)
    await c.batch(slugs.map((s, i) => ({ sql: 'update items set sort = ? where type = ? and slug = ?', args: [i, type, s] })), 'write')
  } else if (action === 'import') {
    const ops = TYPES.flatMap((t) => (all?.[t] || []).map((x) => row(t, x)))
    if (!ops.length) throw httpError(400, 'No hay contenido para importar.')
    await c.batch(ops, 'write')
  } else {
    throw httpError(400, 'Acción desconocida.')
  }
  res.status(200).json({ ok: true })
})
