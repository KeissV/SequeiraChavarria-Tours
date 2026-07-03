import { Outlet } from 'react-router-dom'
import Navbar from '../components/common/Navbar.jsx'
import Footer from '../components/common/Footer.jsx'

// esqueleto de las páginas del sitio de clientes: navbar arriba, footer
// abajo, y en el medio la página que corresponda según la ruta (Outlet)
export default function MainLayout() {
  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
