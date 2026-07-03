import './Footer.css'

// pie de página del sitio de clientes: se repite en todas las páginas a
// través de MainLayout.jsx
export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <h3>Sequeira Chavarría Tours</h3>
        <p>
          Especialistas en aventuras de eco-turismo en Golfito, Puntarenas. Tu conexión con la
          naturaleza real.
        </p>

        <div className="footer__social">
          <a href="#" aria-label="Facebook">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M14 9h3V6h-3c-1.66 0-3 1.34-3 3v2H9v3h2v6h3v-6h3l1-3h-4V9c0-.55.45-1 1-1z" />
            </svg>
          </a>
          <a href="#" aria-label="Instagram">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" stroke="none" />
            </svg>
          </a>
        </div>

        <div className="footer__bottom">
          <span>© {year} Sequeira Chavarría Tours. Todos los derechos reservados.</span>
          <nav>
            <a href="#">Privacidad</a>
            <a href="#">Términos</a>
            <a href="#">Soporte</a>
          </nav>
        </div>
      </div>
    </footer>
  )
}
