import { supabase } from './supabaseClient'

export const accesoService = {
  // ========================================
  // VALIDACIÓN DE ENTRADA (OPTIMIZADO)
  // ========================================

  // ✅ OPTIMIZADO: Usa función PostgreSQL atómica
  async validarEntrada(codigoQR, eventoId) {
    try {
      const { data, error } = await supabase.rpc('validar_entrada_qr', {
        p_codigo_qr: codigoQR,
        p_evento_id: eventoId
      })

      // Fallback si no existe la función
      if (error && error.message.includes('function') && error.message.includes('does not exist')) {
        return await this.validarEntradaFallback(codigoQR, eventoId)
      }

      if (error) throw error

      return {
        success: data.success,
        data: data.entrada,
        error: data.error,
        tipo: data.tipo,
        mensaje: data.mensaje
      }
    } catch (error) {
      console.error('Error al validar entrada:', error)
      return { success: false, error: error.message }
    }
  },

  // Fallback sin función PostgreSQL
  async validarEntradaFallback(codigoQR, eventoId) {
    try {
      const { data: entrada, error: entradaError } = await supabase
        .from('entradas')
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora,
            genero
          )
        `)
        .eq('codigo_qr', codigoQR)
        .single()

      if (entradaError) {
        return {
          success: false,
          error: 'Entrada no encontrada',
          tipo: 'no_existe'
        }
      }

      if (entrada.evento_id !== eventoId) {
        return {
          success: false,
          error: 'Esta entrada no corresponde a este evento',
          tipo: 'evento_incorrecto',
          data: entrada
        }
      }

      if (entrada.estado === 'Usado') {
        return {
          success: false,
          error: 'Esta entrada ya fue utilizada',
          tipo: 'ya_usado',
          data: entrada
        }
      }

      const { data: entradaActualizada, error: updateError } = await supabase
        .from('entradas')
        .update({ estado: 'Usado' })
        .eq('id', entrada.id)
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora,
            genero
          )
        `)
        .single()

      if (updateError) throw updateError

      return {
        success: true,
        data: entradaActualizada,
        mensaje: 'Entrada validada correctamente'
      }
    } catch (error) {
      console.error('Error en validación fallback:', error)
      return { success: false, error: error.message }
    }
  },

  // ========================================
  // BÚSQUEDA POR QR (OPTIMIZADO)
  // ========================================

  async buscarEntrada(codigoQR) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora,
            genero
          )
        `)
        .eq('codigo_qr', codigoQR)
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al buscar entrada:', error)
      return { success: false, error: error.message }
    }
  },

  // ========================================
  // BÚSQUEDA POR CLIENTE (OPTIMIZADO)
  // ========================================

  async buscarPorCliente(query, eventoId = null) {
    try {
      let queryBuilder = supabase
        .from('entradas')
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora
          )
        `)
        .or(`cliente_nombre.ilike.%${query}%,cliente_email.ilike.%${query}%`)

      if (eventoId) {
        queryBuilder = queryBuilder.eq('evento_id', eventoId)
      }

      const { data, error } = await queryBuilder
        .order('fecha_venta', { ascending: false })
        .limit(20) // Limitar resultados

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al buscar por cliente:', error)
      return { success: false, error: error.message }
    }
  },

  // ========================================
  // ESTADÍSTICAS DEL EVENTO (OPTIMIZADO)
  // ========================================

  async getEstadisticasEvento(eventoId) {
    try {
      // Una sola query con agregación
      const { data, error } = await supabase
        .from('entradas')
        .select('estado, tipo')
        .eq('evento_id', eventoId)

      if (error) throw error

      const totalEntradas = data.length
      const validadas = data.filter(e => e.estado === 'Usado').length
      const pendientes = data.filter(e => e.estado === 'Válido').length

      // Obtener capacidad del evento
      const { data: evento, error: eventoError } = await supabase
        .from('eventos')
        .select('capacidad_maxima')
        .eq('id', eventoId)
        .single()

      if (eventoError) throw eventoError

      const porcentajeOcupacion = evento.capacidad_maxima > 0
        ? ((totalEntradas / evento.capacidad_maxima) * 100).toFixed(1)
        : 0

      return {
        success: true,
        stats: {
          totalEntradas,
          validadas,
          pendientes,
          porcentajeOcupacion: parseFloat(porcentajeOcupacion),
          capacidadMaxima: evento.capacidad_maxima
        }
      }
    } catch (error) {
      console.error('Error al obtener estadísticas del evento:', error)
      return { success: false, error: error.message }
    }
  },

  // ========================================
  // ACCESOS RECIENTES (OPTIMIZADO)
  // ========================================

  async getAccesosRecientes(eventoId, limite = 10) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select(`
          *,
          eventos (
            nombre
          )
        `)
        .eq('evento_id', eventoId)
        .eq('estado', 'Usado')
        .order('updated_at', { ascending: false })
        .limit(limite)

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener accesos recientes:', error)
      return { success: false, error: error.message }
    }
  }
}