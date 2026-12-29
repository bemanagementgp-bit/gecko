// Datos de contacto y cuentas. Los valores marcados TODO los tiene que confirmar gecko.
export const site = {
  name: 'gecko',
  tagline: 'Soluciones creativas',
  claim: 'Diseñamos. Fabricamos. Instalamos.',
  whatsapp: import.meta.env.VITE_WHATSAPP || '5492215857686', // WhatsApp de gecko: 221 585 7686
  phone: '221 585 7686',
  email: 'gecko@geckoestudio.ar',
  instagram: 'gecko.comunicacionvisual',
  city: 'La Plata, Buenos Aires',
  address: 'Calle 72 N° 1823, e/ 131 y 132',
  hours: 'Lunes a viernes de 9 a 18 h',
  // Dirección pública de esta web. En geckoestudio.ar hoy está el sistema de gestión: cuando el dominio
  // pase a esta web, definir VITE_SITE_URL=https://geckoestudio.ar en Vercel y volver a publicar.
  url: (import.meta.env.VITE_SITE_URL || 'https://geckoweb.vercel.app').replace(/\/$/, ''),
}

export const waLink = (text = '') =>
  `https://wa.me/${site.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const money = (n) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n)
