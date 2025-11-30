import { supabase } from './supabaseClient'

export const accesoService = {
  // ==========================================
  // VALIDACIÓN DE ENTRADA
  // ==========================================
  
  async validarEntrada(codigoQR, eventoId, validadoPor) {
    try {
      console.log('Validando entrada:', { codigoQR, eventoId, validadoPor })

      // 1. Buscar la entrada por código QR
      const { data: entrada, error: searchError } = await supabase
        .from('entradas')
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora
          )
        `)
        .eq('codigo_qr', codigoQR)
        .single()

      if (searchError || !entrada) {
        return {
          success: false,
          error: 'Entrada no encontrada',
          tipo: 'no_existe'
        }
      }

      // 2. Verificar que la entrada sea del evento seleccionado
      if (entrada.evento_id !== eventoId) {
        return {
          success: false,
          error: `Esta entrada es para el evento "${entrada.eventos.nombre}", no para el evento actual`,
          tipo: 'evento_incorrecto',
          data: entrada
        }
      }

      // 3. Verificar el estado de la entrada
      if (entrada.estado === 'Usado') {
        return {
          success: false,
          error: 'Esta entrada ya fue utilizada',
          tipo: 'ya_usado',
          data: entrada
        }
      }

      // 4. Validar la entrada (cambiar estado a "Usado")
      const { data: entradaValidada, error: updateError } = await supabase
        .from('entradas')
        .update({
          estado: 'Usado',
          fecha_validacion: new Date().toISOString(),
          validado_por: validadoPor
        })
        .eq('id', entrada.id)
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora
          ),
          usuarios!entradas_vendido_por_fkey (
            nombre
          )
        `)
        .single()

      if (updateError) throw updateError

      console.log('✅ Entrada validada exitosamente:', entradaValidada)

      return {
        success: true,
        data: entradaValidada,
        tipo: 'validado_exitoso'
      }
    } catch (error) {
      console.error('Error al validar entrada:', error)
      return {
        success: false,
        error: error.message,
        tipo: 'error_sistema'
      }
    }
  },

  // ==========================================
  // BÚSQUEDA DE ENTRADA POR CÓDIGO QR
  // ==========================================
  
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

  // ==========================================
  // BÚSQUEDA POR CLIENTE (nombre/email/teléfono)
  // ==========================================
  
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
        .ilike('cliente_nombre', `%${query}%`)

      if (eventoId) {
        queryBuilder = queryBuilder.eq('evento_id', eventoId)
      }

      const { data, error } = await queryBuilder.order('fecha_venta', { ascending: false })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al buscar por cliente:', error)
      return { success: false, error: error.message }
    }
  },

  // ==========================================
  // ESTADÍSTICAS DEL EVENTO EN TIEMPO REAL
  // ==========================================
  
  async getEstadisticasEvento(eventoId) {
    try {
      // Obtener todas las entradas del evento
      const { data: entradas, error } = await supabase
        .from('entradas')
        .select('estado, tipo')
        .eq('evento_id', eventoId)

      if (error) throw error

      const totalEntradas = entradas.length
      const validadas = entradas.filter(e => e.estado === 'Usado').length
      const pendientes = entradas.filter(e => e.estado === 'Válido').length
      const porcentajeOcupacion = totalEntradas > 0 
        ? ((validadas / totalEntradas) * 100).toFixed(1)
        : 0

      // Desglose por tipo
      const general = entradas.filter(e => e.tipo === 'General').length
      const vip = entradas.filter(e => e.tipo === 'VIP').length
      const generalValidadas = entradas.filter(e => e.tipo === 'General' && e.estado === 'Usado').length
      const vipValidadas = entradas.filter(e => e.tipo === 'VIP' && e.estado === 'Usado').length

      return {
        success: true,
        stats: {
          totalEntradas,
          validadas,
          pendientes,
          porcentajeOcupacion,
          general,
          vip,
          generalValidadas,
          vipValidadas
        }
      }
    } catch (error) {
      console.error('Error al obtener estadísticas:', error)
      return { success: false, error: error.message }
    }
  },

  // ==========================================
  // ACCESOS RECIENTES (últimos validados)
  // ==========================================
  
  async getAccesosRecientes(eventoId, limit = 20) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select(`
          id,
          cliente_nombre,
          tipo,
          fecha_validacion,
          codigo_qr,
          usuarios!entradas_validado_por_fkey (
            nombre
          )
        `)
        .eq('evento_id', eventoId)
        .eq('estado', 'Usado')
        .not('fecha_validacion', 'is', null)
        .order('fecha_validacion', { ascending: false })
        .limit(limit)

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener accesos recientes:', error)
      return { success: false, error: error.message }
    }
  },

  // ==========================================
  // EVENTOS DEL DÍA ACTUAL
  // ==========================================
  
  async getEventosHoy() {
    try {
      const hoy = new Date().toISOString().split('T')[0]
      
      const { data, error } = await supabase
        .from('eventos')
        .select('*')
        .eq('fecha', hoy)
        .order('hora', { ascending: true })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener eventos de hoy:', error)
      return { success: false, error: error.message }
    }
  },

  // ==========================================
  // ESTADÍSTICAS GLOBALES DE HOY
  // ==========================================
  
  async getEstadisticasGlobalesHoy() {
    try {
      const hoy = new Date().toISOString().split('T')[0]

      // Obtener eventos de hoy
      const { data: eventosHoy, error: eventosError } = await supabase
        .from('eventos')
        .select('id')
        .eq('fecha', hoy)

      if (eventosError) throw eventosError

      if (eventosHoy.length === 0) {
        return {
          success: true,
          stats: {
            totalEventos: 0,
            totalEntradas: 0,
            totalValidadas: 0,
            totalPendientes: 0
          }
        }
      }

      const eventosIds = eventosHoy.map(e => e.id)

      // Obtener entradas de eventos de hoy
      const { data: entradas, error: entradasError } = await supabase
        .from('entradas')
        .select('estado')
        .in('evento_id', eventosIds)

      if (entradasError) throw entradasError

      const totalEntradas = entradas.length
      const totalValidadas = entradas.filter(e => e.estado === 'Usado').length
      const totalPendientes = entradas.filter(e => e.estado === 'Válido').length

      return {
        success: true,
        stats: {
          totalEventos: eventosHoy.length,
          totalEntradas,
          totalValidadas,
          totalPendientes
        }
      }
    } catch (error) {
      console.error('Error al obtener estadísticas globales:', error)
      return { success: false, error: error.message }
    }
  }
}