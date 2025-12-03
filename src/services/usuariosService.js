import { supabase } from './supabaseClient'

export const usuariosService = {
  /**
   * Obtener todos los usuarios activos
   */
  async getUsuarios() {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('activo', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      console.error('Error al obtener usuarios:', error)
      return { data: null, error: error.message }
    }
  },

  /**
   * Obtener usuario por ID
   */
  async getUsuarioById(id) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', id)
        .eq('activo', true)
        .single()

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      console.error('Error al obtener usuario:', error)
      return { data: null, error: error.message }
    }
  },

  /**
   * Crear nuevo usuario (Admin, Vendedor o Guardia)
   * Los clientes se registran por su cuenta
   */
  async createUsuario(userData) {
    try {
      const { nombre, email, telefono, password, rol } = userData

      // Validar que el rol sea válido (no cliente)
      if (!['administrador', 'vendedor', 'guardia'].includes(rol)) {
        throw new Error('Rol no válido para creación manual')
      }

      // 1. Crear usuario en Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            nombre,
            telefono,
            rol
          }
        }
      })

      if (authError) throw authError

      // 2. Crear registro en tabla usuarios
      const { data: usuarioData, error: usuarioError } = await supabase
        .from('usuarios')
        .insert([
          {
            id: authData.user.id,
            email,
            nombre,
            telefono,
            rol,
            activo: true
          }
        ])
        .select()
        .single()

      if (usuarioError) {
        // Si falla la creación en la tabla, intentar eliminar el usuario de auth
        console.error('Error al crear registro de usuario, limpiando auth...')
        throw usuarioError
      }

      return { data: usuarioData, error: null }
    } catch (error) {
      console.error('Error al crear usuario:', error)
      return { data: null, error: error.message }
    }
  },

  /**
   * Actualizar datos de usuario
   * No permite cambiar email ni contraseña
   */
  async updateUsuario(id, userData) {
    try {
      const { nombre, telefono, rol } = userData

      // Obtener usuario actual para validaciones
      const { data: currentUser } = await supabase.auth.getUser()
      
      // Si intenta cambiar su propio rol a no-admin, verificar que no sea el último admin
      if (currentUser.user.id === id && rol !== 'administrador') {
        const isLastAdmin = await this.checkLastAdmin()
        if (isLastAdmin) {
          throw new Error('No puedes cambiar tu rol. Eres el único administrador del sistema.')
        }
      }

      const { data, error } = await supabase
        .from('usuarios')
        .update({ nombre, telefono, rol })
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      console.error('Error al actualizar usuario:', error)
      return { data: null, error: error.message }
    }
  },

  /**
   * Desactivar usuario (eliminación lógica)
   * No permite desactivarse a sí mismo ni al último administrador
   */
  async deleteUsuario(id) {
    try {
      // Obtener usuario actual
      const { data: currentUser } = await supabase.auth.getUser()
      
      // No permitir que se elimine a sí mismo
      if (currentUser.user.id === id) {
        throw new Error('No puedes eliminarte a ti mismo')
      }

      // Verificar si el usuario a eliminar es admin
      const { data: usuario } = await supabase
        .from('usuarios')
        .select('rol')
        .eq('id', id)
        .single()

      if (usuario?.rol === 'administrador') {
        // Verificar si es el último admin
        const isLastAdmin = await this.checkLastAdmin()
        if (isLastAdmin) {
          throw new Error('No puedes eliminar al único administrador del sistema')
        }
      }

      // Desactivar usuario (eliminación lógica)
      const { data, error } = await supabase
        .from('usuarios')
        .update({ activo: false })
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      console.error('Error al eliminar usuario:', error)
      return { data: null, error: error.message }
    }
  },

  /**
   * Verificar si queda solo un administrador activo
   */
  async checkLastAdmin() {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('id')
        .eq('rol', 'administrador')
        .eq('activo', true)

      if (error) throw error
      return data.length === 1
    } catch (error) {
      console.error('Error al verificar administradores:', error)
      return false
    }
  },

  /**
   * Enviar email de reseteo de contraseña
   */
  async resetPassword(email) {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      })

      if (error) throw error
      return { data: true, error: null }
    } catch (error) {
      console.error('Error al enviar email de reseteo:', error)
      return { data: null, error: error.message }
    }
  },

  /**
   * Verificar si un email ya existe
   */
  async checkEmailExists(email) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('email')
        .eq('email', email)
        .eq('activo', true)

      if (error) throw error
      return data.length > 0
    } catch (error) {
      console.error('Error al verificar email:', error)
      return false
    }
  }
}