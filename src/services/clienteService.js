import { supabase } from './supabaseClient'
import { entradasService } from './entradasService'

export const clienteService = {
  // Obtener eventos públicos disponibles (futuros o actuales)
  async getEventosPublicos() {
    try {
      const { data, error } = await supabase
        .from('eventos')
        .select('*')
        .order('fecha', { ascending: true })

      if (error) throw error

      // Calcular disponibilidad para cada evento
      const eventosConDisponibilidad = await Promise.all(
        data.map(async (evento) => {
          const disponibilidadResult = await this.getDisponibilidad(evento.id)
          return {
            ...evento,
            disponibles: disponibilidadResult.success ? disponibilidadResult.disponibles : 0,
            vendidas: disponibilidadResult.success ? disponibilidadResult.vendidas : 0,
            porcentaje_ocupacion: disponibilidadResult.success ? disponibilidadResult.porcentaje : 0
          }
        })
      )

      return { success: true, data: eventosConDisponibilidad }
    } catch (error) {
      console.error('Error al obtener eventos públicos:', error)
      return { success: false, error: error.message }
    }
  },

  // Obtener disponibilidad de un evento
  async getDisponibilidad(eventoId) {
    try {
      // Obtener evento
      const { data: evento, error: eventoError } = await supabase
        .from('eventos')
        .select('capacidad_maxima')
        .eq('id', eventoId)
        .single()

      if (eventoError) throw eventoError

      // Contar entradas vendidas
      const { data: entradas, error: entradasError } = await supabase
        .from('entradas')
        .select('id')
        .eq('evento_id', eventoId)

      if (entradasError) throw entradasError

      const vendidas = entradas.length
      const disponibles = evento.capacidad_maxima - vendidas
      const porcentaje = ((vendidas / evento.capacidad_maxima) * 100).toFixed(1)

      return {
        success: true,
        vendidas,
        disponibles,
        capacidad: evento.capacidad_maxima,
        porcentaje: parseFloat(porcentaje)
      }
    } catch (error) {
      console.error('Error al obtener disponibilidad:', error)
      return { success: false, error: error.message }
    }
  },

  // Comprar entrada (con o sin autenticación)
  async comprarEntrada(datosCompra, userId = null) {
    try {
      console.log('Procesando compra:', datosCompra, 'Usuario:', userId)

      // Generar código QR único
      const codigoQR = entradasService.generateQRCode()

      // Preparar datos de la entrada
      const nuevaEntrada = {
        codigo_qr: codigoQR,
        evento_id: datosCompra.evento_id,
        cliente_id: userId, // NULL si es compra pública, UUID si está autenticado
        cliente_nombre: datosCompra.cliente_nombre,
        tipo: datosCompra.tipo,
        precio: datosCompra.precio,
        estado: 'Válido',
        vendido_por: null // NULL para compras de clientes
      }

      // Verificar disponibilidad
      const disponibilidadResult = await this.getDisponibilidad(datosCompra.evento_id)
      if (!disponibilidadResult.success || disponibilidadResult.disponibles <= 0) {
        return {
          success: false,
          error: 'El evento ha alcanzado su capacidad máxima'
        }
      }

      // Crear entrada
      const { data, error } = await supabase
        .from('entradas')
        .insert([nuevaEntrada])
        .select()
        .single()

      if (error) throw error

      console.log('Entrada comprada exitosamente:', data)
      return { success: true, data: { ...data, codigo_qr: codigoQR } }
    } catch (error) {
      console.error('Error al comprar entrada:', error)
      return { success: false, error: error.message }
    }
  },

  // Obtener entradas de un cliente autenticado
  async getMisEntradas(clienteId) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora,
            genero,
            dj
          )
        `)
        .eq('cliente_id', clienteId)
        .order('fecha_venta', { ascending: false })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener mis entradas:', error)
      return { success: false, error: error.message }
    }
  },

  // Obtener historial completo de compras con estadísticas
  async getHistorialCompras(clienteId) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora,
            genero,
            dj
          )
        `)
        .eq('cliente_id', clienteId)
        .order('fecha_venta', { ascending: false })

      if (error) throw error

      // Calcular estadísticas
      const totalCompras = data.length
      const totalGastado = data.reduce((sum, e) => sum + parseFloat(e.precio), 0)
      const eventosAsistidos = data.filter(e => e.estado === 'Usado').length

      // Calcular género preferido
      const generos = data.map(e => e.eventos?.genero).filter(Boolean)
      const generoPreferido = generos.length > 0
        ? generos.reduce((a, b, i, arr) =>
            arr.filter(v => v === a).length >= arr.filter(v => v === b).length ? a : b
          )
        : 'N/A'

      return {
        success: true,
        data,
        stats: {
          totalCompras,
          totalGastado,
          eventosAsistidos,
          generoPreferido
        }
      }
    } catch (error) {
      console.error('Error al obtener historial:', error)
      return { success: false, error: error.message }
    }
  }
}