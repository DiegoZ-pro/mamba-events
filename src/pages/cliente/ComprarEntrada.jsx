import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { eventosService } from '../../services/eventosService'
import { clienteService } from '../../services/clienteService'
import { qrGenerator } from '../../utils/qrGenerator'
import { CheckCircle, Download, Calendar, Clock, Headphones, User, Ticket, Lightbulb } from 'lucide-react'
import Header from '../../components/Header'
import '../../assets/styles/cliente.css'

export default function ComprarEntrada() {
  const { eventoId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  
  const [evento, setEvento] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false)
  const [qrGenerado, setQrGenerado] = useState(null)
  const [entradaComprada, setEntradaComprada] = useState(null)

  const [formData, setFormData] = useState({
    cliente_nombre: user?.nombre || '',
    email: user?.email || '',
    telefono: user?.telefono || '',
    tipo: 'General',
    precio: 0
  })

  useEffect(() => {
    cargarEvento()
  }, [eventoId])

  useEffect(() => {
    // Pre-llenar formulario si hay usuario autenticado
    if (user) {
      setFormData(prev => ({
        ...prev,
        cliente_nombre: user.nombre,
        email: user.email,
        telefono: user.telefono || ''
      }))
    }
  }, [user])

  const cargarEvento = async () => {
    const result = await eventosService.getEventoById(eventoId)
    if (result.success) {
      setEvento(result.data)
      setFormData(prev => ({
        ...prev,
        precio: result.data.precio_general
      }))
    } else {
      setError('Evento no encontrado')
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target

    if (name === 'tipo' && evento) {
      setFormData({
        ...formData,
        tipo: value,
        precio: value === 'VIP' ? evento.precio_vip : evento.precio_general
      })
    } else {
      setFormData({ ...formData, [name]: value })
    }
  }

  const validarFormulario = () => {
    if (!formData.cliente_nombre.trim()) {
      setError('El nombre es obligatorio')
      return false
    }

    if (!formData.email.trim()) {
      setError('El email es obligatorio')
      return false
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      setError('El email no es válido')
      return false
    }

    if (!formData.telefono.trim()) {
      setError('El teléfono es obligatorio')
      return false
    }

    if (formData.telefono.length !== 8) {
      setError('El teléfono debe tener 8 dígitos')
      return false
    }

    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!validarFormulario()) {
      return
    }

    setLoading(true)

    const datosCompra = {
      evento_id: eventoId,
      cliente_nombre: formData.cliente_nombre.trim(),
      tipo: formData.tipo,
      precio: formData.precio
    }

    const result = await clienteService.comprarEntrada(datosCompra, user?.id)

    if (result.success) {
      // Generar QR visual
      const qrResult = await qrGenerator.generateQRDataURL(result.data.codigo_qr)
      if (qrResult.success) {
        setQrGenerado(qrResult.dataURL)
        setEntradaComprada(result.data)
        setMostrarConfirmacion(true)
      }
    } else {
      setError(result.error)
    }

    setLoading(false)
  }

  const handleDescargarQR = () => {
    if (qrGenerado && entradaComprada) {
      qrGenerator.downloadQR(
        qrGenerado,
        `entrada-${entradaComprada.codigo_qr}.png`
      )
    }
  }

  const handleVolver = () => {
    if (user) {
      navigate('/catalogo')
    } else {
      navigate('/catalogo')
    }
  }

  if (!evento) {
    return (
      <div className="page-container">
        <Header title="Comprar Entrada" />
        <div className="page-content">
          <div className="loading-state">Cargando evento...</div>
        </div>
      </div>
    )
  }

  if (mostrarConfirmacion) {
    return (
      <div className="page-container">
        <Header title="¡Compra Exitosa!" />
        <div className="page-content">
          <div className="confirmacion-compra">
            <div className="confirmacion-icono">
              <CheckCircle size={64} strokeWidth={2} />
            </div>
            <h2 className="confirmacion-titulo">¡Tu entrada ha sido comprada!</h2>
            
            <div className="qr-display">
              <img src={qrGenerado} alt="Código QR" className="qr-image-large" />
            </div>

            <div className="entrada-detalles-compra">
              <h3>Detalles de tu Entrada</h3>
              <div className="detalle-item">
                <span className="detalle-label">Evento:</span>
                <span className="detalle-valor">{evento.nombre}</span>
              </div>
              <div className="detalle-item">
                <span className="detalle-label">Fecha:</span>
                <span className="detalle-valor">
                  {new Date(evento.fecha).toLocaleDateString('es-BO')} - {evento.hora}
                </span>
              </div>
              <div className="detalle-item">
                <span className="detalle-label">Cliente:</span>
                <span className="detalle-valor">{entradaComprada.cliente_nombre}</span>
              </div>
              <div className="detalle-item">
                <span className="detalle-label">Tipo:</span>
                <span className={`badge badge-${entradaComprada.tipo.toLowerCase()}`}>
                  {entradaComprada.tipo}
                </span>
              </div>
              <div className="detalle-item">
                <span className="detalle-label">Precio:</span>
                <span className="detalle-valor">Bs. {entradaComprada.precio}</span>
              </div>
              <div className="detalle-item">
                <span className="detalle-label">Código QR:</span>
                <span className="detalle-codigo">{entradaComprada.codigo_qr}</span>
              </div>
            </div>

            <div className="confirmacion-acciones">
              <button className="btn-primary" onClick={handleDescargarQR}>
                <Download size={18} /> Descargar QR
              </button>
              {user && (
                <button className="btn-secondary" onClick={() => navigate('/mis-entradas')}>
                  Ver Mis Entradas
                </button>
              )}
              <button className="btn-secondary" onClick={handleVolver}>
                Volver al Catálogo
              </button>
            </div>

            <div className="confirmacion-nota">
              <p>
                <Lightbulb size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                Guarda este código QR, lo necesitarás para ingresar al evento
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <Header title="Comprar Entrada" />

      <div className="page-content">
        <div className="compra-container">
          {/* Información del Evento */}
          <div className="evento-info-compra">
            <h2>{evento.nombre}</h2>
            <div className="evento-detalles-compra">
              <span className="badge-genero" style={{ background: '#8b5cf6' }}>
                {evento.genero}
              </span>
              <p>
                <Calendar size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                {new Date(evento.fecha).toLocaleDateString('es-BO', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>
              <p>
                <Clock size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                {evento.hora}
              </p>
              <p>
                <Headphones size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                DJ: {evento.dj}
              </p>
            </div>
          </div>

          {/* Formulario de Compra */}
          <div className="formulario-compra">
            <h3>Datos del Comprador</h3>

            {user && (
              <div className="usuario-autenticado-badge">
                <User size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                Comprando como: <strong>{user.nombre}</strong>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nombre Completo *</label>
                <input
                  type="text"
                  name="cliente_nombre"
                  value={formData.cliente_nombre}
                  onChange={handleChange}
                  placeholder="Juan Pérez"
                  required
                  disabled={!!user}
                />
              </div>

              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="juan@email.com"
                  required
                  disabled={!!user}
                />
              </div>

              <div className="form-group">
                <label>Teléfono (8 dígitos) *</label>
                <input
                  type="tel"
                  name="telefono"
                  value={formData.telefono}
                  onChange={handleChange}
                  placeholder="70123456"
                  maxLength="8"
                  required
                />
              </div>

              <div className="form-group">
                <label>Tipo de Entrada *</label>
                <div className="radio-group">
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="tipo"
                      value="General"
                      checked={formData.tipo === 'General'}
                      onChange={handleChange}
                    />
                    <span>General - Bs. {evento.precio_general}</span>
                  </label>
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="tipo"
                      value="VIP"
                      checked={formData.tipo === 'VIP'}
                      onChange={handleChange}
                    />
                    <span>VIP - Bs. {evento.precio_vip}</span>
                  </label>
                </div>
              </div>

              <div className="precio-total">
                <span>Total a Pagar:</span>
                <span className="precio-valor-grande">Bs. {formData.precio}</span>
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="form-acciones">
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Procesando...' : (
                    <>
                      <Ticket size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                      Confirmar Compra
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleVolver}
                  disabled={loading}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}