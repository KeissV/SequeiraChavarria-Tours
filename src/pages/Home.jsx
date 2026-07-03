import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import TourCard from '../components/tours/TourCard.jsx'
import { useTours } from '../context/ToursContext.jsx'
import { limpiarBorrador } from '../utils/reservaDraft.js'
import homeHero from '../assets/images/home/home-hero.jpg'
import './Home.css'

const reasons = [
  {
    title: 'Anfitriones Locales',
    text: 'Guías nacidos y criados en Golfito, que conocen cada rincón y su historia.',
    icon: (
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="8" r="3.2" />
        <path d="M5 20c1.5-4 4-6 7-6s5.5 2 7 6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Eco-Sostenible',
    text: 'Operamos con prácticas responsables para proteger la vida silvestre y su hábitat.',
    icon: (
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 3c4 3 6 6 6 10a6 6 0 0 1-12 0c0-4 2-7 6-10Z" />
        <path d="M12 13v6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Máxima Seguridad',
    text: 'Equipos certificados y protocolos claros en cada aventura que ofrecemos.',
    icon: (
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z" />
        <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
]

// página de inicio del sitio: banner grande, los primeros 4 tours activos
// (sin contar promociones), y las secciones de "por qué elegirnos" y "CTA"
export default function Home() {
  const { tours } = useTours()
  const toursActivos = tours.filter((t) => t.activo !== false && !t.promocion).slice(0, 4)

  // si vuelve al inicio, ahí sí se reinicia cualquier reserva a medio hacer
  useEffect(() => {
    limpiarBorrador()
  }, [])

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div
          className="hero__bg"
          style={{ backgroundImage: `url(${homeHero})` }}
          role="img"
          aria-label="Vista aérea de la costa de Golfito, Puntarenas"
        />
        <div className="hero__scrim" />
        <div className="container hero__content">
          <h1>
            Explora la <span className="gradient-text">Magia de Golfito</span>, Puntarenas
          </h1>
          <p>
            Descubre paraísos escondidos, vida silvestre vibrante y experimenta las emociones de la
            naturaleza del Pacífico Sur costarricense con guías que aman su tierra.
          </p>
        </div>
      </section>

      {/* Tours */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Nuestros Tours</h2>
              <p>Vive experiencias inolvidables conectando con la naturaleza.</p>
            </div>
            <Link to="/tours" className="btn btn-outline btn-sm">
              Ver todos los tours
            </Link>
          </div>

          <div className="tours-grid">
            {toursActivos.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        </div>
      </section>

      {/* Por qué elegirnos */}
      <section className="section why">
        <div className="container">
          <div className="why__head">
            <h2>¿Por qué elegirnos?</h2>
            <p>Comprometidos con la excelencia y la sostenibilidad de cada aventura en nuestro Golfito.</p>
          </div>

          <div className="why__grid">
            {reasons.map((reason) => (
              <div className="why__item" key={reason.title}>
                <span className="why__icon">{reason.icon}</span>
                <h3>{reason.title}</h3>
                <p>{reason.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section cta-section">
        <div className="container">
          <div className="cta">
            <h2>¿Listo para tu próxima aventura?</h2>
            <p>
              Reservemos y aseguremos tu lugar en Puntarenas, en grupos pequeños para garantizar que tu
              experiencia sea auténtica y personal.
            </p>
            <div className="cta__actions">
              <Link to="/tours" className="btn btn-white">
                Reservar Ahora
              </Link>
              <Link to="/contacto" className="btn btn-outline-light">
                Contactar
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
