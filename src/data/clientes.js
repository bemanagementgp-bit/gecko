// Logos de los clientes para la cinta de la home. Se muestran en gris oscuro.
// La clave es el campo "Cliente" de la obra. Si la obra tiene su propio logo cargado en el panel, se usa ese.
// Archivos en public/media/clientes: SVG o PNG sin fondo. Los clientes sin logo se muestran con su nombre.
// Varios se vectorizaron desde fotos de las obras: conviene reemplazarlos por los originales si gecko los manda.
export const clientLogos = {
  'Farmacia García': '/media/clientes/farmacia-garcia.png',
  'Farmacia Sánchez': '/media/clientes/farmacia-sanchez.png',
  'Farmacia Roux': '/media/clientes/farmacia-roux.png',
  Amalaya: '/media/clientes/amalaya.svg',
  Cala: '/media/clientes/cala.svg',
  'Crêperie': '/media/clientes/creperie.svg',
  'Grupo Randazzo': '/media/clientes/grupo-randazzo.svg',
  'Grupo Tannat': '/media/clientes/grupo-tannat.svg',
  'Club Rambla': '/media/clientes/club-rambla.svg',
  'Pro Láser Solution': '/media/clientes/pro-laser.svg',
  'Dale 104.1 · Grupo Randazzo': '/media/clientes/dale.svg',
  'Concesionaria Fiat': '/media/clientes/fiat.svg',
  'Golazzo 2026': '/media/clientes/golazzo.svg',
  'Club de campo Campos de la Enriqueta': '/media/clientes/campos-de-la-enriqueta.png',
  'Concesionaria Chevrolet': '/media/clientes/chevrolet.svg',
  COLFARMA: '/media/clientes/colfarma.svg',
  'Crayón': '/media/clientes/crayon.png',
}

export const logoFor = (project) => project.logo || clientLogos[project.client] || ''
