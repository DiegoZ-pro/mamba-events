import { createContext, useContext, useState, useEffect } from 'react'
import { authService } from '../services/authService'
import { supabase } from '../services/supabaseClient'

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkUser()

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth event:', event, session?.user?.email)
        
        if (event === 'SIGNED_IN' && session?.user) {
          const result = await authService.getCurrentUser()
          if (result.success) {
            setUser(result.user)
          } else {
            console.error('Error al obtener usuario:', result.error)
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null)
        }
        setLoading(false)
      }
    )

    return () => {
      authListener?.subscription.unsubscribe()
    }
  }, [])

  const checkUser = async () => {
    try {
      console.log('Verificando sesión...')
      const result = await authService.getCurrentUser()
      
      if (result.success) {
        console.log('Usuario encontrado:', result.user.email)
        setUser(result.user)
      } else {
        console.log('No hay sesión activa')
        setUser(null)
      }
    } catch (error) {
      console.error('Error en checkUser:', error)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (email, password) => {
    try {
      const result = await authService.login(email, password)
      if (result.success) {
        setUser(result.user)
      }
      return result
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  const register = async (email, password, nombre, telefono) => {
    try {
      const result = await authService.register(email, password, nombre, telefono)
      return result
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  const logout = async () => {
    try {
      const result = await authService.logout()
      if (result.success) {
        setUser(null)
      }
      return result
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  const value = {
    user,
    login,
    register,
    logout,
    loading
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}