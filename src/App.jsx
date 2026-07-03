import { Routes, Route, useParams } from 'react-router-dom'
import MainLayout from './layouts/MainLayout.jsx'
import Home from './pages/Home.jsx'
import Tours from './pages/Tours.jsx'
import TourDetalle from './pages/TourDetalle.jsx'
import Nosotros from './pages/Nosotros.jsx'
import Contacto from './pages/Contacto.jsx'
import Login from './pages/auth/Login.jsx'
import Registro from './pages/auth/Registro.jsx'
import RecuperarPassword from './pages/auth/RecuperarPassword.jsx'
import CompletarPerfil from './pages/auth/CompletarPerfil.jsx'
import Reservar from './pages/Reservar.jsx'
import Pago from './pages/checkout/Pago.jsx'
import MisReservas from './pages/MisReservas.jsx'
import NotFound from './pages/NotFound.jsx'
import ProtectedRoute from './components/common/ProtectedRoute.jsx'
import AdminRoute from './components/common/AdminRoute.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import AdminReservas from './pages/admin/AdminReservas.jsx'
import AdminReservaDetalle from './pages/admin/AdminReservaDetalle.jsx'
import AdminNuevaReserva from './pages/admin/AdminNuevaReserva.jsx'
import AdminTours from './pages/admin/AdminTours.jsx'
import AdminTourForm from './pages/admin/AdminTourForm.jsx'
import AdminUsuarios from './pages/admin/AdminUsuarios.jsx'
import AdminMensajes from './pages/admin/AdminMensajes.jsx'
import AdminReportes from './pages/admin/AdminReportes.jsx'

// React Router reutiliza la misma instancia de TourDetalle cuando solo
// cambia el :id de la URL (misma ruta), así que su estado (fecha, personas)
// no se reinicia solo al ir de un tour a otro. Forzamos un remontaje real
// con key={id} para que sí arranque de cero cada vez.
function TourDetalleRoute() {
  const { id } = useParams()
  return <TourDetalle key={id} />
}

function App() {
  return (
    <Routes>
      {/* Pantallas de autenticación: sin Navbar/Footer, según el diseño */}
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/recuperar-password" element={<RecuperarPassword />} />
      <Route
        path="/completar-perfil"
        element={
          <ProtectedRoute>
            <CompletarPerfil />
          </ProtectedRoute>
        }
      />

      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/tours" element={<Tours />} />
        <Route path="/tours/:id" element={<TourDetalleRoute />} />
        <Route path="/nosotros" element={<Nosotros />} />
        <Route path="/contacto" element={<Contacto />} />

        {/* A partir de aquí, todo requiere sesión iniciada */}
        <Route
          path="/reservar"
          element={
            <ProtectedRoute>
              <Reservar />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reservar/pago"
          element={
            <ProtectedRoute>
              <Pago />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mis-reservas"
          element={
            <ProtectedRoute>
              <MisReservas />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Panel de administración: layout y navegación totalmente
          independientes del sitio de clientes (sin Navbar/Footer), pero
          protegido por sesión + rol "admin" vía AdminRoute. */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="reservas" element={<AdminReservas />} />
        <Route path="reservas/nueva" element={<AdminNuevaReserva />} />
        <Route path="reservas/:id" element={<AdminReservaDetalle />} />
        <Route path="tours" element={<AdminTours />} />
        <Route path="tours/nuevo" element={<AdminTourForm modo="crear" />} />
        <Route path="tours/:id/editar" element={<AdminTourForm modo="editar" />} />
        <Route path="usuarios" element={<AdminUsuarios />} />
        <Route path="mensajes" element={<AdminMensajes />} />
        <Route path="reportes" element={<AdminReportes />} />
      </Route>
    </Routes>
  )
}

export default App
