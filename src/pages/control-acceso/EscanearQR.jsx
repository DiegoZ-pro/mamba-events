import { useState, useEffect, useRef } from 'react'
import { Html5QrcodeScanner } from 'html5-qrcode'
import { entradasService } from '../../services/entradasService'
import { eventosService } from '../../services/eventosService'
import { Camera, X, CheckCircle, Search } from 'lucide-react'
import Header from '../../components/Header'
import '../../assets/styles/control-acceso.css'

export default function EscanearQR() {
  const [escaneando, setEscaneando] = useState(false)
  const [codigoManual, setCodigoManual] = useState('')
  const [eventos, setEventos] = useState([])
  const [eventoActivo, setEventoActivo] = useState('')
  const [entradas, setEntradas] = useState([])
  const [accesos, setAccesos] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const scannerRef = useRef(null)

  // Estadísticas
  const [stats, setStats] = useState({
    total: 0,
    validadas: 0,
    pendientes: 0,
    ocupacion: 0
  })

  useEffect(() => {
    cargarDatos()
  }, [])

  useEffect(() => {
    if (escaneando && !scannerRef.current) {
      iniciarEscaner()
    }

    return () => {
      detenerEscaner()
    }
  }, [escaneando])

  const cargarDatos = async () => {
    // Cargar eventos
    const eventosResult = await eventosService.getEventos()
    if (eventosResult.success) {
      setEventos(eventosResult.data)
      
      // Seleccionar el primer evento como activo por defecto
      if (eventosResult.data.length > 0 && !eventoActivo) {
        setEventoActivo(eventosResult.data[0].id)
      }
    }

    // Cargar todas las entradas
    const result = await entradasService.getEntradas()
    if (result.success) {
      setEntradas(result.data)

      // Calcular estadísticas
      const total = result.data.length
      const validadas = result.data.filter(e => e.estado === 'Usado').length
      const pendientes = result.data.filter(e => e.estado === 'Válido').length
      
      // Calcular ocupación del evento activo
      let ocupacion = 0
      if (eventoActivo) {
        const evento = eventosResult.data.find(e => e.id === eventoActivo)
        if (evento) {
          const entradasEvento = result.data.filter(e => e.evento_id === eventoActivo).length
          ocupacion = ((entradasEvento / evento.capacidad_maxima) * 100).toFixed(1)
        }
      }
      
      setStats({ total, validadas, pendientes, ocupacion })

      // Cargar accesos recientes (últimas 10 entradas validadas)
      const accesoRecientes = result.data
        .filter(e => e.estado === 'Usado')
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        .slice(0, 10)
      
      setAccesos(accesoRecientes)
    }
  }

  const iniciarEscaner = () => {
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
      },
      false
    )

    scanner.render(onScanSuccess, onScanError)
    scannerRef.current = scanner
  }

  const detenerEscaner = () => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(err => console.error('Error al detener escáner:', err))
      scannerRef.current = null
    }
  }

  const onScanSuccess = async (decodedText) => {
    console.log('QR escaneado:', decodedText)
    detenerEscaner()
    setEscaneando(false)
    setCodigoManual(decodedText)
    
    // Validar automáticamente
    await validarEntrada(decodedText)
  }

  const onScanError = (errorMessage) => {
    // Ignorar errores de escaneo continuo
    if (!errorMessage.includes('NotFoundException')) {
      console.error('Error de escaneo:', errorMessage)
    }
  }

  // ✅ FUNCIÓN CORREGIDA
  const validarEntrada = async (codigo = codigoManual) => {
    setError('')
    setSuccess('')

    if (!codigo.trim()) {
      setError('Por favor ingresa un código QR')
      return
    }

    if (!eventoActivo) {
      setError('Por favor selecciona un evento activo')
      return
    }

    // ✅ CORRECCIÓN: Orden correcto de parámetros (codigoQR, eventoId)
    const result = await entradasService.validarEntrada(codigo.trim(), eventoActivo)
    
    if (!result.success) {
      // Manejar diferentes tipos de error
      if (result.tipo === 'no_existe') {
        setError('❌ Entrada No Encontrada - El código QR no existe en el sistema')
      } else if (result.tipo === 'evento_incorrecto') {
        const eventoEntrada = result.data?.eventos?.nombre || 'Desconocido'
        const eventoActual = eventos.find(e => e.id === eventoActivo)?.nombre || 'Actual'
        setError(`❌ Evento Incorrecto - Esta entrada es para "${eventoEntrada}", no para "${eventoActual}"`)
      } else if (result.tipo === 'ya_usado') {
        setError('❌ Entrada Ya Utilizada - Esta entrada ya fue validada anteriormente')
      } else {
        setError(`❌ Error - ${result.error}`)
      }
      return
    }

    // ✅ Validación exitosa
    const entrada = result.data
    setSuccess(`✅ Acceso Permitido - Entrada validada correctamente para ${entrada.cliente_nombre}`)
    setCodigoManual('')
    
    // Recargar datos después de 1 segundo
    setTimeout(async () => {
      await cargarDatos()
      // Limpiar mensajes después de 3 segundos
      setTimeout(() => {
        setSuccess('')
        setError('')
      }, 3000)
    }, 1000)
  }

  const handleValidarClick = () => {
    validarEntrada()
  }

  const handleBuscar = () => {
    // Filtrar accesos por búsqueda
    if (busqueda.trim()) {
      const accesosFiltrados = entradas
        .filter(e => 
          e.estado === 'Usado' && 
          e.cliente_nombre.toLowerCase().includes(busqueda.toLowerCase())
        )
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        .slice(0, 10)
      
      setAccesos(accesosFiltrados)
    } else {
      cargarDatos()
    }
  }

  const formatHora = (fecha) => {
    if (!fecha) return 'Ahora'
    const date = new Date(fecha)
    return date.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hour12: true })
  }

  return (
    <div className="page-container">
      <Header title="Control de Acceso" />

      <div className="page-content">
        {/* Evento Activo */}
        <div className="section-card">
          <h3 className="section-title">Evento Activo</h3>
          <select 
            value={eventoActivo}
            onChange={(e) => {
              setEventoActivo(e.target.value)
              setTimeout(() => cargarDatos(), 100)
            }}
            className="evento-select"
          >
            <option value="">Seleccionar evento</option>
            {eventos.map(evento => (
              <option key={evento.id} value={evento.id}>
                {evento.nombre} - {new Date(evento.fecha).toLocaleDateString('es-BO')} {evento.hora}
              </option>
            ))}
          </select>
        </div>

        {/* Sección de Escaneo */}
        <div className="section-card">
          <div className="scanner-header">
            <div className="qr-icon-header">
              <Camera size={24} />
            </div>
            <h3 className="section-title">Escanear QR</h3>
          </div>

          {!escaneando ? (
            <div className="qr-placeholder">
              <div className="qr-frame" onClick={() => setEscaneando(true)} style={{ cursor: 'pointer' }}>
                <div className="qr-corner top-left"></div>
                <div className="qr-corner top-right"></div>
                <div className="qr-corner bottom-left"></div>
                <div className="qr-corner bottom-right"></div>
                <div className="qr-icon-large">
                  <div className="qr-squares">
                    <div className="qr-square"></div>
                    <div className="qr-square"></div>
                    <div className="qr-square"></div>
                    <div className="qr-square"></div>
                  </div>
                </div>
              </div>
              <p className="qr-text">Toca para iniciar escaneo de código QR</p>
            </div>
          ) : (
            <div className="scanner-active">
              <div id="qr-reader"></div>
              <button 
                className="btn-secondary" 
                onClick={() => {
                  setEscaneando(false)
                  detenerEscaner()
                }}
              >
                Cancelar Escaneo
              </button>
            </div>
          )}

          {/* Input manual de código */}
          <div className="input-manual">
            <input
              type="text"
              value={codigoManual}
              onChange={(e) => setCodigoManual(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleValidarClick()}
              placeholder="Ingresa código QR manualmente o escanea"
              className="codigo-input"
            />
            <button 
              className="btn-validar" 
              onClick={handleValidarClick}
              disabled={!codigoManual.trim() || !eventoActivo}
            >
              VALIDAR ENTRADA
            </button>
          </div>

          {/* Mensajes de error/éxito */}
          {error && (
            <div className="mensaje-validacion error">
              <span className="mensaje-icono">
                <X size={24} />
              </span>
              <div className="mensaje-contenido">
                <strong>{error.split(' - ')[0]}</strong>
                {error.split(' - ')[1] && <p>{error.split(' - ')[1]}</p>}
              </div>
            </div>
          )}

          {success && (
            <div className="mensaje-validacion success">
              <span className="mensaje-icono">
                <CheckCircle size={24} />
              </span>
              <div className="mensaje-contenido">
                <strong>{success.split(' - ')[0]}</strong>
                {success.split(' - ')[1] && <p>{success.split(' - ')[1]}</p>}
              </div>
            </div>
          )}
        </div>

        {/* Estadísticas de Acceso */}
        <div className="section-card">
          <h3 className="section-title">Estadísticas de Acceso</h3>
          
          <div className="stats-grid-acceso">
            <div className="stat-card-acceso purple">
              <span className="stat-label">TOTAL ENTRADAS</span>
              <h2 className="stat-value">{stats.total}</h2>
              <span className="stat-sublabel">Vendidas</span>
            </div>

            <div className="stat-card-acceso green">
              <span className="stat-label">VALIDADAS</span>
              <h2 className="stat-value">{stats.validadas}</h2>
              <span className="stat-sublabel">Ya ingresaron</span>
            </div>

            <div className="stat-card-acceso orange">
              <span className="stat-label">PENDIENTES</span>
              <h2 className="stat-value">{stats.pendientes}</h2>
              <span className="stat-sublabel">Sin ingresar</span>
            </div>

            <div className="stat-card-acceso cyan">
              <span className="stat-label">OCUPACIÓN</span>
              <h2 className="stat-value">{stats.ocupacion}%</h2>
              <span className="stat-sublabel">Del total</span>
            </div>
          </div>

          {/* Barra de progreso */}
          <div className="progreso-container">
            <div className="progreso-labels">
              <span>Validadas: {stats.validadas}</span>
              <span>Pendientes: {stats.pendientes}</span>
            </div>
            <div className="progreso-barra">
              <div 
                className="progreso-fill" 
                style={{ width: `${stats.total > 0 ? (stats.validadas / stats.total) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Búsqueda Manual */}
        <div className="section-card">
          <h3 className="section-title">Búsqueda Manual</h3>
          <div className="busqueda-manual">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleBuscar()}
              placeholder="Buscar por nombre del cliente..."
              className="busqueda-input"
            />
            <button className="btn-buscar" onClick={handleBuscar}>
              <Search size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
              Buscar
            </button>
          </div>
        </div>

        {/* Accesos Recientes */}
        <div className="section-card">
          <h3 className="section-title">Accesos Recientes</h3>
          
          {accesos.length === 0 ? (
            <div className="empty-state">No hay accesos registrados</div>
          ) : (
            <div className="accesos-list">
              {accesos.map(acceso => (
                <div key={acceso.id} className="acceso-item">
                  <div className="acceso-icon">
                    <CheckCircle size={20} />
                  </div>
                  <div className="acceso-info">
                    <div className="acceso-nombre">{acceso.cliente_nombre}</div>
                    <div className="acceso-detalles">
                      <span className={`badge badge-${acceso.tipo.toLowerCase()}`}>
                        {acceso.tipo}
                      </span>
                      <span className="acceso-hora">{formatHora(acceso.updated_at)}</span>
                      <span className="acceso-evento">{acceso.eventos?.nombre || 'Evento'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}