import { supabase } from './supabaseClient'

export const usuariosService = {
  // Obtener todos los usuarios
  async getUsuarios() {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener usuarios:', error)
      return { success: false, error: error.message }
    }
  },

  // Obtener un usuario por ID
  async getUsuarioById(id) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al obtener usuario:', error)
      return { success: false, error: error.message }
    }
  },

  // Buscar usuarios por email
  async getUsuarioByEmail(email) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('email', email)
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al buscar usuario por email:', error)
      return { success: false, error: error.message }
    }
  },

  // Crear nuevo usuario
  async createUsuario(usuario) {
    try {
      // Validar que el email no exista
      const { data: existingUser, error: searchError } = await supabase
        .from('usuarios')
        .select('email')
        .eq('email', usuario.email)
        .maybeSingle()

      if (searchError && searchError.code !== 'PGRST116') {
        throw searchError
      }

      if (existingUser) {
        return { 
          success: false, 
          error: 'El email ya está registrado' 
        }
      }

      const { data, error } = await supabase
        .from('usuarios')
        .insert([usuario])
        .select()
        .single()

      if (error) {
        console.error('Error detallado:', error)
        throw error
      }
      return { success: true, data }
    } catch (error) {
      console.error('Error al crear usuario:', error)
      return { success: false, error: error.message || 'Error al crear usuario' }
    }
  },

  // Actualizar usuario
  async updateUsuario(id, usuario) {
    try {
      // Si se está actualizando el email, verificar que no exista
      if (usuario.email) {
        const { data: existingUser, error: searchError } = await supabase
          .from('usuarios')
          .select('id, email')
          .eq('email', usuario.email)
          .maybeSingle()

        if (searchError && searchError.code !== 'PGRST116') {
          throw searchError
        }

        if (existingUser && existingUser.id !== id) {
          return { 
            success: false, 
            error: 'El email ya está registrado por otro usuario' 
          }
        }
      }

      const { data, error } = await supabase
        .from('usuarios')
        .update(usuario)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al actualizar usuario:', error)
      return { success: false, error: error.message }
    }
  },

  // Eliminar usuario
  async deleteUsuario(id) {
    try {
      const { error } = await supabase
        .from('usuarios')
        .delete()
        .eq('id', id)

      if (error) throw error
      return { success: true }
    } catch (error) {
      console.error('Error al eliminar usuario:', error)
      return { success: false, error: error.message }
    }
  },

  // Cambiar estado del usuario (activo/inactivo)
  async cambiarEstadoUsuario(id, nuevoEstado) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .update({ estado: nuevoEstado })
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al cambiar estado:', error)
      return { success: false, error: error.message }
    }
  },

  // Obtener estadísticas de usuarios
  async getEstadisticas() {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('rol')

      if (error) throw error

      const total = data.length
      const administradores = data.filter(u => u.rol === 'administrador').length
      const usuariosRegulares = data.filter(u => u.rol === 'usuario').length

      return {
        success: true,
        stats: {
          total,
          administradores,
          usuariosRegulares
        }
      }
    } catch (error) {
      console.error('Error al obtener estadísticas:', error)
      return { success: false, error: error.message }
    }
  },

  // Buscar usuarios (para el buscador)
  async buscarUsuarios(termino) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .or(`nombre.ilike.%${termino}%,email.ilike.%${termino}%`)
        .order('created_at', { ascending: false })

      if (error) throw error
      return { success: true, data }
    } catch (error) {
      console.error('Error al buscar usuarios:', error)
      return { success: false, error: error.message }
    }
  }
}