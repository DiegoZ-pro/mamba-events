import { useState, useEffect } from 'react'
import Header from '../../components/Header'
import { eventosService } from '../../services/eventosService'
import { Calendar, Clock, Headphones, Edit, Trash2 } from 'lucide-react'
import '../../assets/styles/eventos.css'

export default function GestionEventos() {
  const [eventos, setEventos] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingEvento, setEditingEvento] = useState(null)
  const [formData, setFormData] = useState({
    nombre: '',
    genero: '',
    fecha: '',
    hora: '',
    dj: '',
    capacidad_maxima: '',
    precio_general: '',
    precio_vip: ''
  })
  const [eventosStats, setEventosStats] = useState({})

  useEffect(() => {
    loadEventos()
  }, [])

  const loadEventos = async () => {
    setLoading(true)
    const result = await eventosService.getEventos()
    if (result.success) {
      setEventos(result.data)
      // Cargar estadísticas para cada evento
      loadAllStats(result.data)
    }
    setLoading(false)
  }

  const loadAllStats = async (eventos) => {
    const stats = {}
    for (const evento of eventos) {
      const result = await eventosService.getEventoStats(evento.id)
      if (result.success) {
        stats[evento.id] = result.stats
      }
    }
    setEventosStats(stats)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const eventoData = {
      ...formData,
      capacidad_maxima: parseInt(formData.capacidad_maxima),
      precio_general: parseFloat(formData.precio_general),
      precio_vip: parseFloat(formData.precio_vip)
    }

    let result
    if (editingEvento) {
      result = await eventosService.updateEvento(editingEvento.id, eventoData)
    } else {
      result = await eventosService.createEvento(eventoData)
    }

    if (result.success) {
      alert(editingEvento ? 'Evento actualizado exitosamente' : 'Evento creado exitosamente')
      resetForm()
      loadEventos()
    } else {
      alert('Error: ' + result.error)
    }
  }

  const handleEdit = (evento) => {
    setEditingEvento(evento)
    setFormData({
      nombre: evento.nombre,
      genero: evento.genero,
      fecha: evento.fecha,
      hora: evento.hora,
      dj: evento.dj,
      capacidad_maxima: evento.capacidad_maxima.toString(),
      precio_general: evento.precio_general.toString(),
      precio_vip: evento.precio_vip.toString()
    })
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Estás seguro de eliminar este evento?')) return

    const result = await eventosService.deleteEvento(id)
    if (result.success) {
      alert('Evento eliminado exitosamente')
      loadEventos()
    } else {
      alert('Error: ' + result.error)
    }
  }

  const resetForm = () => {
    setFormData({
      nombre: '',
      genero: '',
      fecha: '',
      hora: '',
      dj: '',
      capacidad_maxima: '',
      precio_general: '',
      precio_vip: ''
    })
    setEditingEvento(null)
    setShowForm(false)
  }

  const calculateProgress = (eventoId, capacidad) => {
    const stats = eventosStats[eventoId]
    if (!stats) return 0
    return Math.min((stats.totalVendidas / capacidad) * 100, 100)
  }

  if (loading) {
    return (
      <div className="page-container">
        <Header title="Gestión de Eventos" />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Cargando eventos...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <Header title="Gestión de Eventos" />
      <div className="page-content">
        <div className="page-header">
          <button
            className="btn-nuevo-evento"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? '← Cancelar' : '+ Nuevo Evento'}
          </button>
        </div>

        {showForm && (
          <div className="evento-form-card">
            <h3 className="form-title">
              {editingEvento ? 'Editar Evento' : 'Nuevo Evento'}
            </h3>
            <form onSubmit={handleSubmit} className="evento-form">
              <div className="form-row">
                <div className="form-group">
                  <input
                    type="text"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleInputChange}
                    placeholder="Nombre del evento"
                    required
                  />
                </div>
                <div className="form-group">
                  <input
                    type="text"
                    name="genero"
                    value={formData.genero}
                    onChange={handleInputChange}
                    placeholder="Género musical"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <input
                    type="date"
                    name="fecha"
                    value={formData.fecha}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <input
                    type="time"
                    name="hora"
                    value={formData.hora}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <input
                    type="text"
                    name="dj"
                    value={formData.dj}
                    onChange={handleInputChange}
                    placeholder="DJ o Artista"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <input
                    type="number"
                    name="capacidad_maxima"
                    value={formData.capacidad_maxima}
                    onChange={handleInputChange}
                    placeholder="Capacidad máxima"
                    required
                  />
                </div>
                <div className="form-group">
                  <input
                    type="number"
                    step="0.01"
                    name="precio_general"
                    value={formData.precio_general}
                    onChange={handleInputChange}
                    placeholder="Precio General (Bs.)"
                    required
                  />
                </div>
                <div className="form-group">
                  <input
                    type="number"
                    step="0.01"
                    name="precio_vip"
                    value={formData.precio_vip}
                    onChange={handleInputChange}
                    placeholder="Precio VIP (Bs.)"
                    required
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-guardar">
                  {editingEvento ? 'Actualizar' : 'Guardar'}
                </button>
                <button type="button" className="btn-cancelar" onClick={resetForm}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="eventos-grid">
          {eventos.length === 0 ? (
            <div className="empty-state">
              <p>No hay eventos creados. ¡Crea tu primer evento!</p>
            </div>
          ) : (
            eventos.map((evento) => {
              const stats = eventosStats[evento.id] || { totalVendidas: 0 }
              const progress = calculateProgress(evento.id, evento.capacidad_maxima)

              return (
                <div key={evento.id} className="evento-card-vertical">
                  <div className="card-header">
                    <span className="evento-genero-badge">{evento.genero}</span>
                    <h3 className="evento-titulo">{evento.nombre}</h3>
                  </div>

                  <div className="card-body">
                    <div className="evento-detail">
                      <span className="detail-icon">
                        <Calendar size={18} />
                      </span>
                      <span className="detail-text">
                        {new Date(evento.fecha + 'T00:00:00').toLocaleDateString('es-BO', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric'
                        })}
                      </span>
                    </div>

                    <div className="evento-detail">
                      <span className="detail-icon">
                        <Clock size={18} />
                      </span>
                      <span className="detail-text">{evento.hora}</span>
                    </div>

                    <div className="evento-detail">
                      <span className="detail-icon">
                        <Headphones size={18} />
                      </span>
                      <span className="detail-text">{evento.dj}</span>
                    </div>

                    <div className="precios-container">
                      <div className="precio-box">
                        <div className="precio-label">General</div>
                        <div className="precio-valor">Bs. {evento.precio_general}</div>
                      </div>
                      <div className="precio-box">
                        <div className="precio-label">VIP</div>
                        <div className="precio-valor">Bs. {evento.precio_vip}</div>
                      </div>
                    </div>

                    <div className="capacidad-info">
                      <div className="capacidad-text">
                        {stats.totalVendidas} de {evento.capacidad_maxima} disponibles
                      </div>
                      <div className="capacidad-porcentaje">{progress.toFixed(1)}%</div>
                    </div>

                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="card-actions">
                    <button
                      className="btn-card-action btn-editar"
                      onClick={() => handleEdit(evento)}
                    >
                      <Edit size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Editar
                    </button>
                    <button
                      className="btn-card-action btn-eliminar"
                      onClick={() => handleDelete(evento.id)}
                    >
                      <Trash2 size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Eliminar
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}