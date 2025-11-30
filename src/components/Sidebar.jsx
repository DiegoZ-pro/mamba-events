import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../assets/styles/sidebar.css'

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const getMenuItems = () => {
    const menuItems = []

    // 🆕 MENÚ PARA CLIENTES - PARTE 4
    if (user?.rol === 'cliente') {
      menuItems.push(
        { path: '/catalogo', icon: '🎉', label: 'Eventos Disponibles' },
        { path: '/mis-entradas', icon: '🎫', label: 'Mis Entradas' },
        { path: '/mi-historial', icon: '📜', label: 'Mi Historial' }
      )
      return menuItems
    }

    // Menú para otros roles (admin, vendedor, guardia)
    if (user?.rol !== 'cliente') {
      menuItems.push({ path: '/dashboard', icon: '📊', label: 'Dashboard' })
    }

    if (user?.rol === 'administrador') {
      menuItems.push({ path: '/eventos', icon: '🎉', label: 'Eventos' })
    }

    if (user?.rol === 'administrador' || user?.rol === 'vendedor') {
      menuItems.push({ path: '/entradas', icon: '🎫', label: 'Entradas' })
    }

    if (user?.rol === 'administrador' || user?.rol === 'guardia') {
      menuItems.push({ path: '/control-acceso', icon: '🔓', label: 'Control Acceso' })
    }

    if (user?.rol === 'administrador') {
      menuItems.push({ path: '/usuarios', icon: '👥', label: 'Usuarios' })
    }

    return menuItems
  }

  const menuItems = getMenuItems()

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="logo">
          <div className="logo-icon">
            <div className="logo-squares">
              <div className="logo-square"></div>
              <div className="logo-square"></div>
              <div className="logo-square"></div>
              <div className="logo-square"></div>
            </div>
          </div>
          <div>
            <h1>MAMBA</h1>
            <p>Sistema de Gestión de Eventos</p>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{user?.nombre?.charAt(0).toUpperCase()}</div>
          <div className="user-details">
            <p className="user-name">{user?.nombre}</p>
            <p className="user-role">{user?.rol}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="logout-btn">
          Cerrar Sesión
        </button>
      </div>
    </div>
  )
}