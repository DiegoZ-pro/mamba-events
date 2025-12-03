import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { clienteService } from '../../services/clienteService'
import { Calendar, Clock, Headphones, Ticket, X } from 'lucide-react'
import Header from '../../components/Header'
import '../../assets/styles/cliente.css'

export default function CatalogoEventos() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [eventos, setEventos] = useState([])
  const [filtroGenero, setFiltroGenero] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    cargarEventos()
  }, [])

  const cargarEventos = async () => {
    setLoading(true)
    const result = await clienteService.getEventosPublicos()
    if (result.success) {
      setEventos(result.data)
    }
    setLoading(false)
  }

  const eventosFiltrados = eventos.filter(evento => {
    const matchGenero = !filtroGenero || evento.genero === filtroGenero
    return matchGenero
  })

  const generosUnicos = [...new Set(eventos.map(e => e.genero))]

  const handleComprar = (eventoId) => {
    navigate(`/comprar/${eventoId}`)
  }

  const getColorGenero = (genero) => {
    const colores = {
      'Reggaeton': '#ff6b9d',
      'Electrónica': '#8b5cf6',
      'Salsa': '#f59e0b',
      'Latino': '#10b981',
      'Rock': '#ef4444',
      'Pop': '#ec4899'
    }
    return colores[genero] || '#00ff88'
  }

  return (
    <div className="page-container">
      <Header title="Eventos Disponibles" />

      <div className="page-content">
        {/* Filtros */}
        <div className="filtros-eventos">
          <button
            className={`filtro-btn ${!filtroGenero ? 'active' : ''}`}
            onClick={() => setFiltroGenero('')}
          >
            Todos
          </button>
          {generosUnicos.map(genero => (
            <button
              key={genero}
              className={`filtro-btn ${filtroGenero === genero ? 'active' : ''}`}
              onClick={() => setFiltroGenero(genero)}
              style={{
                '--genero-color': getColorGenero(genero)
              }}
            >
              {genero}
            </button>
          ))}
        </div>

        {/* Grid de Eventos */}
        {loading ? (
          <div className="loading-state">Cargando eventos...</div>
        ) : eventosFiltrados.length === 0 ? (
          <div className="empty-state">No hay eventos disponibles</div>
        ) : (
          <div className="eventos-grid">
            {eventosFiltrados.map(evento => (
              <div key={evento.id} className="evento-card">
                <div 
                  className="evento-header"
                  style={{
                    background: `linear-gradient(135deg, ${getColorGenero(evento.genero)}22 0%, #1a1a1a 100%)`
                  }}
                >
                  <span 
                    className="evento-genero"
                    style={{ background: getColorGenero(evento.genero) }}
                  >
                    {evento.genero}
                  </span>
                  <h3 className="evento-nombre">{evento.nombre}</h3>
                </div>

                <div className="evento-body">
                  <div className="evento-info">
                    <div className="info-item">
                      <span className="info-icon">
                        <Calendar size={18} />
                      </span>
                      <span>{new Date(evento.fecha).toLocaleDateString('es-BO', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric'
                      })}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">
                        <Clock size={18} />
                      </span>
                      <span>{evento.hora}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">
                        <Headphones size={18} />
                      </span>
                      <span>{evento.dj}</span>
                    </div>
                  </div>

                  <div className="evento-precios">
                    <div className="precio-item">
                      <span className="precio-label">General</span>
                      <span className="precio-valor">Bs. {evento.precio_general}</span>
                    </div>
                    <div className="precio-item">
                      <span className="precio-label">VIP</span>
                      <span className="precio-valor">Bs. {evento.precio_vip}</span>
                    </div>
                  </div>

                  <div className="evento-disponibilidad">
                    <div className="disponibilidad-info">
                      <span className="disponibilidad-texto">
                        {evento.disponibles > 0 
                          ? `${evento.disponibles} de ${evento.capacidad_maxima} disponibles`
                          : 'AGOTADO'}
                      </span>
                      <span className="disponibilidad-porcentaje">
                        {evento.porcentaje_ocupacion}%
                      </span>
                    </div>
                    <div className="disponibilidad-barra">
                      <div 
                        className="disponibilidad-fill"
                        style={{ width: `${evento.porcentaje_ocupacion}%` }}
                      ></div>
                    </div>
                  </div>

                  <button
                    className="btn-comprar"
                    onClick={() => handleComprar(evento.id)}
                    disabled={evento.disponibles <= 0}
                  >
                    {evento.disponibles > 0 ? (
                      <>
                        <Ticket size={18} /> Comprar Entrada
                      </>
                    ) : (
                      <>
                        <X size={18} /> Agotado
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}