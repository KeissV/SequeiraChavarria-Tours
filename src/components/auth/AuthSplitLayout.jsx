import './AuthSplitLayout.css'

// plantilla compartida por Login, Registro y las demás pantallas de
// autenticación: una foto grande de un lado con un mensaje, y del otro el
// formulario que le pasen como "children"
export default function AuthSplitLayout({ image, imageAlt, imageTitle, imageSubtitle, children }) {
  return (
    <div className="auth-split">
      <div className="auth-split__frame">
        <div
          className="auth-split__image"
          style={{ backgroundImage: `url(${image})` }}
          role="img"
          aria-label={imageAlt}
        >
          <div className="auth-split__image-overlay" />
          <div className="auth-split__image-copy">
            <h2>{imageTitle}</h2>
            <p>{imageSubtitle}</p>
          </div>
        </div>

        <div className="auth-split__panel">
          <div className="auth-split__card">{children}</div>
        </div>
      </div>
    </div>
  )
}
