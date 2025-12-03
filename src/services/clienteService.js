import { supabase } from './supabaseClient'
import { entradasService } from './entradasService'

export const clienteService = {
  // ✅ OPTIMIZADO: Una sola query con COUNT
  async getEventosPublicos() {
    try {
      // 1. Obtener eventos con conteo de entradas en UNA SOLA QUERY
      const { data, error } = await supabase
        .from('eventos')
        .select(`
          *,
          entradas:entradas(count)
        `)
        .gte('fecha', new Date().toISOString().split('T')[0])
        .order('fecha', { ascending: true })

      if (error) throw error

      // 2. Calcular disponibilidad localmente (NO más queries)
      const eventosConDisponibilidad = data.map(evento => {
        const vendidas = evento.entradas[0]?.count || 0
        const disponibles = evento.capacidad_maxima - vendidas
        const porcentaje = evento.capacidad_maxima > 0 
          ? ((vendidas / evento.capacidad_maxima) * 100).toFixed(1) 
          : 0

        return {
          id: evento.id,
          nombre: evento.nombre,
          fecha: evento.fecha,
          hora: evento.hora,
          lugar: evento.lugar,
          genero: evento.genero,
          dj: evento.dj,
          descripcion: evento.descripcion,
          precio_general: evento.precio_general,
          precio_vip: evento.precio_vip,
          capacidad_maxima: evento.capacidad_maxima,
          disponibles,
          vendidas,
          porcentaje_ocupacion: parseFloat(porcentaje)
        }
      })

      return { success: true, data: eventosConDisponibilidad }
    } catch (error) {
      console.error('Error al obtener eventos públicos:', error)
      return { success: false, error: error.message }
    }
  },

  // ✅ OPTIMIZADO: Query directa sin loops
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

  // ✅ OPTIMIZADO: Validación en una sola transacción
  async comprarEntrada(datosCompra, userId) {
    try {
      console.log('Procesando compra:', datosCompra, 'Usuario:', userId)

      if (!userId) {
        return {
          success: false,
          error: 'Debes iniciar sesión para comprar una entrada'
        }
      }

      // Generar código QR único
      const codigoQR = entradasService.generateQRCode()

      // Preparar datos de la entrada
      const nuevaEntrada = {
        codigo_qr: codigoQR,
        evento_id: datosCompra.evento_id,
        cliente_id: userId,
        cliente_nombre: datosCompra.cliente_nombre,
        cliente_email: datosCompra.cliente_email,
        cliente_telefono: datosCompra.cliente_telefono,
        tipo: datosCompra.tipo,
        precio: datosCompra.precio,
        estado: 'Válido',
        vendido_por: null
      }

      // ✅ Verificar disponibilidad Y crear entrada en UNA transacción
      const { data, error } = await supabase.rpc('comprar_entrada_segura', {
        p_evento_id: datosCompra.evento_id,
        p_entrada: nuevaEntrada
      })

      // Si no existe la función RPC, usar el método normal
      if (error && error.message.includes('function') && error.message.includes('does not exist')) {
        // Fallback: método normal
        const disponibilidadResult = await this.getDisponibilidad(datosCompra.evento_id)
        if (!disponibilidadResult.success || disponibilidadResult.disponibles <= 0) {
          return {
            success: false,
            error: 'El evento ha alcanzado su capacidad máxima'
          }
        }

        const { data: insertData, error: insertError } = await supabase
          .from('entradas')
          .insert([nuevaEntrada])
          .select()
          .single()

        if (insertError) throw insertError

        console.log('Entrada comprada exitosamente:', insertData)
        return { success: true, data: { ...insertData, codigo_qr: codigoQR } }
      }

      if (error) throw error

      console.log('Entrada comprada exitosamente:', data)
      return { success: true, data: { ...data[0], codigo_qr: codigoQR } }
    } catch (error) {
      console.error('Error al comprar entrada:', error)
      return { success: false, error: error.message }
    }
  },

  // ✅ YA ESTABA OPTIMIZADO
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

  // ✅ YA ESTABA OPTIMIZADO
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

      const totalCompras = data.length
      const totalGastado = data.reduce((sum, e) => sum + parseFloat(e.precio), 0)
      const eventosAsistidos = data.filter(e => e.estado === 'Usado').length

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