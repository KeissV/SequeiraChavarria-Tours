import './PageHeader.css'

// encabezado simple y reutilizable para páginas internas (como Contáctenos):
// un título grande y, si se le pasan, una etiqueta chica arriba y un subtítulo
export default function PageHeader({ eyebrow, title, subtitle }) {
  return (
    <section className="page-header">
      <div className="container">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </section>
  )
}
