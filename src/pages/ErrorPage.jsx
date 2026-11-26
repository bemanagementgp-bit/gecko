import { useRouteError } from 'react-router'
import { Foot, Logo } from '../components/Brand'

// Reemplaza la pantalla técnica de error de react-router por una con la marca y un botón para recargar.
export default function ErrorPage() {
  const error = useRouteError()
  if (import.meta.env.DEV) console.error(error)
  return (
    <main className="grid min-h-screen place-items-center bg-naranja p-6">
      <title>Algo salió mal · gecko</title>
      <meta name="robots" content="noindex" />
      <div className="frame grid w-full max-w-[520px] gap-5 bg-blanco p-8">
        <Logo className="h-9 w-auto justify-self-start" />
        <div className="flex gap-2">{[0, 1, 2].map((i) => <Foot key={i} className="h-7 w-7 text-naranja" style={{ rotate: `${90 + i * 25}deg`, opacity: 1 - i * 0.3 }} />)}</div>
        <h1 className="text-[clamp(36px,5vw,56px)] font-black leading-none">Algo se despegó.</h1>
        <p className="text-[19px] text-tinta2">Puede que haya una versión nueva de la web. Recargá y seguimos.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => location.reload()} className="min-h-11 rounded-full bg-negro px-6 pb-1 text-[19px] font-extrabold text-blanco hover:bg-carbon">Recargar</button>
          <a href="/" className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-negro px-6 pb-1 text-[19px] font-extrabold hover:bg-papel">Ir al inicio</a>
        </div>
      </div>
    </main>
  )
}
