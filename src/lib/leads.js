import { waLink } from '../config'
import { call, post, toB64 } from './api'
import { resizeToWebp } from './media'
import { track, utm } from './track'

const MAX_FILE = 3 * 1024 * 1024 // el mismo límite que api/leads.js
const MAX_FILES = 5

// La misma consulta como mensaje de WhatsApp: para seguir por ahí o si no se pudo guardar.
export function leadWaLink({ origen, datos }, sinSubir = []) {
  const lines = [`Hola gecko, les escribo desde la web (${origen}).`, ...Object.entries(datos).filter(([, v]) => v).map(([k, v]) => `• ${k}: ${v}`)]
  if (sinSubir.length) lines.push(`• Archivos: ${sinSubir.join(', ')} (los adjunto en este chat)`)
  return waLink(lines.join('\n'))
}

// Las fotos pesadas (de celular) se achican; los PDF, planos y vectores van tal cual.
async function prepare(file) {
  if (file.size > MAX_FILE && /^image\/(png|jpeg)$/.test(file.type)) {
    const blob = await resizeToWebp(file, 2400)
    return { name: file.name.replace(/\.\w+$/, '.webp'), blob }
  }
  return { name: file.name, blob: file }
}

// Guarda la consulta en la base (se ve en /panel/consultas) y después sube los archivos de a uno.
// Si falla el guardado, lanza el error. Si falla un archivo, la consulta ya está a salvo y se informa cuál faltó.
export async function sendLead({ origen, perfil, datos, archivos = [] }) {
  const eventId = `Lead-${crypto.randomUUID()}`
  const { id, token } = await post('/api/leads', { action: 'create', origen, perfil, datos, utm: utm(), eventId, pagina: location.pathname })
  track('Lead', { content_category: perfil, content_name: origen }, eventId)

  const sinSubir = []
  for (const [i, f] of archivos.entries()) {
    try {
      if (i >= MAX_FILES) throw new Error('Demasiados archivos')
      const { name, blob } = await prepare(f)
      if (blob.size > MAX_FILE) throw new Error('Archivo muy pesado')
      await post('/api/leads', { action: 'file', id, token, name, data: await toB64(blob) })
    } catch {
      sinSubir.push(f.name)
    }
  }
  return { sinSubir }
}

// ── panel ──
export const listLeads = () => call('/api/leads').then((r) => r.leads)
export const setLeadStatus = (id, status) => post('/api/leads', { action: 'status', id, status })
export const removeLead = (id) => post('/api/leads', { action: 'remove', id })
