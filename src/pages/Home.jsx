import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { gsap, SplitText, useGSAP } from '../lib/gsap'
import { useReveal } from '../lib/motion'
import { site, money } from '../config'
import { services, profiles } from '../data/services'
import { logoFor } from '../data/clientes'
import { imgSrc } from '../lib/media'
import { usePublic } from '../lib/content'
import { VideoLoop } from '../components/Video'
import Img from '../components/Img'
import { Foot } from '../components/Brand'
import ProductCard from '../components/shop/ProductCard'
import { Button, Photo, SectionHead } from '../components/ui'
import { Waves, Truchet } from '../components/Patterns'
import { ProjectCard, Marquee, CtaBand, Stat } from '../components/blocks'

// Huella gigante en blanco: se "pisa" al cargar y gira levemente con el scroll.
function HeroMark() {
  const root = useRef(null)
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(root.current, { scale: 1.6, rotate: -40, opacity: 0, duration: 0.9, delay: 1, ease: 'back.out(2.2)', transformOrigin: '50% 50%' })
      gsap.to(root.current, { rotate: 18, yPercent: 12, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 20%', end: 'bottom top', scrub: true } })
    })
  }, { scope: root })
  return <Foot ref={root} className="block h-auto w-full text-blanco" />
}

function Hero() {
  const root = useRef(null)
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ delay: 0.75 })
      SplitText.create('[data-hero-title]', {
        type: 'words,chars', mask: 'words', wordsClass: 'split-word', autoSplit: true,
        onSplit: (self) => tl.from(self.chars, { yPercent: 130, stagger: 0.02, duration: 0.9, ease: 'power4.out' }, 0),
      })
      tl.from('[data-hero-fade]', { y: 26, opacity: 0, stagger: 0.08, duration: 0.8 }, 0.5)
      gsap.to('[data-hero-copy]', { yPercent: -14, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } })
    })
  }, { scope: root })

  return (
    <section ref={root} className="relative -mt-[var(--nav-space)] overflow-hidden bg-naranja text-blanco">
      <Waves walker="rgba(255,255,255,.55)" />
      <div className="wrap relative grid items-center gap-10 pb-[clamp(56px,8vw,120px)] pt-[calc(var(--nav-space)+clamp(40px,6vw,96px))] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div data-hero-copy className="grid gap-7">
          <p data-hero-fade className="eyebrow !text-[17px] text-blanco">{site.tagline} · {site.city}</p>
          <h1 data-hero-title className="display max-w-[10ch]">Diseñamos. Fabricamos. Instalamos.</h1>
          <p data-hero-fade className="lead max-w-[38ch]">Comunicación visual para empresas y comercios. Diseño, fabricación y montaje en un solo lugar.</p>
          <div data-hero-fade className="flex flex-wrap gap-3">
            <Button to="/contacto" tone="dark" size="lg">Contanos tu proyecto</Button>
            <Button to="/proyectos" tone="ghost" size="lg">Ver proyectos</Button>
          </div>
        </div>
        <div className="mx-auto w-[min(440px,72vw)] lg:w-full"><HeroMark /></div>
      </div>
    </section>
  )
}

