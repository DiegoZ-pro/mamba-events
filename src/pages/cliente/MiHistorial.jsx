import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { clienteService } from '../../services/clienteService'
import Header from '../../components/Header'
import '../../assets/styles/cliente.css'

export default function MiHistorial() {
  const { user } = useAuth()
  const [historial, setHistorial] = useState([])
  const [stats, setStats] = useState({
    totalCompras: 0,
    totalGastado: 0,
    eventosAsistidos: 0,
    generoPreferido: 'N/A'
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      cargarHistorial()
    }
  }, [user])

  const cargarHistorial = async () => {
    setLoading(true)
    const result = await clienteService.getHistorialCompras(user.id)
    if (result.success) {
      setHistorial(result.data)
      setStats(result.stats)
    }
    setLoading(false)
  }

  return (
    <div className="page-container">
      <Header title="Mi Historial" />

      <div className="page-content">
        {/* Estadísticas */}
        <div className="stats-grid-historial">
          <div className="stat-card-historial pink">
            <span className="stat-label">Total Gastado</span>
            <h2 className="stat-value">Bs. {stats.totalGastado.toFixed(2)}</h2>
          </div>

          <div className="stat-card-historial purple">
            <span className="stat-label">Entradas Compradas</span>
            <h2 className="stat-value">{stats.totalCompras}</h2>
          </div>

          <div className="stat-card-historial green">
            <span className="stat-label">Eventos Asistidos</span>
            <h2 className="stat-value">{stats.eventosAsistidos}</h2>
          </div>

          <div className="stat-card-historial cyan">
            <span className="stat-label">Género Preferido</span>
            <h2 className="stat-value-text">{stats.generoPreferido}</h2>
          </div>
        </div>

        {/* Tabla de Historial */}
        <div className="section-card">
          <h3 className="section-title">Historial de Compras</h3>

          {loading ? (
            <div className="loading-state">Cargando historial...</div>
          ) : historial.length === 0 ? (
            <div className="empty-state">No tienes compras registradas</div>
          ) : (
            <div className="table-container">
              <table className="table-historial">
                <thead>
                  <tr>
                    <th>FECHA COMPRA</th>
                    <th>EVENTO</th>
                    <th>FECHA EVENTO</th>
                    <th>TIPO</th>
                    <th>PRECIO</th>
                    <th>ESTADO</th>
                  </tr>
                </thead>
                <tbody>
                  {historial.map(entrada => (
                    <tr key={entrada.id}>
                      <td>
                        {new Date(entrada.fecha_venta).toLocaleDateString('es-BO')}
                      </td>
                      <td>{entrada.eventos?.nombre}</td>
                      <td>
                        {new Date(entrada.eventos?.fecha).toLocaleDateString('es-BO')}
                      </td>
                      <td>
                        <span className={`badge badge-${entrada.tipo.toLowerCase()}`}>
                          {entrada.tipo}
                        </span>
                      </td>
                      <td>Bs. {parseFloat(entrada.precio).toFixed(2)}</td>
                      <td>
                        <span className={`badge badge-${entrada.estado === 'Válido' ? 'valido' : 'usado'}`}>
                          {entrada.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}