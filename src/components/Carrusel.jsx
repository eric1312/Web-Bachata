import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronIcon, PauseIcon, PlayIcon } from './Icons.jsx'

const INTERVALO = 4500
const reducido = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Carrusel de fotos: se desliza con el dedo o el mouse (scroll-snap), tiene flechas,
 * avance automático (con botón de pausa) y al tocar una foto se abre en grande.
 * Props: fotos = lista de fotos (ver src/data/fotos.js)
 */
export default function Carrusel({ fotos }) {
  const pista = useRef(null)
  const caja = useRef(null)
  const [activa, setActiva] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(() => !reducido())
  const [pausado, setPausado] = useState(false) // pausa temporal: mouse encima, foco o fuera de pantalla
  const [visible, setVisible] = useState(true)

  const irA = useCallback((i, suave = true) => {
    const p = pista.current
    const el = p?.children[i]
    if (!el) return
    p.scrollTo({
      left: el.offsetLeft - (p.clientWidth - el.clientWidth) / 2,
      behavior: suave && !reducido() ? 'smooth' : 'auto',
    })
  }, [])

  const mover = useCallback(
    (d) => {
      setActiva((a) => {
        const n = (a + d + fotos.length) % fotos.length
        irA(n)
        return n
      })
    },
    [fotos.length, irA]
  )

  // detecta cuál foto está al centro mientras se desliza
  useEffect(() => {
    const p = pista.current
    let raf = 0
    const calcular = () => {
      raf = 0
      const centro = p.scrollLeft + p.clientWidth / 2
      let mejor = 0
      let dist = Infinity
      for (let i = 0; i < p.children.length; i++) {
        const el = p.children[i]
        const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - centro)
        if (d < dist) {
          dist = d
          mejor = i
        }
      }
      setActiva(mejor)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(calcular)
    }
    p.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      p.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  // deja espacio a los costados para que la primera y la última foto también puedan quedar centradas
  useEffect(() => {
    const p = pista.current
    const ajustar = () => {
      const a = p.firstElementChild
      const z = p.lastElementChild
      p.style.paddingLeft = `${Math.max(0, (p.clientWidth - a.clientWidth) / 2)}px`
      p.style.paddingRight = `${Math.max(0, (p.clientWidth - z.clientWidth) / 2)}px`
    }
    ajustar()
    p.addEventListener('load', ajustar, true) // por si cambian las medidas al cargar las imágenes
    const ro = new ResizeObserver(ajustar)
    ro.observe(p)
    irA(0, false)
    return () => {
      ro.disconnect()
      p.removeEventListener('load', ajustar, true)
    }
  }, [irA])

  // solo avanza solo cuando el carrusel se ve en pantalla
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 })
    io.observe(caja.current)
    return () => io.disconnect()
  }, [])

  // avance automático
  useEffect(() => {
    if (!reproduciendo || pausado || !visible) return
    const t = setInterval(() => mover(1), INTERVALO)
    return () => clearInterval(t)
  }, [reproduciendo, pausado, visible, mover])

  const onKey = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      mover(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      mover(-1)
    }
  }

  return (
    <div
      ref={caja}
      className="car"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Fotos de Martin"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
      onTouchStart={() => setPausado(true)}
      onTouchEnd={() => setTimeout(() => setPausado(false), 4000)}
    >
      <ul ref={pista} className="car__pista" onKeyDown={onKey} aria-live={reproduciendo && !pausado ? 'off' : 'polite'}>
        {fotos.map((f, i) => (
          <li
            key={f.id}
            className={`car__slide ${i === activa ? 'is-activa' : ''}`}
            style={{ aspectRatio: `${f.tw} / ${f.th}` }}
            role="group"
            aria-roledescription="foto"
            aria-label={`${i + 1} de ${fotos.length}`}
          >
            <a href={`#fotos/${f.id}`} aria-label={`Ver en grande: ${f.alt}`}>
              <img
                src={f.thumb}
                width={f.tw}
                height={f.th}
                alt={f.alt}
                loading={i < 3 ? 'eager' : 'lazy'}
                decoding="async"
                draggable="false"
                style={{ objectPosition: f.pos }}
              />
            </a>
          </li>
        ))}
      </ul>

      <div className="car__ctrl">
        <button className="car__btn" onClick={() => mover(-1)} aria-label="Foto anterior">
          <ChevronIcon direction="left" size={22} />
        </button>

        <div className="car__info">
          <span className="car__num" aria-hidden="true">
            {activa + 1} / {fotos.length}
          </span>
          <span className="car__barra" aria-hidden="true">
            <i style={{ width: `${((activa + 1) / fotos.length) * 100}%` }} />
          </span>
        </div>

        <button
          className="car__btn"
          onClick={() => setReproduciendo((r) => !r)}
          aria-label={reproduciendo ? 'Pausar avance automático' : 'Reanudar avance automático'}
        >
          {reproduciendo ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button className="car__btn" onClick={() => mover(1)} aria-label="Foto siguiente">
          <ChevronIcon direction="right" size={22} />
        </button>
      </div>
    </div>
  )
}
