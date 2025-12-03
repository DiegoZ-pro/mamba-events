import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { eventosService } from '../../services/eventosService'
import { entradasService } from '../../services/entradasService'
import { qrGenerator } from '../../utils/qrGenerator'
import { Download, X } from 'lucide-react'
import Header from '../../components/Header'
import '../../assets/styles/entradas.css'

export default function VentaEntrada() {
  const { user } = useAuth()
  const [eventos, setEventos] = useState([])
  const [entradas, setEntradas] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Estado para mostrar QR generado
  const [qrGenerado, setQrGenerado] = useState(null)
  const [entradaVendida, setEntradaVendida] = useState(null)

  // Filtros
  const [filtroEvento, setFiltroEvento] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')

  // Formulario de nueva entrada
  const [formData, setFormData] = useState({
    evento_id: '',
    cliente_nombre: '',
    tipo: 'General',
    precio: 0
  })

  useEffect(() => {
    cargarDatos()
  }, [user])

  const cargarDatos = async () => {
    setLoading(true)

    // Cargar eventos disponibles
    const eventosResult = await eventosService.getEventos()
    if (eventosResult.success) {
      setEventos(eventosResult.data)
    }

    // Cargar entradas según el rol
    let entradasResult
    if (user.rol === 'administrador') {
      entradasResult = await entradasService.getEntradas()
    } else if (user.rol === 'vendedor') {
      entradasResult = await entradasService.getEntradasByVendedor(user.id)
    }

    if (entradasResult.success) {
      setEntradas(entradasResult.data)
    }

    setLoading(false)
  }

  const handleChange = (e) => {
    const { name, value } = e.target

    if (name === 'evento_id') {
      const eventoSeleccionado = eventos.find(ev => ev.id === value)
      setFormData({
        ...formData,
        evento_id: value,
        precio: eventoSeleccionado ? 
          (formData.tipo === 'VIP' ? eventoSeleccionado.precio_vip : eventoSeleccionado.precio_general) 
          : 0
      })
    } else if (name === 'tipo') {
      const eventoSeleccionado = eventos.find(ev => ev.id === formData.evento_id)
      setFormData({
        ...formData,
        tipo: value,
        precio: eventoSeleccionado ? 
          (value === 'VIP' ? eventoSeleccionado.precio_vip : eventoSeleccionado.precio_general) 
          : 0
      })
    } else {
      setFormData({ ...formData, [name]: value })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setQrGenerado(null)

    if (!formData.evento_id || !formData.cliente_nombre.trim()) {
      setError('Por favor completa todos los campos')
      return
    }

    setLoading(true)

    const codigoQR = entradasService.generateQRCode()

    const nuevaEntrada = {
      codigo_qr: codigoQR,
      evento_id: formData.evento_id,
      cliente_nombre: formData.cliente_nombre.trim(),
      tipo: formData.tipo,
      precio: formData.precio,
      estado: 'Válido',
      vendido_por: user.id
    }

    const result = await entradasService.createEntrada(nuevaEntrada)

    if (result.success) {
      // Generar QR visual
      const qrResult = await qrGenerator.generateQRDataURL(codigoQR)
      if (qrResult.success) {
        setQrGenerado(qrResult.dataURL)
        setEntradaVendida({
          ...result.data,
          evento: eventos.find(e => e.id === formData.evento_id)
        })
      }

      setSuccess(`¡Entrada vendida exitosamente!`)
      setFormData({
        evento_id: '',
        cliente_nombre: '',
        tipo: 'General',
        precio: 0
      })
      await cargarDatos()
    } else {
      setError(result.error)
    }

    setLoading(false)
  }

  const handleDescargarQR = () => {
    if (qrGenerado && entradaVendida) {
      qrGenerator.downloadQR(
        qrGenerado, 
        `entrada-${entradaVendida.codigo_qr}.png`
      )
    }
  }

  const handleCerrarModal = () => {
    setQrGenerado(null)
    setEntradaVendida(null)
    setSuccess('')
  }

  // Filtrar entradas
  const entradasFiltradas = entradas.filter(entrada => {
    const matchEvento = !filtroEvento || entrada.evento_id === filtroEvento
    const matchEstado = !filtroEstado || entrada.estado === filtroEstado
    return matchEvento && matchEstado
  })

  return (
    <div className="page-container">
      <Header title="Venta de Entradas" />

      <div className="page-content">
        {/* Modal de QR Generado */}
        {qrGenerado && entradaVendida && (
          <div className="modal-overlay" onClick={handleCerrarModal}>
            <div className="modal-qr" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={handleCerrarModal}>
                <X size={24} />
              </button>
              
              <h2 className="modal-title">¡Entrada Vendida Exitosamente!</h2>
              
              <div className="qr-container">
                <img src={qrGenerado} alt="Código QR" className="qr-image" />
              </div>

              <div className="entrada-detalles">
                <p><strong>Evento:</strong> {entradaVendida.evento?.nombre}</p>
                <p><strong>Cliente:</strong> {entradaVendida.cliente_nombre}</p>
                <p><strong>Tipo:</strong> {entradaVendida.tipo}</p>
                <p><strong>Precio:</strong> Bs. {entradaVendida.precio}</p>
                <p className="codigo-qr-text"><strong>Código:</strong> {entradaVendida.codigo_qr}</p>
              </div>

              <div className="modal-actions">
                <button className="btn-primary" onClick={handleDescargarQR}>
                  <Download size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                  Descargar QR
                </button>
                <button className="btn-secondary" onClick={handleCerrarModal}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Formulario de Nueva Entrada */}
        <div className="section-card">
          <h3 className="section-title">Nueva Entrada</h3>

          <form onSubmit={handleSubmit} className="form-venta">
            <div className="form-row">
              <div className="form-group">
                <label>Seleccionar Evento</label>
                <select
                  name="evento_id"
                  value={formData.evento_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">-- Selecciona un evento --</option>
                  {eventos.map(evento => (
                    <option key={evento.id} value={evento.id}>
                      {evento.nombre} - {new Date(evento.fecha).toLocaleDateString('es-BO')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Nombre del Cliente</label>
                <input
                  type="text"
                  name="cliente_nombre"
                  value={formData.cliente_nombre}
                  onChange={handleChange}
                  placeholder="Ej: Juan Pérez"
                  required
                />
              </div>

              <div className="form-group">
                <label>Tipo de Entrada</label>
                <select
                  name="tipo"
                  value={formData.tipo}
                  onChange={handleChange}
                  required
                >
                  <option value="General">General</option>
                  <option value="VIP">VIP</option>
                </select>
              </div>
            </div>

            {formData.precio > 0 && (
              <div className="precio-display">
                <strong>Precio:</strong> Bs. {formData.precio.toFixed(2)}
              </div>
            )}

            {error && <div className="error-message">{error}</div>}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Procesando...' : 'Vender Entrada'}
            </button>
          </form>
        </div>

        {/* Tabla de Entradas Vendidas */}
        <div className="section-card">
          <div className="section-header">
            <h3 className="section-title">Entradas Vendidas</h3>
            
            <div className="filtros">
              <select
                value={filtroEvento}
                onChange={(e) => setFiltroEvento(e.target.value)}
                className="filtro-select"
              >
                <option value="">Todos los eventos</option>
                {eventos.map(evento => (
                  <option key={evento.id} value={evento.id}>
                    {evento.nombre}
                  </option>
                ))}
              </select>

              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="filtro-select"
              >
                <option value="">Todos los estados</option>
                <option value="Válido">Válido</option>
                <option value="Usado">Usado</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading-state">Cargando entradas...</div>
          ) : entradasFiltradas.length === 0 ? (
            <div className="empty-state">No hay entradas vendidas</div>
          ) : (
            <div className="table-container">
              <table className="table-entradas">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>EVENTO</th>
                    <th>CLIENTE</th>
                    <th>TIPO</th>
                    <th>PRECIO</th>
                    <th>CÓDIGO QR</th>
                    <th>ESTADO</th>
                  </tr>
                </thead>
                <tbody>
                  {entradasFiltradas.map((entrada, index) => (
                    <tr key={entrada.id}>
                      <td>TK{String(index + 1).padStart(3, '0')}</td>
                      <td>{entrada.eventos?.nombre || 'N/A'}</td>
                      <td>{entrada.cliente_nombre}</td>
                      <td>
                        <span className={`badge badge-${entrada.tipo.toLowerCase()}`}>
                          {entrada.tipo}
                        </span>
                      </td>
                      <td>Bs. {parseFloat(entrada.precio).toFixed(2)}</td>
                      <td className="codigo-qr">{entrada.codigo_qr}</td>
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