import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as seed from '../data/seed'
import { resizeToWebp } from './media'

// Contenido editable del sitio: proyectos, productos y materiales.
// Con la base (Turso, vía /api) configurada se lee y se guarda ahí; si /api no responde, el panel
// trabaja en "modo demo" y los cambios quedan en este navegador (localStorage) sobre el contenido inicial.
export const TYPES = ['projects', 'products', 'materials']
const DEMO_KEY = 'gecko-cms-v1'

async function call(path, opts = {}) {
  const r = await fetch(path, { credentials: 'same-origin', ...opts, headers: { 'Content-Type': 'application/json', ...opts.headers } })
  const json = (r.headers.get('content-type') || '').includes('json') ? await r.json() : null
  if (!r.ok || !json) throw Object.assign(new Error(json?.error || 'No pudimos conectar con el servidor.'), { status: r.status, offline: !json })
  return json
}
const post = (path, data) => call(path, { method: 'POST', body: JSON.stringify(data) })
const toB64 = (blob) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.readAsDataURL(blob) })

const withOrder = (list) => list.map((x, i) => ({ published: true, ...x, order: x.order ?? (x.featured ? x.featured - 100 : i) }))
const base = () => ({ projects: withOrder(seed.projects), products: withOrder(seed.products), materials: withOrder(seed.materials) })
const demoData = () => { try { return { ...base(), ...JSON.parse(localStorage.getItem(DEMO_KEY) || '{}') } } catch { return base() } }
const sortList = (l) => [...l].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

const Ctx = createContext(null)

// initial: contenido de la base que carga el prerenderizado; en el navegador arranca con el inicial.
export function ContentProvider({ children, initial }) {
  const [data, setData] = useState(() => initial || base())
  const [mode, setMode] = useState('loading') // loading → turso | demo
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [session, setSession] = useState(undefined) // undefined = todavía no se sabe

  const load = useCallback(async (fresh) => {
    try {
      const r = await call(`/api/content${fresh ? `?fresh=${Date.now()}` : ''}`)
      setMode('turso')
      // base recién creada y vacía: se muestra el contenido inicial hasta que se importe
      setData((d) => (r.empty ? { ...d, empty: true } : { projects: r.projects, products: r.products, materials: r.materials }))
    } catch (e) {
      if (e.offline || e.status === 503) { setMode('demo'); setData(demoData()) }
      else { setMode('turso'); setError('No pudimos cargar el contenido actualizado. Se muestra la última versión publicada.'); console.error(e) }
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => { load() }, [load])
  const checkSession = useCallback(() => call('/api/auth').then((r) => setSession(r.logged ? {} : null)).catch(() => setSession(null)), [])
  useEffect(() => { if (mode === 'turso') checkSession() }, [mode, checkSession])

  const persistDemo = (next) => { try { localStorage.setItem(DEMO_KEY, JSON.stringify({ projects: next.projects, products: next.products, materials: next.materials })) } catch { throw new Error('El navegador no tiene más espacio para el modo demo. Usá fotos más livianas o conectá la base de datos.') } }

  const api = useMemo(() => {
    const replace = (type, item, prevSlug) => setData((d) => {
      const list = d[type].filter((x) => x.slug !== (prevSlug || item.slug))
      const next = { ...d, [type]: sortList([...list, item]) }
      if (mode === 'demo') persistDemo(next)
      return next
    })
    return {
      mode, ready, error, session,
      ...data,
      projects: sortList(data.projects), products: sortList(data.products), materials: sortList(data.materials),
      categories: seed.categories, units: seed.units, reels: seed.reels, tallerClips: seed.tallerClips,
      bySlug: (type, slug) => data[type].find((x) => x.slug === slug),

      async save(type, item, prevSlug) {
        if (!item.slug) throw new Error('Falta el identificador (slug).')
        const clash = data[type].find((x) => x.slug === item.slug && x.slug !== prevSlug)
        if (clash) throw new Error(`Ya existe otro elemento con el identificador "${item.slug}".`)
        if (mode === 'turso') await post('/api/content', { action: 'save', type, item, prevSlug })
        replace(type, item, prevSlug)
      },
      async remove(type, slug) {
        if (mode === 'turso') await post('/api/content', { action: 'remove', type, slug })
        setData((d) => { const next = { ...d, [type]: d[type].filter((x) => x.slug !== slug) }; if (mode === 'demo') persistDemo(next); return next })
      },
      async reorder(type, slugs) {
        const list = slugs.map((s, i) => ({ ...data[type].find((x) => x.slug === s), order: i }))
        if (mode === 'turso') await post('/api/content', { action: 'reorder', type, slugs })
        setData((d) => { const next = { ...d, [type]: list }; if (mode === 'demo') persistDemo(next); return next })
      },
      // Sube una foto en dos tamaños (640 y 1600 px, WebP) y devuelve la ruta base.
      async upload(file) {
        const [small, big] = await Promise.all([resizeToWebp(file, 640), resizeToWebp(file, 1600)])
        if (mode !== 'turso') {
          return await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(big) })
        }
        const files = [{ w: 640, data: await toB64(small) }, { w: 1600, data: await toB64(big) }]
        return (await post('/api/upload', { files })).url
      },
      // Copia el contenido inicial a la base vacía.
      async importSeed() {
        await post('/api/content', { action: 'import', all: base() })
        await load(true)
      },
      resetDemo() { localStorage.removeItem(DEMO_KEY); setData(base()) },
      async signIn(user, password) {
        await post('/api/auth', { user, password })
        await checkSession()
        await load(true)
      },
      async signOut() { await call('/api/auth', { method: 'DELETE' }).catch(() => {}); setSession(null) },
    }
  }, [data, mode, ready, error, session, load, checkSession])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export const useContent = () => useContext(Ctx)

// Solo lo publicado, para el sitio público.
export function usePublic() {
  const c = useContent()
  return useMemo(() => ({
    ...c,
    projects: c.projects.filter((x) => x.published !== false),
    products: c.products.filter((x) => x.published !== false),
  }), [c])
}
