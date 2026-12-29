import Shell from './layouts/Shell'
import { lazy, Suspense } from 'react'
import Home from './pages/Home'
import ErrorPage from './pages/ErrorPage'

// Después de publicar una versión nueva, una pestaña abierta de antes puede pedir archivos que ya no
// existen. En ese caso se recarga la página una vez para traer la versión nueva.
const page = (load) => lazy(() => load().catch((err) => {
  const key = 'gecko-reload'
  const last = Number(sessionStorage.getItem(key) || 0)
  if (Date.now() - last > 10000) {
    sessionStorage.setItem(key, String(Date.now()))
    location.reload()
    return new Promise(() => {}) // queda esperando mientras recarga
  }
  throw err
}))

// La home carga con el bundle principal; el resto de las páginas se descarga al visitarlas.
const Servicio = page(() => import('./pages/Servicio'))
const Proyectos = page(() => import('./pages/Proyectos'))
const Proyecto = page(() => import('./pages/Proyecto'))
const Taller = page(() => import('./pages/Taller'))
const Contacto = page(() => import('./pages/Contacto'))
const Landing = page(() => import('./pages/Landing'))
const Tienda = page(() => import('./pages/Tienda'))
const Producto = page(() => import('./pages/Producto'))
const Carrito = page(() => import('./pages/Carrito'))
const NoEncontrada = page(() => import('./pages/NoEncontrada'))
const Panel = page(() => import('./pages/panel/Panel'))

// El panel vive fuera del layout del sitio y se descarga solo al entrar.
const panel = <Suspense fallback={null}><Panel /></Suspense>

// Las usan el navegador (main.jsx) y el prerenderizado del build (entry-server.jsx).
export const routes = [
  { path: '/panel', element: panel, errorElement: <ErrorPage /> },
  { path: '/panel/:type', element: panel },
  { path: '/panel/:type/:slug', element: panel },
  {
    element: <Shell />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/produccion-grafica', element: <Servicio slug="produccion-grafica" /> },
      { path: '/arquigrafia', element: <Servicio slug="arquigrafia" /> },
      { path: '/pop-retail', element: <Servicio slug="pop-retail" /> },
      { path: '/proyectos', element: <Proyectos /> },
      { path: '/proyectos/:slug', element: <Proyecto /> },
      { path: '/taller', element: <Taller /> },
      { path: '/contacto', element: <Contacto /> },
      { path: '/tienda', element: <Tienda /> },
      { path: '/tienda/carrito', element: <Carrito /> },
      { path: '/tienda/:slug', element: <Producto /> },
      { path: '*', element: <NoEncontrada /> },
    ],
  },
  // Landings de campaña: sin menú, para que nada distraiga del formulario.
  {
    element: <Shell minimal />,
    children: [
      { path: '/para-arquitectos', element: <Landing k="arquitectos" /> },
      { path: '/para-comercios', element: <Landing k="comercios" /> },
      { path: '/para-marcas', element: <Landing k="marcas" /> },
    ],
  },
]
