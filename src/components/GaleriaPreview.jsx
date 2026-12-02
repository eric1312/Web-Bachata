import Reveal from './Reveal.jsx'
import Carrusel from './Carrusel.jsx'
import { ArrowIcon, CameraIcon } from './Icons.jsx'
import { fotos } from '../data/fotos.js'

/** Carrusel de fotos dentro de la página + botón para abrir la galería completa. */
export default function GaleriaPreview() {
  return (
    <section id="galeria" className="section section--dark gprev">
      <div className="container">
        <div className="gprev__head">
          <Reveal as="h2" className="title title--cream">
            Galería <br />
            <span className="title--orange">de fotos</span>
          </Reveal>
          <Reveal as="p" className="gprev__lead" delay={80}>
            El baile y la música de Martin, en imágenes. Deslizá o usá las flechas.
          </Reveal>
        </div>
      </div>

      <Carrusel fotos={fotos} />

      <div className="container">
        <Reveal className="center gprev__more" delay={120}>
          <a className="btn btn--primary gprev__btn" href="#fotos">
            <CameraIcon />
            Ver todas en la galería
            <ArrowIcon />
          </a>
        </Reveal>
      </div>
    </section>
  )
}
