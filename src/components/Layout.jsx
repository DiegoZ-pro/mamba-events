import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import '../assets/styles/layout.css'

export default function Layout() {
  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <Outlet />
      </div>
    </div>
  )
}