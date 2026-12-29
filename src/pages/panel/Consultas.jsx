import { useEffect, useState } from 'react'
import { useContent } from '../../lib/content'
import { listLeads, removeLead, setLeadStatus } from '../../lib/leads'

const STATUS = ['Nueva', 'Contactada', 'Cerrada']
const tone = { Nueva: 'bg-naranja text-negro', Contactada: 'bg-[#E3F4E6] text-[#1E6B30]', Cerrada: 'bg-papel text-tinta2' }
const fecha = (s) => new Date(s).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const peso = (n) => (n >= 1048576 ? `${(n / 1048576).toLocaleString('es-AR', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

// Links para responder. WhatsApp solo si el número tiene los 10 dígitos de Argentina (con o sin 54, 9 o 0).
function contacto(d) {
  const all = [d['Teléfono'], d.Email, d.Contacto].filter(Boolean)
  const email = all.map((x) => x.match(/[^\s<>,;]+@[^\s<>,;]+\.[^\s<>,;]+/)?.[0]).find(Boolean)
  const tel = all.filter((x) => !x.includes('@')).map((x) => x.replace(/\D/g, '')).find((x) => x.length >= 6)
  const local = tel?.replace(/^0+/, '').replace(/^54(?=\d{10,11}$)/, '').replace(/^9(?=\d{10}$)/, '').replace(/^0/, '')
  return { email, tel, wa: local?.length === 10 ? `https://wa.me/549${local}` : '' }
}

function Consulta({ x, onStatus, onRemove }) {
  const [confirm, setConfirm] = useState(false)
  const d = x.datos || {}
  const { email, tel, wa } = contacto(d)
  const campania = Object.entries(x.utm || {}).filter(([k]) => k.startsWith('utm_')).map(([, v]) => v).join(' · ')
  const link = 'rounded-full bg-negro px-4 pb-1.5 pt-0.5 text-[16px] font-extrabold text-blanco'
  return (
    <details className="rounded-xl border-[1.5px] border-linea bg-blanco">
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 p-4">
        <span className={`rounded-full px-3 pb-1 pt-0.5 text-[14px] font-extrabold ${tone[x.status] || tone.Cerrada}`}>{x.status}</span>
        <span className="grid min-w-0 flex-1">
          <b className="break-words text-[21px] leading-tight">{d.Nombre}</b>
          <span className="text-[15px] text-tinta2">{[x.origen, d['Tipo de proyecto']].filter(Boolean).join(' · ')}</span>
        </span>
        <span className="w-full text-[15px] text-tinta2 sm:w-auto">{fecha(x.fecha)}{x.archivos.length > 0 && ` · ${x.archivos.length} ${x.archivos.length === 1 ? 'archivo' : 'archivos'}`}</span>
      </summary>
      <div className="grid gap-4 border-t border-linea p-4">
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[180px_minmax(0,1fr)]">
          {[...Object.entries(d), ...(campania ? [['Campaña', campania]] : []), ['Página', x.pagina]].map(([k, v]) => (
            <div key={k} className="contents"><dt className="text-[16px] font-bold text-tinta2">{k}</dt><dd className="m-0 whitespace-pre-wrap break-words text-[18px]">{v}</dd></div>
          ))}
        </dl>
        {x.archivos.length > 0 && (
          <ul className="grid gap-1">
            {x.archivos.map((f) => <li key={f.id}><a href={`/api/leads?file=${f.id}`} className="break-all text-[17px] font-bold underline underline-offset-4">{f.name}</a> <span className="text-[15px] text-tinta2">{peso(f.size)}</span></li>)}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {wa && <a href={wa} target="_blank" rel="noopener" className={link}>WhatsApp</a>}
          {tel && <a href={`tel:${tel}`} className={link}>Llamar</a>}
          {email && <a href={`mailto:${email}`} className={link}>Email</a>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linea pt-3">
          <label className="flex items-center gap-2 text-[16px] font-bold">Estado
            <select value={x.status} onChange={(e) => onStatus(x.id, e.target.value)} className="field !w-auto">{STATUS.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          {confirm ? (
            <span className="flex flex-wrap items-center gap-2 text-[16px] font-bold">¿Eliminar la consulta y sus archivos?
              <button type="button" onClick={() => onRemove(x.id)} className="rounded-full bg-hondo px-3 pb-1 pt-0.5 text-blanco">Sí, eliminar</button>
              <button type="button" onClick={() => setConfirm(false)} className="underline">Cancelar</button></span>
          ) : <button type="button" onClick={() => setConfirm(true)} className="text-[16px] font-bold text-hondo underline underline-offset-4">Eliminar</button>}
        </div>
      </div>
    </details>
  )
}

export default function Consultas() {
  const { mode } = useContent()
  const [list, setList] = useState(null)
  const [aviso, setAviso] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('')
  const load = () => listLeads().then((r) => { setList(r.leads); setAviso(r.aviso); setError('') }).catch((e) => setError(e.message))
  useEffect(() => { if (mode === 'turso') load() }, [mode])

  const status = async (id, s) => {
    try { await setLeadStatus(id, s); setList((l) => l.map((x) => (x.id === id ? { ...x, status: s } : x))); setError('') } catch (e) { setError(e.message) }
  }
  const remove = async (id) => {
    try { await removeLead(id); setList((l) => l.filter((x) => x.id !== id)); setError('') } catch (e) { setError(e.message) }
  }
  const shown = (list || []).filter((x) => !filter || x.status === filter)
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[44px]">Consultas</h1>
        {mode === 'turso' && <button type="button" onClick={load} className="text-[17px] font-bold underline underline-offset-4">Actualizar</button>}
      </div>
      {mode !== 'turso' && <p className="text-[18px] text-tinta2">Las consultas se guardan cuando la base de datos está conectada.</p>}
      {list && !aviso && <p className="rounded-xl bg-[#FFF0E9] p-4 text-[17px]"><b>El aviso por email no está activado.</b> Las consultas nuevas se ven solo acá.</p>}
      {error && <p role="alert" className="font-bold text-hondo">{error}</p>}
      {list && (
        <div className="flex flex-wrap gap-2">
          {['', ...STATUS].map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)} className={`rounded-full border-[1.5px] px-4 pb-1.5 pt-0.5 text-[16px] font-bold ${filter === s ? 'border-negro bg-negro text-blanco' : 'border-linea bg-blanco'}`}>
              {s || 'Todas'} ({s ? list.filter((x) => x.status === s).length : list.length})
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-2">{shown.map((x) => <Consulta key={x.id} x={x} onStatus={status} onRemove={remove} />)}</div>
      {list && shown.length === 0 && <p className="text-[18px] text-tinta2">{filter ? 'No hay consultas en ese estado.' : 'Todavía no llegó ninguna consulta.'}</p>}
      {mode === 'turso' && !list && !error && <p className="text-[18px] text-tinta2">Cargando…</p>}
    </div>
  )
}
