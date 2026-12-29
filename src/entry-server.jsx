// Solo para el build: dibuja cada página pública a HTML (ver scripts/prerender.mjs).
import { StrictMode } from 'react'
import { prerender } from 'react-dom/static.edge'
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router'
import { routes } from './router'
import { CartProvider } from './lib/cart'
import { ContentProvider } from './lib/content'
import { services } from './data/services'
import * as seed from './data/seed'
import { site } from './config'

export { site, services, seed }

export async function render(path, initial) {
  const { query, dataRoutes } = createStaticHandler(routes)
  const context = await query(new Request(site.url + path))
  const router = createStaticRouter(dataRoutes, context)
  const { prelude } = await prerender(
    <StrictMode>
      <ContentProvider initial={initial}>
        <CartProvider>
          <StaticRouterProvider router={router} context={context} hydrate={false} />
        </CartProvider>
      </ContentProvider>
    </StrictMode>,
  )
  return new Response(prelude).text()
}