// "Adaptación": cada perfil entra por su propia puerta.
// Prueba social: los clientes de las obras cargadas, en una cinta que enlaza a Proyectos.
function Clientes() {
  const { projects } = usePublic()
  const names = [...new Set(projects.map((p) => p.client).filter(Boolean))]
  if (names.length < 4) return null
  const logos = Object.fromEntries(names.map((n) => [n, projects.filter((p) => p.client === n).map(logoFor).find(Boolean)]))
  return (
    <section className="border-b border-linea bg-blanco py-8">
      <div className="wrap mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <p className="eyebrow text-hondo">Marcas que ya dejaron su huella con nosotros</p>
        <Link to="/proyectos" className="-my-2.5 inline-block py-2.5 text-[16px] font-bold underline underline-offset-4 hover:text-hondo">Ver todas las obras</Link>
      </div>
      <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
        <div className="flex w-max animate-[cinta_60s_linear_infinite] items-center gap-10 pr-10 motion-reduce:animate-none">
          {[...names, ...names].map((n, i) => (
            <span key={i} className="flex items-center gap-10 whitespace-nowrap text-[clamp(24px,2.6vw,34px)] font-black text-negro/80">
              {logos[n]
                ? <img src={imgSrc(logos[n], 640)} alt={n} loading="lazy" className="h-[clamp(44px,4.4vw,64px)] w-auto max-w-[210px] object-contain opacity-75 [filter:brightness(0)]" />
                : n}
              <Foot className="h-5 w-5 rotate-90 text-naranja" />
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

function Perfiles() {
  const [hover, setHover] = useState(0)
  const navigate = useNavigate()
  return (
    <section className="border-b border-linea bg-blanco py-[clamp(64px,9vw,120px)]">
      <div className="wrap grid gap-10">
        <SectionHead eyebrow="Empezá por acá" title="¿Qué te trae a gecko?" />
        <div data-reveal="stagger" className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {profiles.map((p, i) => (
            <button key={p.key} type="button" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => navigate(p.to)}
              className={`frame group grid min-h-[260px] content-between gap-6 p-6 text-left transition-colors duration-300 ${hover === i ? 'bg-negro text-blanco' : 'bg-papel'}`}>
              <div className="flex items-start justify-between gap-3">
                <span className="text-[clamp(28px,2.4vw,34px)] font-black leading-[1]">{p.label}</span>
                <Foot className={`h-9 w-9 shrink-0 transition-all duration-500 ease-gecko ${hover === i ? 'rotate-90 text-naranja' : 'rotate-45 text-gris'}`} />
              </div>
              <div className="grid gap-2">
                <b className={`text-[21px] leading-tight ${hover === i ? 'text-naranja' : 'text-hondo'}`}>{p.title}</b>
                <span className="mt-2 text-[17px] font-extrabold underline decoration-2 underline-offset-4">{p.cta}{"\u00a0"}→</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

const headers = {
  waves: <Waves color="rgba(241,90,36,.7)" count={20} />,
  truchet: <Truchet combo="naranja" size={22} />,
  frame: <div className="absolute inset-0 bg-naranja"><div className="frame absolute inset-5 bg-blanco [--chaflan:30px]"><Truchet combo="gris" size={18} /></div></div>,
}

// Foto de cada unidad en la home: una imagen fija o la portada de una obra.
// null = todavía no hay foto; se muestra un cartel de "foto en camino".
const unitCover = { 'produccion-grafica': { src: '/media/taller/impresion-uv' }, arquigrafia: { project: 'farmacia-garcia' }, 'pop-retail': { src: '/media/p/chevrolet-spark-captiva/cover' } }

function FotoEnCamino() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-papel">
      <div className="absolute inset-0 opacity-70"><Truchet combo="gris" size={22} /></div>
      <p className="relative bg-negro px-4 pb-2 pt-1.5 text-center text-[18px] font-extrabold leading-tight text-blanco">Fotos en camino.<br /><span className="font-bold text-humo">Estamos preparando las imágenes de esta unidad.</span></p>
    </div>
  )
}

function Servicios() {
  const { projects } = usePublic()
  const covers = Object.fromEntries(Object.entries(unitCover).map(([u, c]) => [u, c && (c.src || (projects.find((x) => x.slug === c.project) || projects.find((x) => x.unit === u))?.cover)]))
  return (
    <section className="border-b border-linea bg-papel py-[clamp(64px,9vw,120px)]">
      <div className="wrap grid gap-10">
        <SectionHead eyebrow="Servicios" title="Tres unidades, un mismo taller." />
        <div data-reveal="stagger" className="grid gap-4 lg:grid-cols-3">
          {services.map((s) => (
            <Link key={s.slug} to={s.path} className="frame group grid bg-blanco transition-transform duration-500 ease-gecko hover:-translate-y-1.5">
              <div className="relative h-56 overflow-hidden bg-blanco">{covers[s.slug] ? <><Img src={covers[s.slug]} alt="" sizes="(min-width: 1024px) 33vw, 100vw" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-gecko group-hover:scale-105" /><span className="absolute inset-x-0 bottom-0 h-1.5 bg-naranja" /></> : unitCover[s.slug] === null ? <FotoEnCamino /> : headers[s.pattern]}</div>
              <div className="grid gap-3 p-6">
                <h3 className="text-[34px] transition-colors group-hover:text-hondo">{s.name}</h3>
                <p className="text-[18px] text-tinta2">{s.intro}</p>
                <span className="mt-2 text-[18px] font-extrabold">Ver {s.name.toLowerCase()}{"\u00a0"}→</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function Destacados() {
  const { projects } = usePublic()
  const list = [...projects].sort((a, b) => (a.featured || 99) - (b.featured || 99)).slice(0, 4)
  const [first, ...rest] = list
  return (
    <section className="bg-blanco py-[clamp(64px,9vw,120px)]">
      <div className="wrap grid gap-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead eyebrow="Proyectos" title="El trabajo terminado habla por nosotros." />
          <Button to="/proyectos" tone="ghost">Ver todos los proyectos</Button>
        </div>
        {first && (
          <div data-reveal className="grid items-end gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <ProjectCard p={first} size="lg" />
            <div className="grid gap-4 pb-12">
              <p className="lead">{first.summary}</p>
              <div><Button to={`/proyectos/${first.slug}`} tone="dark">Ver la obra completa</Button></div>
            </div>
          </div>
        )}
        <div data-reveal="stagger" className="grid gap-x-5 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
          {rest.map((p, i) => <ProjectCard key={p.slug} p={p} i={i} />)}
        </div>
      </div>
    </section>
  )
}

function TallerTeaser() {
  const { tallerClips } = usePublic()
  return (
    <section className="relative overflow-hidden bg-negro text-blanco">
      <div className="wrap grid gap-12 py-[clamp(72px,10vw,140px)] lg:grid-cols-2">
        <div className="grid content-start gap-6">
          <SectionHead dark eyebrow="El taller" title="Todo pasa bajo el mismo techo." intro="INOVO Industrial + ERRE Comunicación Visual: diseño y producción propia." />
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            <Stat n={10} prefix="+" label="años de oficio" />
            <Stat n={3} label="unidades de servicio" />
            <Stat n={100} suffix="%" label="producción in-house" />
          </div>
          <div><Button to="/taller" tone="orange">Conocé el taller</Button></div>
        </div>
        <div className="grid content-center gap-3">
          <div className="grid grid-cols-2 gap-3" data-reveal="stagger">
            {tallerClips.slice(0, 4).map((v) => (
              <figure key={v.src} className="frame relative m-0 aspect-[3/4] overflow-hidden bg-carbon [--chaflan:16px]">
                <VideoLoop src={v.src} label={v.label} />
                <figcaption className="absolute bottom-2 left-2 bg-negro/80 px-2 pb-0.5 text-[14px] font-bold">{v.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function TiendaTeaser() {
  const { products } = usePublic()
  const list = products.filter((p) => p.featured).sort((a, b) => a.featured - b.featured).slice(0, 4)
  return (
    <section className="bg-papel py-[clamp(64px,9vw,120px)]">
      <div className="wrap grid gap-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead eyebrow="Tienda online" title="Los productos de nuestras obras, en la tienda." />
          <Button to="/tienda" tone="dark">Ir a la tienda</Button>
        </div>
        <div data-reveal="stagger" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {list.map((p) => <ProductCard key={p.slug} p={p} i={products.indexOf(p)} />)}
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const root = useRef(null)
  useReveal(root)
  return (
    <div ref={root}>
      <title>gecko · Cartelería, fachadas y gráfica en La Plata</title>
      <meta name="description" content="Estudio y taller de comunicación visual en La Plata: producción gráfica, arquigrafía, fachadas, P.O.P. y retail. Diseño, fabricación e instalación." />
      <Hero />
      <Clientes />
      <Perfiles />
      <Marquee words={['Diseñamos', 'Fabricamos', 'Instalamos', 'Soluciones creativas', 'Ejecutamos tus ideas']} />
      <Servicios />
      <Destacados />
      <TallerTeaser />
      <TiendaTeaser />
      <CtaBand title="¿Tenés un proyecto en mente?" text="Te respondemos con propuesta, plazos y presupuesto." />
    </div>
  )
}
