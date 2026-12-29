import { createClient } from '@libsql/client/web'
import { createHmac, timingSafeEqual } from 'node:crypto'

// Base de contenido en Turso. La usan las funciones de /api (Vercel) y el servidor de Vite en local.
// Variables: TURSO_DATABASE_URL, TURSO_AUTH_TOKEN y, opcionales, PANEL_USER, PANEL_PASSWORD y PANEL_SECRET.

export const TYPES = ['projects', 'products', 'materials']
const env = (k) => process.env[k] || ''

let client
let schema
export function db() {
  if (!env('TURSO_DATABASE_URL')) throw httpError(503, 'La base de datos no está configurada.')
  client ??= createClient({ url: env('TURSO_DATABASE_URL').replace(/^libsql:/, 'https:'), authToken: env('TURSO_AUTH_TOKEN') })
  // Las tablas se crean solas la primera vez: no hace falta correr migraciones a mano.
  schema ??= client.batch([
    `create table if not exists items (
      type text not null, slug text not null, data text not null,
      published integer not null default 1, sort integer not null default 0, updated_at text,
      primary key (type, slug))`,
    `create table if not exists media (key text primary key, bytes blob not null, mime text not null, created_at text)`,
    `create table if not exists leads (
      id text primary key, data text not null, status text not null, source text not null, created_at text not null)`,
    `create table if not exists lead_files (
      id text primary key, lead_id text not null, name text not null, size integer not null, bytes blob not null)`,
    'create index if not exists lead_files_lead on lead_files (lead_id)',
  ], 'write').catch((e) => { schema = null; throw e })
  return schema.then(() => client)
}

export const httpError = (status, message) => Object.assign(new Error(message), { status })

// ── sesión del panel: cookie firmada con HMAC, 30 días ──
const COOKIE = 'gecko_panel'
const MAX_AGE = 60 * 60 * 24 * 30
const secret = () => env('PANEL_SECRET') || env('TURSO_AUTH_TOKEN') || 'dev'
export const sign = (v) => createHmac('sha256', secret()).update(v).digest('base64url')
export const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }

// Acceso simple: un usuario y una contraseña, definidos en PANEL_USER y PANEL_PASSWORD
// (en Vercel y en .env.local; no van en el código porque el repositorio es público).
const PANEL_USER = () => env('PANEL_USER') || 'Admin'
const PANEL_PASSWORD = () => env('PANEL_PASSWORD')

export function checkLogin(user, pw) {
  if (!PANEL_PASSWORD() || typeof user !== 'string' || typeof pw !== 'string') return false
  return same(sign(user.trim().toLowerCase()), sign(PANEL_USER().toLowerCase())) && same(sign(pw), sign(PANEL_PASSWORD()))
}

export function sessionCookie(req, clear = false) {
  const secure = (req.headers['x-forwarded-proto'] || '').includes('https') ? '; Secure' : ''
  if (clear) return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  const exp = String(Date.now() + MAX_AGE * 1000)
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`
}

export function isLogged(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))
  if (!raw) return false
  const [exp, sig] = raw.slice(COOKIE.length + 1).split('.')
  return Boolean(exp && sig) && same(sig, sign(exp)) && Number(exp) > Date.now()
}

export function requireLogin(req) {
  if (!isLogged(req)) throw httpError(401, 'Tu sesión venció. Volvé a entrar.')
}

// Envuelve un handler: errores → JSON con el status correcto.
export const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res)
  } catch (e) {
    if (!e.status) console.error(e)
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Error del servidor. Probá de nuevo en un momento.' })
  }
}

export const body = (req) => (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {})
