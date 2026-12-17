// Logos de los clientes para la cinta de la home. Se muestran en gris oscuro.
// La clave es el campo "Cliente" de la obra. Si la obra tiene su propio logo cargado en el panel, se usa ese.
// Archivos en public/media/clientes: SVG o PNG sin fondo.
export const clientLogos = {}

export const logoFor = (project) => project.logo || clientLogos[project.client] || ''
