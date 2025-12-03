import { supabase } from './supabaseClient'

export const entradasService = {
  // ========================================
  // GENERACIÓN DE CÓDIGOS QR
  // ========================================
  
  generateQRCode() {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 15)
    const codigo = `MAMBA-${timestamp}-${random}`
    console.log('🎫 Código QR generado:', codigo)
    return codigo
  },

  // Mantener para compatibilidad (usa qrGenerator para funcionalidad real)
  downloadQR(dataURL, filename = 'entrada-qr.png') {
    const link = document.createElement('a')
    link.href = dataURL
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  },

  // ========================================
  // CRUD DE ENTRADAS (OPTIMIZADO)
  // ========================================

  async getEntradas() {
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
        .order('fecha_venta', { ascending: false })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener entradas:', error)
      return { success: false, error: error.message }
    }
  },

  async getEntradasByVendedor(vendedorId) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora
          )
        `)
        .eq('vendido_por', vendedorId)
        .order('fecha_venta', { ascending: false })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener entradas del vendedor:', error)
      return { success: false, error: error.message }
    }
  },

  async getEntradasByEvento(eventoId) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora
          )
        `)
        .eq('evento_id', eventoId)
        .order('fecha_venta', { ascending: false })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener entradas del evento:', error)
      return { success: false, error: error.message }
    }
  },

  async getEntradaByQR(codigoQR) {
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
        .eq('codigo_qr', codigoQR)
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener entrada por QR:', error)
      return { success: false, error: error.message }
    }
  },

  async createEntrada(entrada) {
    try {
      // Intentar usar función optimizada
      const { data, error } = await supabase.rpc('vender_entrada_segura', {
        p_evento_id: entrada.evento_id,
        p_entrada: entrada
      })

      // Si no existe la función, usar método normal
      if (error && error.message.includes('function') && error.message.includes('does not exist')) {
        // Verificar disponibilidad primero
        const { data: evento, error: eventoError } = await supabase
          .from('eventos')
          .select('capacidad_maxima, entradas:entradas(count)')
          .eq('id', entrada.evento_id)
          .single()

        if (eventoError) throw eventoError

        const vendidas = evento.entradas[0]?.count || 0
        if (vendidas >= evento.capacidad_maxima) {
          return {
            success: false,
            error: 'El evento ha alcanzado su capacidad máxima'
          }
        }

        // Insertar entrada
        const { data: insertData, error: insertError } = await supabase
          .from('entradas')
          .insert([entrada])
          .select()
          .single()

        if (insertError) throw insertError
        return { success: true, data: insertData }
      }

      if (error) throw error
      return { success: true, data: data[0] }
    } catch (error) {
      console.error('Error al crear entrada:', error)
      return { success: false, error: error.message }
    }
  },

  async updateEntrada(id, updates) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .update(updates)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al actualizar entrada:', error)
      return { success: false, error: error.message }
    }
  },

  // ✅ VALIDACIÓN MEJORADA CON MEJOR MANEJO DE ERRORES
  async validarEntrada(codigoQR, eventoId) {
    try {
      console.log('🔍 Validando:', codigoQR, 'Evento:', eventoId)

      // 1. Buscar entrada (SIN .single() primero para verificar existencia)
      const { data: entradas, error: queryError } = await supabase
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

      if (queryError) {
        console.error('❌ Error en query:', queryError)
        return {
          success: false,
          error: 'Error al buscar la entrada',
          tipo: 'error_sistema'
        }
      }

      // Verificar si se encontró
      if (!entradas || entradas.length === 0) {
        console.log('⚠️ No se encontró entrada con código:', codigoQR)
        return {
          success: false,
          error: 'Código QR no válido o entrada no encontrada',
          tipo: 'no_existe'
        }
      }

      const entrada = entradas[0]
      console.log('✅ Entrada encontrada:', entrada.cliente_nombre)

      // 2. Verificar evento correcto
      if (entrada.evento_id !== eventoId) {
        console.log('❌ Evento incorrecto')
        return {
          success: false,
          error: `Esta entrada es para: ${entrada.eventos?.nombre || 'Otro evento'}`,
          tipo: 'evento_incorrecto',
          data: entrada
        }
      }

      // 3. Verificar si ya fue usada
      if (entrada.estado === 'Usado') {
        console.log('⚠️ Entrada ya usada')
        return {
          success: false,
          error: 'Esta entrada ya fue utilizada anteriormente',
          tipo: 'ya_usado',
          data: entrada
        }
      }

      // 4. Marcar como usada
      console.log('🔄 Marcando como usada...')
      const { data: entradaActualizada, error: updateError } = await supabase
        .from('entradas')
        .update({ estado: 'Usado' })
        .eq('id', entrada.id)
        .select(`
          *,
          eventos (
            nombre,
            fecha,
            hora
          )
        `)
        .single()

      if (updateError) {
        console.error('❌ Error al actualizar:', updateError)
        return {
          success: false,
          error: 'Error al marcar la entrada como usada',
          tipo: 'error_sistema'
        }
      }

      console.log('✅ Validación exitosa')
      return {
        success: true,
        data: entradaActualizada,
        mensaje: '✅ Entrada validada correctamente',
        tipo: 'valido'
      }
    } catch (error) {
      console.error('💥 Error crítico:', error)
      return { 
        success: false, 
        error: 'Error del sistema al validar entrada',
        tipo: 'error_sistema'
      }
    }
  },

  async deleteEntrada(id) {
    try {
      const { error } = await supabase
        .from('entradas')
        .delete()
        .eq('id', id)

      if (error) throw error
      return { success: true }
    } catch (error) {
      console.error('Error al eliminar entrada:', error)
      return { success: false, error: error.message }
    }
  },

  // ========================================
  // EVENTOS PÚBLICOS (OPTIMIZADO)
  // ========================================

  async getEventosPublicos() {
    try {
      const { data, error } = await supabase
        .from('eventos')
        .select(`
          *,
          entradas:entradas(count)
        `)
        .gte('fecha', new Date().toISOString().split('T')[0])
        .order('fecha', { ascending: true })

      if (error) throw error

      const eventosConDisponibilidad = data.map(evento => {
        const vendidas = evento.entradas[0]?.count || 0
        const disponibles = evento.capacidad_maxima - vendidas
        const porcentaje = evento.capacidad_maxima > 0
          ? ((vendidas / evento.capacidad_maxima) * 100).toFixed(1)
          : 0

        return {
          ...evento,
          disponibles,
          vendidas,
          porcentaje_ocupacion: parseFloat(porcentaje),
          entradas: undefined
        }
      })

      return { success: true, data: eventosConDisponibilidad }
    } catch (error) {
      console.error('Error al obtener eventos públicos:', error)
      return { success: false, error: error.message }
    }
  },

  async getDisponibilidad(eventoId) {
    try {
      const { data, error } = await supabase
        .from('eventos')
        .select(`
          capacidad_maxima,
          entradas:entradas(count)
        `)
        .eq('id', eventoId)
        .single()

      if (error) throw error

      const vendidas = data.entradas[0]?.count || 0
      const disponibles = data.capacidad_maxima - vendidas
      const porcentaje = data.capacidad_maxima > 0
        ? ((vendidas / data.capacidad_maxima) * 100).toFixed(1)
        : 0

      return {
        success: true,
        vendidas,
        disponibles,
        capacidad: data.capacidad_maxima,
        porcentaje: parseFloat(porcentaje)
      }
    } catch (error) {
      console.error('Error al obtener disponibilidad:', error)
      return { success: false, error: error.message }
    }
  },

  async getEstadisticas() {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select('estado')

      if (error) throw error

      const totalVendidas = data.length
      const validadas = data.filter(e => e.estado === 'Usado').length
      const pendientes = data.filter(e => e.estado === 'Válido').length

      return {
        success: true,
        stats: { totalVendidas, validadas, pendientes }
      }
    } catch (error) {
      console.error('Error al obtener estadísticas:', error)
      return { success: false, error: error.message }
    }
  }
}