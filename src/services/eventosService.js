import { supabase } from './supabaseClient'

export const eventosService = {
  // ✅ OPTIMIZADO: Query simple con índice en fecha
  async getEventos() {
    try {
      const { data, error } = await supabase
        .from('eventos')
        .select('*')
        .order('fecha', { ascending: true })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener eventos:', error)
      return { success: false, error: error.message }
    }
  },

  // ✅ OPTIMIZADO: Query directa por ID
  async getEventoById(id) {
    try {
      const { data, error } = await supabase
        .from('eventos')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener evento:', error)
      return { success: false, error: error.message }
    }
  },

  // ✅ OPTIMIZADO: Insert directo
  async createEvento(evento) {
    try {
      const { data, error } = await supabase
        .from('eventos')
        .insert([evento])
        .select()
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al crear evento:', error)
      return { success: false, error: error.message }
    }
  },

  // ✅ OPTIMIZADO: Update directo
  async updateEvento(id, updates) {
    try {
      const { data, error } = await supabase
        .from('eventos')
        .update(updates)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al actualizar evento:', error)
      return { success: false, error: error.message }
    }
  },

  // ✅ OPTIMIZADO: Delete directo
  async deleteEvento(id) {
    try {
      const { error } = await supabase
        .from('eventos')
        .delete()
        .eq('id', id)

      if (error) throw error
      return { success: true }
    } catch (error) {
      console.error('Error al eliminar evento:', error)
      return { success: false, error: error.message }
    }
  },

  // ✅ OPTIMIZADO: Query con filtro de fecha
  async getEventosFuturos() {
    try {
      const hoy = new Date().toISOString().split('T')[0]
      
      const { data, error } = await supabase
        .from('eventos')
        .select('*')
        .gte('fecha', hoy)
        .order('fecha', { ascending: true })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener eventos futuros:', error)
      return { success: false, error: error.message }
    }
  },

  async getEventoStats(eventoId) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select('estado, tipo, precio')
        .eq('evento_id', eventoId)

      if (error) throw error

      const total = data.length
      const vendidas = data.filter(e => e.estado === 'Válido' || e.estado === 'Usado').length
      const validadas = data.filter(e => e.estado === 'Usado').length
      const pendientes = data.filter(e => e.estado === 'Válido').length
      const recaudacion = data.reduce((sum, e) => sum + parseFloat(e.precio || 0), 0)

      return {
        success: true,
        stats: {
          total,
          vendidas,
          validadas,
          pendientes,
          recaudacion
        }
      }
    } catch (error) {
      console.error('Error al obtener estadísticas del evento:', error)
      return { success: false, error: error.message }
    }
  }
}