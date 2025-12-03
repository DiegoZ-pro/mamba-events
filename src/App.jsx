import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/Dashboard'
import GestionEventos from './pages/eventos/GestionEventos'
import VentaEntrada from './pages/entradas/VentaEntrada'
import EscanearQR from './pages/control-acceso/EscanearQR'
import GestionUsuarios from './pages/usuarios/GestionUsuarios'

// Importaciones de cliente
import CatalogoEventos from './pages/cliente/CatalogoEventos'
import ComprarEntrada from './pages/cliente/ComprarEntrada'
import MisEntradas from './pages/cliente/MisEntradas'
import MiHistorial from './pages/cliente/MiHistorial'

import './assets/styles/global.css'
import { useAuth } from './context/AuthContext'

// ⭐ Componente INLINE para redirigir según el rol (NO es un archivo separado)
function RoleBasedRedirect() {
  const { user } = useAuth()
  
  if (!user) return <Navigate to="/login" replace />
  
  // Redirigir según el rol del usuario
  switch (user.rol) {
    case 'administrador':
      return <Navigate to="/dashboard" replace />
    case 'vendedor':
      return <Navigate to="/entradas" replace />
    case 'guardia':
      return <Navigate to="/control-acceso" replace />
    case 'cliente':
      return <Navigate to="/mi-historial" replace />
    default:
      return <Navigate to="/dashboard" replace />
  }
}

function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true
      }}
    >
      <AuthProvider>
        <Routes>
          {/* Rutas públicas */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* Ruta pública de compra (sin sidebar) */}
          <Route path="/comprar/:eventoId" element={<ComprarEntrada />} />

          {/* Rutas protegidas CON Layout y Sidebar */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            {/* Dashboard - Admin, Vendedor y Guardia (NO clientes) */}
            <Route
              path="dashboard"
              element={
                <ProtectedRoute allowedRoles={['administrador', 'vendedor', 'guardia']}>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            {/* Eventos - Solo administrador */}
            <Route
              path="eventos"
              element={
                <ProtectedRoute allowedRoles={['administrador']}>
                  <GestionEventos />
                </ProtectedRoute>
              }
            />

            {/* Entradas - Administrador y Vendedor */}
            <Route
              path="entradas"
              element={
                <ProtectedRoute allowedRoles={['administrador', 'vendedor']}>
                  <VentaEntrada />
                </ProtectedRoute>
              }
            />

            {/* Control Acceso - Administrador y Guardia */}
            <Route
              path="control-acceso"
              element={
                <ProtectedRoute allowedRoles={['administrador', 'guardia']}>
                  <EscanearQR />
                </ProtectedRoute>
              }
            />

            {/* Usuarios - Solo administrador */}
            <Route
              path="usuarios"
              element={
                <ProtectedRoute allowedRoles={['administrador']}>
                  <GestionUsuarios />
                </ProtectedRoute>
              }
            />

            {/* Catálogo - Todos los roles autenticados */}
            <Route
              path="catalogo"
              element={
                <ProtectedRoute allowedRoles={['administrador', 'vendedor', 'guardia', 'cliente']}>
                  <CatalogoEventos />
                </ProtectedRoute>
              }
            />

            {/* Rutas de Cliente - Solo clientes autenticados */}
            <Route
              path="mis-entradas"
              element={
                <ProtectedRoute allowedRoles={['cliente']}>
                  <MisEntradas />
                </ProtectedRoute>
              }
            />

            <Route
              path="mi-historial"
              element={
                <ProtectedRoute allowedRoles={['cliente']}>
                  <MiHistorial />
                </ProtectedRoute>
              }
            />

            {/* ⭐ Ruta índice - Usa el componente RoleBasedRedirect */}
            <Route index element={<RoleBasedRedirect />} />
          </Route>

          {/* Redirección por defecto */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App