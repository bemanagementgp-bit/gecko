// Pedidos a /api. `offline` indica que no respondió el servidor de contenido (p. ej. sitio sin funciones).
export async function call(path, opts = {}) {
  const r = await fetch(path, { credentials: 'same-origin', ...opts, headers: { 'Content-Type': 'application/json', ...opts.headers } })
    .catch(() => { throw Object.assign(new Error('No pudimos conectar. Revisá tu conexión y probá de nuevo.'), { offline: true }) })
  const json = (r.headers.get('content-type') || '').includes('json') ? await r.json() : null
  if (!r.ok || !json) throw Object.assign(new Error(json?.error || 'No pudimos conectar con el servidor.'), { status: r.status, offline: !json })
  return json
}
export const post = (path, data) => call(path, { method: 'POST', body: JSON.stringify(data) })
export const toB64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(r.error); r.readAsDataURL(blob) })
