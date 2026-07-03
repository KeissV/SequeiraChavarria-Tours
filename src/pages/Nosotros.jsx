import { Link } from 'react-router-dom'
import historiaGolfito from '../assets/images/nosotros/historia-golfito.jpeg'
import bannerGolfito from '../assets/images/nosotros/banner-golfito.jpg'
import './Nosotros.css'

// página "Nosotros": todo el contenido acá es fijo, no viene de Firestore
export default function Nosotros() {
  return (
    <>
      {/* Nuestra Historia */}
      <section className="section historia">
        <div className="container historia__grid">
          <div className="historia__copy">
            <span className="badge-pill">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2l2.9 6.6 7.1.7-5.3 4.8 1.6 7-6.3-3.7-6.3 3.7 1.6-7L2 9.3l7.1-.7L12 2Z" strokeLinejoin="round" />
              </svg>
              Más de 10 años de experiencia
            </span>
            <h1>Nuestra Historia</h1>
            <p>
              Nacida en el corazón de Golfito, Sequeira Chavarría Tours comenzó como un sueño familiar
              de compartir la belleza inexplorada de nuestro pacífico sur. Como guías locales, nuestra
              conexión con la tierra es profunda, ofreciendo recorridos que no solo muestran paisajes,
              sino que cuentan las historias de nuestra comunidad y su ecosistema único.
            </p>
            <Link to="/tours" className="btn btn-primary">
              Conoce Golfito
            </Link>
          </div>
          <div className="historia__image">
            <img src={historiaGolfito} alt="Guías de Sequeira Chavarría Tours en Golfito" />
          </div>
        </div>
      </section>

      {/* Nuestra Esencia */}
      <section className="section esencia">
        <div className="container">
          <div className="esencia__head">
            <h2>Nuestra Esencia</h2>
            <p>
              Nuestro compromiso es con la preservación de la naturaleza y la excelencia en el servicio
              personalizado.
            </p>
          </div>

          <div className="esencia__grid">
            <div className="esencia-card">
              <span className="esencia-card__icon">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 3c4 3 6 6 6 10a6 6 0 0 1-12 0c0-4 2-7 6-10Z" />
                  <path d="M12 13v6" strokeLinecap="round" />
                </svg>
              </span>
              <h3>Misión</h3>
              <p>
                Ofrecer experiencias turísticas auténticas y personalizadas en la zona de Golfito,
                promoviendo el ecoturismo responsable y la educación ambiental para asegurar que la
                belleza de nuestra región perdure para las futuras generaciones.
              </p>
              <div className="esencia-card__tags">
                <span className="tag">Sostenibilidad</span>
                <span className="tag">Educación</span>
              </div>
            </div>

            <div className="esencia-card esencia-card--dark">
              <span className="esencia-card__icon">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </span>
              <h3>Visión</h3>
              <p>
                Ser reconocidos como los líderes en turismo sostenible en el Pacífico Sur de Costa Rica,
                destacando por nuestra calidad familiar y la profundidad de nuestro conocimiento local.
              </p>
              <div className="esencia-card__tags">
                <span className="tag tag--light">Liderazgo 2026</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Banner */}
      <section className="banner-golfito" style={{ backgroundImage: `url(${bannerGolfito})` }}>
        <div className="banner-golfito__scrim" />
        <div className="container banner-golfito__content">
          <h2>Donde la montaña se encuentra con el mar</h2>
          <p>
            Golfito no es solo un destino, es un santuario de biodiversidad que tenemos el honor de
            llamar hogar.
          </p>
          <span className="banner-golfito__tagline">Explora Golfito con nosotros</span>
        </div>
      </section>

      {/* CTA */}
      <section className="section cta-section-light">
        <div className="container">
          <div className="cta-light">
            <h2>¿Listo para su próxima aventura?</h2>
            <p>
              Déjenos mostrarle Golfito a través de nuestros ojos. Personalizamos cada detalle para que
              su experiencia sea inolvidable.
            </p>
            <div className="cta-light__actions">
              <Link to="/tours" className="btn btn-primary">
                Ver todos los tours
              </Link>
              <Link to="/contacto" className="btn btn-outline">
                Contáctenos ahora
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
