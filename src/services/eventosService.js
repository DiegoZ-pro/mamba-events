import { supabase } from './supabaseClient'

export const eventosService = {
  // Obtener todos los eventos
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

  // Obtener un evento por ID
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

  // Crear nuevo evento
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

  // Actualizar evento
  async updateEvento(id, evento) {
    try {
      const { data, error } = await supabase
        .from('eventos')
        .update(evento)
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

  // Eliminar evento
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

  // Obtener estadísticas del evento (entradas vendidas)
  async getEventoStats(eventoId) {
    try {
      const { data, error } = await supabase
        .from('entradas')
        .select('*')
        .eq('evento_id', eventoId)

      if (error) throw error

      const totalVendidas = data.length
      const validadas = data.filter(e => e.estado === 'Usado').length
      const pendientes = data.filter(e => e.estado === 'Válido').length

      return {
        success: true,
        stats: {
          totalVendidas,
          validadas,
          pendientes
        }
      }
    } catch (error) {
      console.error('Error al obtener estadísticas:', error)
      return { success: false, error: error.message }
    }
  }
}