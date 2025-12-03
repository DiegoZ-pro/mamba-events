import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { clienteService } from '../../services/clienteService'
import { qrGenerator } from '../../utils/qrGenerator'
import { Calendar, Clock, Headphones, DollarSign, Eye, Download, X } from 'lucide-react'
import Header from '../../components/Header'
import '../../assets/styles/cliente.css'

export default function MisEntradas() {
  const { user } = useAuth()
  const [entradas, setEntradas] = useState([])
  const [filtro, setFiltro] = useState('todos') // todos, proximos, pasados
  const [loading, setLoading] = useState(true)
  const [qrSeleccionado, setQrSeleccionado] = useState(null)

  useEffect(() => {
    if (user) {
      cargarEntradas()
    }
  }, [user])

  const cargarEntradas = async () => {
    setLoading(true)
    const result = await clienteService.getMisEntradas(user.id)
    if (result.success) {
      setEntradas(result.data)
    }
    setLoading(false)
  }

  const entradasFiltradas = entradas.filter(entrada => {
    const fechaEvento = new Date(entrada.eventos?.fecha)
    const hoy = new Date()
    hoy.setHours(0, 0, 0, 0)

    if (filtro === 'proximos') {
      return fechaEvento >= hoy
    } else if (filtro === 'pasados') {
      return fechaEvento < hoy
    }
    return true // todos
  })

  const handleDescargarQR = async (entrada) => {
    const qrResult = await qrGenerator.generateQRDataURL(entrada.codigo_qr)
    if (qrResult.success) {
      qrGenerator.downloadQR(
        qrResult.dataURL,
        `entrada-${entrada.codigo_qr}.png`
      )
    }
  }

  const handleVerQR = async (entrada) => {
    const qrResult = await qrGenerator.generateQRDataURL(entrada.codigo_qr)
    if (qrResult.success) {
      setQrSeleccionado({
        dataURL: qrResult.dataURL,
        entrada: entrada
      })
    }
  }

  return (
    <div className="page-container">
      <Header title="Mis Entradas" />

      <div className="page-content">
        {/* Filtros */}
        <div className="filtros-entradas">
          <button
            className={`filtro-btn ${filtro === 'todos' ? 'active' : ''}`}
            onClick={() => setFiltro('todos')}
          >
            Todas
          </button>
          <button
            className={`filtro-btn ${filtro === 'proximos' ? 'active' : ''}`}
            onClick={() => setFiltro('proximos')}
          >
            Próximos Eventos
          </button>
          <button
            className={`filtro-btn ${filtro === 'pasados' ? 'active' : ''}`}
            onClick={() => setFiltro('pasados')}
          >
            Eventos Pasados
          </button>
        </div>

        {/* Lista de Entradas */}
        {loading ? (
          <div className="loading-state">Cargando entradas...</div>
        ) : entradasFiltradas.length === 0 ? (
          <div className="empty-state">
            No tienes entradas {filtro === 'proximos' ? 'para próximos eventos' : filtro === 'pasados' ? 'de eventos pasados' : ''}
          </div>
        ) : (
          <div className="entradas-grid">
            {entradasFiltradas.map(entrada => (
              <div key={entrada.id} className="entrada-card">
                <div className="entrada-header">
                  <h3>{entrada.eventos?.nombre}</h3>
                  <span className={`badge badge-${entrada.tipo.toLowerCase()}`}>
                    {entrada.tipo}
                  </span>
                </div>

                <div className="entrada-body">
                  <div className="entrada-info">
                    <p>
                      <Calendar size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                      {new Date(entrada.eventos?.fecha).toLocaleDateString('es-BO')}
                    </p>
                    <p>
                      <Clock size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                      {entrada.eventos?.hora}
                    </p>
                    <p>
                      <Headphones size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                      {entrada.eventos?.dj}
                    </p>
                    <p>
                      <DollarSign size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                      Bs. {entrada.precio}
                    </p>
                  </div>

                  <div className="entrada-estado">
                    <span className={`badge badge-${entrada.estado === 'Válido' ? 'valido' : 'usado'}`}>
                      {entrada.estado}
                    </span>
                    {entrada.estado === 'Usado' && entrada.fecha_validacion && (
                      <p className="fecha-validacion">
                        Validada: {new Date(entrada.fecha_validacion).toLocaleDateString('es-BO')}
                      </p>
                    )}
                  </div>

                  <div className="entrada-acciones">
                    <button
                      className="btn-secondary"
                      onClick={() => handleVerQR(entrada)}
                    >
                      <Eye size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                      Ver QR
                    </button>
                    <button
                      className="btn-primary"
                      onClick={() => handleDescargarQR(entrada)}
                    >
                      <Download size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                      Descargar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal de QR */}
        {qrSeleccionado && (
          <div className="modal-overlay" onClick={() => setQrSeleccionado(null)}>
            <div className="modal-qr" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={() => setQrSeleccionado(null)}>
                <X size={24} />
              </button>
              
              <h2 className="modal-title">{qrSeleccionado.entrada.eventos?.nombre}</h2>
              <div className="qr-container">
                <img src={qrSeleccionado.dataURL} alt="Código QR" className="qr-image" />
              </div>

              <div className="entrada-detalles">
                <p><strong>Código:</strong> {qrSeleccionado.entrada.codigo_qr}</p>
                <p><strong>Tipo:</strong> {qrSeleccionado.entrada.tipo}</p>
                <p><strong>Estado:</strong> {qrSeleccionado.entrada.estado}</p>
              </div>

              <button 
                className="btn-primary"
                onClick={() => handleDescargarQR(qrSeleccionado.entrada)}
              >
                <Download size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                Descargar QR
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}