import { useState } from 'react'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase.js'
import PageHeader from '../components/common/PageHeader.jsx'
import playaCacao from '../assets/images/contacto/playa-cacao.jpg'
import './Contacto.css'

const ASUNTOS = ['Información de Tours', 'Reservas', 'Grupos y Eventos', 'Otro']

const initialForm = { nombre: '', correo: '', asunto: ASUNTOS[0], mensaje: '' }

// formulario de "Contáctenos": guarda el mensaje directo en Firestore
// (colección "mensajes"), que después ve el admin en /admin/mensajes
export default function Contacto() {
  const [form, setForm] = useState(initialForm)
  const [status, setStatus] = useState('idle') // idle | sending | sent | error

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    try {
      await addDoc(collection(db, 'mensajes'), {
        ...form,
        leido: false,
        creado: serverTimestamp(),
      })
      setForm(initialForm)
      setStatus('sent')
    } catch (err) {
      console.error('Error al enviar el mensaje:', err)
      setStatus('error')
    }
  }

  return (
    <>
      <PageHeader
        title="Contáctenos"
        subtitle="Estamos aquí para ayudarle a planificar su próxima aventura inolvidable en el Pacífico Sur de Costa Rica. Escríbanos y le responderemos pronto."
      />

      <section className="section contacto">
        <div className="container contacto__grid">
          <form className="contacto__form" onSubmit={handleSubmit}>
            <div className="contacto__row">
              <label className="field">
                Nombre Completo
                <input
                  type="text"
                  name="nombre"
                  required
                  value={form.nombre}
                  onChange={handleChange}
                  placeholder="Ej. Juan Pérez"
                />
              </label>
              <label className="field">
                Correo Electrónico
                <input
                  type="email"
                  name="correo"
                  required
                  value={form.correo}
                  onChange={handleChange}
                  placeholder="ejemplo@correo.com"
                />
              </label>
            </div>

            <label className="field">
              Asunto
              <select name="asunto" className="asunto-select" value={form.asunto} onChange={handleChange}>
                {ASUNTOS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              Mensaje
              <textarea
                name="mensaje"
                required
                rows={5}
                value={form.mensaje}
                onChange={handleChange}
                placeholder="¿En qué podemos ayudarle?"
              />
            </label>

            <button type="submit" className="btn btn-primary contacto__submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Enviando…' : 'Enviar Mensaje'}
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {status === 'sent' && <p className="form-note form-note--ok">¡Gracias! Te contactaremos pronto.</p>}
            {status === 'error' && (
              <p className="form-note form-note--error">
                No se pudo enviar el mensaje. Intentá de nuevo en unos minutos.
              </p>
            )}
          </form>

          <aside className="contacto__side">
            <div className="info-card">
              <div className="info-card__item">
                <span className="info-card__icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z" />
                    <circle cx="12" cy="9" r="2.2" />
                  </svg>
                </span>
                <div>
                  <strong>Ubicación</strong>
                  <p>Golfito, Puntarenas, Costa Rica.</p>
                </div>
              </div>

              <div className="info-card__item">
                <span className="info-card__icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v4a2 2 0 0 1-2 2c-8 0-15-7-15-15a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
                  </svg>
                </span>
                <div>
                  <strong>Teléfono</strong>
                  <p>+506 8888-0000</p>
                </div>
              </div>

              <div className="info-card__item">
                <span className="info-card__icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <path d="M4 6.5l8 6.5 8-6.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <div>
                  <strong>Correo Electrónico</strong>
                  <p>info@sequeirachavarriatours.com</p>
                </div>
              </div>
            </div>

            <div className="lugar-card">
              <img src={playaCacao} alt="Playa Cacao, Golfito" />
              <div className="lugar-card__scrim" />
              <div className="lugar-card__info">
                <span>Somos de</span>
                <strong>Playa Cacao, Golfito</strong>
              </div>
              <span className="lugar-card__pin">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z" />
                  <circle cx="12" cy="9" r="2.2" />
                </svg>
              </span>
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}
