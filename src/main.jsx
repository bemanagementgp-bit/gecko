import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import './index.css'
import { router } from './router'
import { CartProvider } from './lib/cart'
import { ContentProvider } from './lib/content'
import { initTracking } from './lib/track'

initTracking()

// Un archivo precargado de una versión anterior no está más en el servidor: recargar trae la nueva.
window.addEventListener('vite:preloadError', (e) => {
  const last = Number(sessionStorage.getItem('gecko-reload') || 0)
  if (Date.now() - last > 10000) { e.preventDefault(); sessionStorage.setItem('gecko-reload', String(Date.now())); location.reload() }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ContentProvider>
      <CartProvider>
        <RouterProvider router={router} />
      </CartProvider>
    </ContentProvider>
  </StrictMode>,
)
