// Aviso por email de cada consulta nueva, con Resend (https://resend.com).
// Variables: RESEND_API_KEY y AVISO_EMAIL (destinatarios separados por coma); opcional AVISO_REMITENTE.
// Sin esas variables no se manda nada: la consulta igual queda en el panel.
const lista = () => (process.env.AVISO_EMAIL || '').split(',').map((x) => x.trim()).filter(Boolean)
export const avisoActivo = () => Boolean(process.env.RESEND_API_KEY && lista().length)

export async function avisar(id, { origen, datos, utm }) {
  if (!avisoActivo()) return
  const sitio = (process.env.VITE_SITE_URL || 'https://geckoweb.vercel.app').replace(/\/$/, '')
  const email = [datos.Email, datos.Contacto].map((x) => x?.match(/^[^\s<>,;"]+@[^\s<>,;"]+\.[^\s<>,;"]+$/)?.[0]).find(Boolean)
  const campania = [utm.utm_source, utm.utm_campaign].filter(Boolean).join(' · ')
  // texto plano: lo que escribe el visitante no se interpreta como HTML
  const text = [
    `Llegó una consulta nueva desde la web (${origen}).`, '',
    ...Object.entries(datos).map(([k, v]) => `${k}: ${v}`),
    ...(campania ? [`Campaña: ${campania}`] : []), '',
    `Verla en el panel, con los archivos si adjuntó: ${sitio}/panel/consultas`,
    ...(email ? ['Si respondés este email, le llega a la persona que consultó.'] : []),
  ].join('\n')
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `consulta-${id}` },
      body: JSON.stringify({
        from: process.env.AVISO_REMITENTE || 'gecko web <onboarding@resend.dev>',
        to: lista(),
        subject: `Consulta nueva: ${datos.Nombre}`.replace(/\s+/g, ' ').slice(0, 120),
        text,
        ...(email && { reply_to: email }),
      }),
      signal: AbortSignal.timeout(4000),
    })
    if (!r.ok) console.error('aviso: Resend respondió', r.status, await r.text())
  } catch (e) {
    console.error('aviso: no se pudo mandar', e.message) // la consulta ya está guardada
  }
}
