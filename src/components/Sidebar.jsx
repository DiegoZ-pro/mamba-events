import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BarChart3, Calendar, Ticket, History, Lock, Users } from 'lucide-react'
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

    // 🎯 Menú ESPECÍFICO para CLIENTE
    if (user?.rol === 'cliente') {
      menuItems.push(
        { path: '/catalogo', icon: Calendar, label: 'Eventos' },
        { path: '/mis-entradas', icon: Ticket, label: 'Mis Entradas' },
        { path: '/mi-historial', icon: History, label: 'Mi Historial' }
      )
      return menuItems
    }

    // 🎯 Menú para ADMINISTRADOR
    if (user?.rol === 'administrador') {
      menuItems.push(
        { path: '/dashboard', icon: BarChart3, label: 'Dashboard' },
        { path: '/eventos', icon: Calendar, label: 'Eventos' },
        { path: '/entradas', icon: Ticket, label: 'Entradas' },
        { path: '/control-acceso', icon: Lock, label: 'Control Acceso' },
        { path: '/usuarios', icon: Users, label: 'Usuarios' }
      )
      return menuItems
    }

    // 🎯 Menú para VENDEDOR
    if (user?.rol === 'vendedor') {
      menuItems.push(
        { path: '/dashboard', icon: BarChart3, label: 'Dashboard' },
        { path: '/catalogo', icon: Calendar, label: 'Eventos' },
        { path: '/entradas', icon: Ticket, label: 'Entradas' }
      )
      return menuItems
    }

    // 🎯 Menú para GUARDIA
    if (user?.rol === 'guardia') {
      menuItems.push(
        { path: '/dashboard', icon: BarChart3, label: 'Dashboard' },
        { path: '/catalogo', icon: Calendar, label: 'Eventos' },
        { path: '/control-acceso', icon: Lock, label: 'Control Acceso' }
      )
      return menuItems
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
        {menuItems.map((item) => {
          const IconComponent = item.icon
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span className="nav-icon">
                <IconComponent size={20} />
              </span>
              <span className="nav-label">{item.label}</span>
            </Link>
          )
        })}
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