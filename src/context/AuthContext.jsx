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
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    let isMounted = true

    // ✅ OPTIMIZACIÓN 1: Verificar sesión inicial SOLO UNA VEZ
    const initializeAuth = async () => {
      try {
        // Obtener sesión directamente de Supabase (más rápido)
        const { data: { session } } = await supabase.auth.getSession()
        
        if (!isMounted) return

        if (session?.user) {
          // Hay sesión activa, obtener datos del usuario
          const result = await authService.getCurrentUser()
          if (isMounted && result.success) {
            setUser(result.user)
          } else {
            setUser(null)
          }
        } else {
          // No hay sesión
          setUser(null)
        }
      } catch (error) {
        console.error('Error al inicializar auth:', error)
        if (isMounted) setUser(null)
      } finally {
        if (isMounted) {
          setLoading(false)
          setInitialized(true)
        }
      }
    }

    initializeAuth()

    // ✅ OPTIMIZACIÓN 2: Listener optimizado que NO llama a checkUser
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted || !initialized) return

        console.log('Auth event:', event)

        // Solo actualizar en eventos específicos
        if (event === 'SIGNED_IN' && session?.user) {
          const result = await authService.getCurrentUser()
          if (isMounted && result.success) {
            setUser(result.user)
          }
        } else if (event === 'SIGNED_OUT') {
          if (isMounted) setUser(null)
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          // No necesitamos recargar el usuario completo en refresh
          console.log('Token refreshed')
        }
      }
    )

    // Cleanup
    return () => {
      isMounted = false
      subscription?.unsubscribe()
    }
  }, []) // ✅ Sin dependencias - solo se ejecuta UNA VEZ

  const login = async (email, password) => {
    try {
      setLoading(true)
      const result = await authService.login(email, password)
      if (result.success) {
        setUser(result.user)
      }
      return result
    } catch (error) {
      return { success: false, error: error.message }
    } finally {
      setLoading(false)
    }
  }

  const register = async (email, password, nombre, telefono) => {
    try {
      setLoading(true)
      const result = await authService.register(email, password, nombre, telefono)
      return result
    } catch (error) {
      return { success: false, error: error.message }
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    try {
      setLoading(true)
      const result = await authService.logout()
      if (result.success) {
        setUser(null)
      }
      return result
    } catch (error) {
      return { success: false, error: error.message }
    } finally {
      setLoading(false)
    }
  }

  const value = {
    user,
    login,
    register,
    logout,
    loading
  }

  // ✅ OPTIMIZACIÓN 3: No renderizar hijos hasta que termine la inicialización
  if (!initialized) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: '#000',
        color: '#00ff88'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '4px solid #333',
            borderTop: '4px solid #00ff88',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1rem'
          }}></div>
          <p>Iniciando...</p>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}