import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../assets/styles/global.css'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Cargando...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.rol)) {
    return (
      <div className="unauthorized-container">
        <h2>⛔ Acceso No Autorizado</h2>
        <p>No tienes permisos para acceder a esta página</p>
        <p className="unauthorized-role">Tu rol actual: <strong>{user.rol}</strong></p>
      </div>
    )
  }

  return children
}