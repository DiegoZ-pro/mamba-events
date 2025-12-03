import { supabase } from './supabaseClient'

export const authService = {
  async register(email, password, nombre, telefono) {
    try {
      console.log('Intentando registrar:', email)
      
      // 1. Crear usuario en Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password
      })

      if (authError) {
        console.error('Error en signUp:', authError)
        throw authError
      }

      console.log('Usuario creado en Auth:', authData.user.id)

      // 2. Crear perfil en tabla usuarios
      const { data: userData, error: userError } = await supabase
        .from('usuarios')
        .insert([
          {
            id: authData.user.id,
            email,
            nombre,
            telefono,
            rol: 'cliente'
          }
        ])
        .select()
        .single()

      if (userError) {
        console.error('Error al crear perfil:', userError)
        throw userError
      }

      console.log('Perfil creado:', userData)
      return { success: true, data: userData }
    } catch (error) {
      console.error('Error en register:', error)
      return { success: false, error: error.message }
    }
  },

  async login(email, password) {
    try {
      console.log('Intentando login:', email)
      
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (authError) {
        console.error('Error en login:', authError)
        throw authError
      }

      console.log('Login exitoso:', authData.user.id)

      // Obtener datos del usuario desde la tabla usuarios
      const { data: userData, error: userError } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', authData.user.id)
        .single()

      if (userError) {
        console.error('Error al obtener perfil:', userError)
        throw userError
      }

      console.log('Perfil obtenido:', userData)
      return { success: true, user: userData }
    } catch (error) {
      console.error('Error en login:', error)
      return { success: false, error: error.message }
    }
  },

  async logout() {
    try {
      console.log('Cerrando sesión...')
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      console.log('Sesión cerrada')
      return { success: true }
    } catch (error) {
      console.error('Error en logout:', error)
      return { success: false, error: error.message }
    }
  },

  async getCurrentUser() {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      
      // Si el error es "Auth session missing", es normal - no hay sesión
      if (authError) {
        if (authError.message === 'Auth session missing!') {
          console.log('No hay sesión activa (normal)')
          return { success: false, user: null }
        }
        throw authError
      }
      
      if (!user) {
        console.log('No hay usuario autenticado')
        return { success: false, user: null }
      }

      const { data: userData, error: userError } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', user.id)
        .single()

      if (userError) {
        console.error('Error al obtener perfil del usuario:', userError)
        throw userError
      }

      console.log('Usuario autenticado:', userData.email)
      return { success: true, user: userData }
    } catch (error) {
      console.error('Error en getCurrentUser:', error)
      return { success: false, error: error?.message || 'Error desconocido' }
    }
  }
}