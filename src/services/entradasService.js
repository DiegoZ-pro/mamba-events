import { supabase } from './supabaseClient'

export const entradasService = {
  // Generar código QR único
  generateQRCode() {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 9).toUpperCase()
    return `MAMBA-${timestamp}-${random}`
  },

  // Crear nueva entrada
  async createEntrada(entradaData) {
    try {
      console.log('Creando nueva entrada:', entradaData)

      // Verificar capacidad disponible del evento
      const { data: evento, error: eventoError } = await supabase
        .from('eventos')
        .select('capacidad_maxima')
        .eq('id', entradaData.evento_id)
        .single()

      if (eventoError) throw eventoError

      // Contar entradas vendidas para este evento
      const { data: entradasVendidas, error: countError } = await supabase
        .from('entradas')
        .select('id')
        .eq('evento_id', entradaData.evento_id)

      if (countError) throw countError

      if (entradasVendidas.length >= evento.capacidad_maxima) {
        return {
          success: false,
          error: 'El evento ha alcanzado su capacidad máxima'
        }
      }

      const { data, error } = await supabase
        .from('entradas')
        .insert([entradaData])
        .select()
        .single()

      if (error) throw error

      console.log('Entrada creada exitosamente:', data)
      return { success: true, data }
    } catch (error) {
      console.error('Error al crear entrada:', error)
      return { success: false, error: error.message }
    }
  },

  // Obtener todas las entradas
  async getEntradas() {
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
        .order('fecha_venta', { ascending: false })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener entradas:', error)
      return { success: false, error: error.message }
    }
  },

  // Obtener entradas por vendedor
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

  // Obtener entradas por evento
  async getEntradasByEvento(eventoId) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select('*')
        .eq('evento_id', eventoId)
        .order('fecha_venta', { ascending: false })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener entradas del evento:', error)
      return { success: false, error: error.message }
    }
  },

  // Obtener entrada por código QR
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

  // Validar entrada (cambiar estado a 'Usado')
  async validateEntrada(entradaId) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .update({
          estado: 'Usado',
          fecha_validacion: new Date().toISOString()
        })
        .eq('id', entradaId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al validar entrada:', error)
      return { success: false, error: error.message }
    }
  },

  // Obtener estadísticas de ventas
  async getVentasStats() {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select('precio, tipo, estado')

      if (error) throw error

      const totalVentas = data.length
      const totalIngresos = data.reduce((sum, e) => sum + parseFloat(e.precio), 0)
      const entradasValidas = data.filter(e => e.estado === 'Válido').length
      const entradasUsadas = data.filter(e => e.estado === 'Usado').length
      const entradasGeneral = data.filter(e => e.tipo === 'General').length
      const entradasVIP = data.filter(e => e.tipo === 'VIP').length

      return {
        success: true,
        stats: {
          totalVentas,
          totalIngresos,
          entradasValidas,
          entradasUsadas,
          entradasGeneral,
          entradasVIP
        }
      }
    } catch (error) {
      console.error('Error al obtener estadísticas:', error)
      return { success: false, error: error.message }
    }
  }
}