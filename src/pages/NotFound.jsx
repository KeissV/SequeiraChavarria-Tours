import { Link } from 'react-router-dom'
import './NotFound.css'

// pantalla de error 404, para cualquier ruta que no exista
export default function NotFound() {
  return (
    <section className="not-found">
      <div className="container">
        <span className="eyebrow">Error 404</span>
        <h1>Esta página se perdió en el manglar</h1>
        <p>No encontramos lo que buscás. Volvamos a un lugar conocido.</p>
        <Link to="/" className="btn btn-primary">
          Volver al inicio
        </Link>
      </div>
    </section>
  )
}
