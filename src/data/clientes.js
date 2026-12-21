// Logos de los clientes para la cinta de la home. Se muestran en gris oscuro.
// La clave es el campo "Cliente" de la obra. Si la obra tiene su propio logo cargado en el panel, se usa ese.
// Archivos en public/media/clientes: SVG o PNG sin fondo. Los clientes sin logo se muestran con su nombre.
// TODO gecko: faltan Club Rambla, Grupo Tannat y Pro Láser Solution.
export const clientLogos = {
  'Farmacia García': '/media/clientes/farmacia-garcia.png',
  'Farmacia Sánchez': '/media/clientes/farmacia-sanchez.png',
  'Farmacia Roux': '/media/clientes/farmacia-roux.png',
  Amalaya: '/media/clientes/amalaya.svg',
  Cala: '/media/clientes/cala.svg',
  'Crêperie': '/media/clientes/creperie.svg',
  'Grupo Randazzo': '/media/clientes/grupo-randazzo.svg',
  'Club de campo Campos de la Enriqueta': '/media/clientes/campos-de-la-enriqueta.png',
  'Concesionaria Chevrolet': '/media/clientes/chevrolet.svg',
  COLFARMA: '/media/clientes/colfarma.svg',
  'Crayón': '/media/clientes/crayon.png',
}

export const logoFor = (project) => project.logo || clientLogos[project.client] || ''
