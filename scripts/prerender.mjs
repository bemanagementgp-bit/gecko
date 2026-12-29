// Después de `vite build`: escribe un HTML por página pública, con su contenido, título, descripción,
// canonical y Open Graph. Sin esto Google recibe un <div> vacío y las redes ven siempre la misma vista previa.
//   dist/<ruta>.html  páginas públicas      dist/app.html   cáscara vacía (panel y contenido nuevo)
//   dist/404.html     con código 404 real   dist/sitemap.xml
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const DIST = path.resolve('dist')
const { render, site, services, seed } = await import(pathToFileURL(path.resolve('dist-ssr/entry-server.js')).href)

// El contenido que se edita en el panel, si el build tiene acceso a la base; si no, el inicial.
async function contenido() {
  if (!process.env.TURSO_DATABASE_URL) return undefined
  try {
    const { db, TYPES } = await import('../server/db.js')
    const { rows } = await (await db()).execute('select type, data, published, sort from items order by sort')
    if (!rows.length) return undefined
    const out = Object.fromEntries(TYPES.map((t) => [t, []]))
    for (const r of rows) out[r.type]?.push({ ...JSON.parse(r.data), published: Boolean(r.published), order: Number(r.sort) })
    return out
  } catch (e) {
    console.warn('prerender: no se pudo leer la base, se usa el contenido inicial.', e.message)
    return undefined
  }
}

const initial = await contenido()
const { projects, products } = initial || seed
const publicados = (l) => l.filter((x) => x.published !== false).map((x) => x.slug)

const indexables = [
  '/', ...services.map((s) => s.path), '/proyectos', ...publicados(projects).map((s) => `/proyectos/${s}`),
  '/taller', '/contacto', '/tienda', ...publicados(products).map((s) => `/tienda/${s}`),
]
// Se dibujan pero no van al sitemap: landings de campaña y carrito.
const otras = ['/para-arquitectos', '/para-comercios', '/para-marcas', '/tienda/carrito']

const plantilla = await fs.readFile(path.join(DIST, 'index.html'), 'utf8')
await fs.writeFile(path.join(DIST, 'app.html'), plantilla)

// React deja <title>, <meta> y <link> adelante del contenido: acá pasan al <head>.
function armar(html, ruta) {
  const cabeza = []
  const sacar = (re) => { html = html.replace(re, (m) => { cabeza.push(m); return '' }) }
  sacar(/<title>[\s\S]*?<\/title>/g)
  sacar(/<meta (?:name|property)="[^>]*>/g)
  sacar(/<link rel="canonical"[^>]*>/g)
  html = html.replace(/<link rel="preload"[^>]*>/g, '')
  const titulo = cabeza.find((t) => t.startsWith('<title>'))?.slice(7, -8) || site.name
  const desc = cabeza.find((t) => t.startsWith('<meta name="description"'))?.match(/content="([^"]*)"/)?.[1] || ''
  const seo = cabeza.map((t) => t.replace(/^<(\w+)/, '<$1 data-prerender'))
  const og = [
    `<meta property="og:title" content="${titulo.replace(/"/g, '&quot;')}">`,
    desc && `<meta property="og:description" content="${desc}">`,
    ruta && `<meta property="og:url" content="${site.url}${ruta}">`,
  ].filter(Boolean)
  return plantilla
    .replace('</head>', () => `  ${[...seo, ...og].join('\n    ')}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`)
}

async function escribir(archivo, html) {
  const destino = path.join(DIST, archivo)
  await fs.mkdir(path.dirname(destino), { recursive: true })
  await fs.writeFile(destino, html)
}

for (const ruta of [...indexables, ...otras]) {
  await escribir(ruta === '/' ? 'index.html' : `${ruta.slice(1)}.html`, armar(await render(ruta, initial), ruta))
}
await escribir('404.html', armar(await render('/pagina-inexistente', initial)).replace(/<link data-prerender rel="canonical"[^>]*>/, ''))

const urls = indexables.map((r) => `  <url><loc>${site.url}${r}</loc></url>`).join('\n')
await escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
console.log(`prerender: ${indexables.length + otras.length} páginas, contenido ${initial ? 'de la base' : 'inicial'}`)
process.exit(0)
