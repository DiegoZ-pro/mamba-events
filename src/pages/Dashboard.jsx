import Header from '../components/Header'
import '../assets/styles/dashboard.css'

export default function Dashboard() {
  return (
    <div className="page-container">
      <Header title="Dashboard" />
      <div className="page-content">
        <div className="stats-grid">
          <div className="stat-card pink">
            <div className="stat-header">
              <span className="stat-label">Ingresos Totales</span>
              <span className="stat-icon">📈</span>
            </div>
            <h2 className="stat-value">Bs. 370</h2>
          </div>

          <div className="stat-card purple">
            <div className="stat-header">
              <span className="stat-label">Eventos Próximos</span>
              <span className="stat-icon">📅</span>
            </div>
            <h2 className="stat-value">0</h2>
          </div>

          <div className="stat-card blue">
            <div className="stat-header">
              <span className="stat-label">Entradas Vendidas</span>
              <span className="stat-icon">🎫</span>
            </div>
            <h2 className="stat-value">5</h2>
          </div>

          <div className="stat-card cyan">
            <div className="stat-header">
              <span className="stat-label">Asistentes Hoy</span>
              <span className="stat-icon">👥</span>
            </div>
            <h2 className="stat-value">1</h2>
          </div>
        </div>

        <div className="section-card">
          <h3 className="section-title">Próximos Eventos</h3>
          <div className="empty-state">
            <p>No hay eventos próximos programados</p>
          </div>
        </div>
      </div>
    </div>
  )
}