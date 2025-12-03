import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import Header from '../../components/Header'
import { usuariosService } from '../../services/usuariosService'
import { Search, Edit, Key, Trash2, X } from 'lucide-react'
import '../../assets/styles/usuarios.css'

export default function GestionUsuarios() {
  const { user } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingUsuario, setEditingUsuario] = useState(null)
  const [filtroRol, setFiltroRol] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    telefono: '',
    password: '',
    confirmPassword: '',
    rol: 'vendedor'
  })
  const [formErrors, setFormErrors] = useState({})

  // Cargar usuarios al montar
  useEffect(() => {
    loadUsuarios()
  }, [])

  // Cargar lista de usuarios
  const loadUsuarios = async () => {
    setLoading(true)
    setError('')
    const { data, error } = await usuariosService.getUsuarios()
    
    if (error) {
      setError('Error al cargar usuarios: ' + error)
    } else {
      setUsuarios(data || [])
    }
    
    setLoading(false)
  }

  // Filtrar usuarios según búsqueda y rol
  const usuariosFiltrados = usuarios.filter(usuario => {
    const matchRol = filtroRol === 'todos' || usuario.rol === filtroRol
    const matchBusqueda = busqueda === '' || 
      usuario.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      usuario.email.toLowerCase().includes(busqueda.toLowerCase())
    
    return matchRol && matchBusqueda
  })

  // Abrir modal para crear
  const handleNuevoUsuario = () => {
    setEditingUsuario(null)
    setFormData({
      nombre: '',
      email: '',
      telefono: '',
      password: '',
      confirmPassword: '',
      rol: 'vendedor'
    })
    setFormErrors({})
    setShowModal(true)
  }

  // Abrir modal para editar
  const handleEditarUsuario = (usuario) => {
    setEditingUsuario(usuario)
    setFormData({
      nombre: usuario.nombre,
      email: usuario.email,
      telefono: usuario.telefono,
      password: '',
      confirmPassword: '',
      rol: usuario.rol
    })
    setFormErrors({})
    setShowModal(true)
  }

  // Validar formulario
  const validateForm = async () => {
    const errors = {}

    // Validar nombre
    if (!formData.nombre.trim()) {
      errors.nombre = 'El nombre es obligatorio'
    }

    // Validar email solo al crear
    if (!editingUsuario) {
      if (!formData.email.trim()) {
        errors.email = 'El email es obligatorio'
      } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
        errors.email = 'Email inválido'
      } else {
        // Verificar si el email ya existe
        const exists = await usuariosService.checkEmailExists(formData.email)
        if (exists) {
          errors.email = 'Este email ya está registrado'
        }
      }
    }

    // Validar teléfono
    if (!formData.telefono.trim()) {
      errors.telefono = 'El teléfono es obligatorio'
    }

    // Validar contraseña solo al crear
    if (!editingUsuario) {
      if (!formData.password) {
        errors.password = 'La contraseña es obligatoria'
      } else if (formData.password.length < 6) {
        errors.password = 'La contraseña debe tener al menos 6 caracteres'
      }

      if (!formData.confirmPassword) {
        errors.confirmPassword = 'Confirma la contraseña'
      } else if (formData.password !== formData.confirmPassword) {
        errors.confirmPassword = 'Las contraseñas no coinciden'
      }
    }

    // Validar rol
    if (!formData.rol) {
      errors.rol = 'Selecciona un rol'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Manejar envío del formulario
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    // Validar formulario
    const isValid = await validateForm()
    if (!isValid) return

    setLoading(true)

    if (editingUsuario) {
      // Actualizar usuario existente
      const { data, error } = await usuariosService.updateUsuario(editingUsuario.id, {
        nombre: formData.nombre,
        telefono: formData.telefono,
        rol: formData.rol
      })

      if (error) {
        setError(error)
      } else {
        setSuccess('Usuario actualizado exitosamente')
        setShowModal(false)
        loadUsuarios()
      }
    } else {
      // Crear nuevo usuario
      const { data, error } = await usuariosService.createUsuario({
        nombre: formData.nombre,
        email: formData.email,
        telefono: formData.telefono,
        password: formData.password,
        rol: formData.rol
      })

      if (error) {
        setError(error)
      } else {
        setSuccess('Usuario creado exitosamente')
        setShowModal(false)
        loadUsuarios()
      }
    }

    setLoading(false)

    // Limpiar mensaje después de 3 segundos
    setTimeout(() => {
      setSuccess('')
    }, 3000)
  }

  // Manejar eliminación de usuario
  const handleEliminarUsuario = async (usuario) => {
    // Confirmación
    const confirmar = window.confirm(
      `¿Estás seguro de eliminar a ${usuario.nombre}?\n\nEsta acción marcará al usuario como inactivo.`
    )

    if (!confirmar) return

    setLoading(true)
    setError('')
    
    const { data, error } = await usuariosService.deleteUsuario(usuario.id)

    if (error) {
      setError(error)
    } else {
      setSuccess('Usuario eliminado exitosamente')
      loadUsuarios()
    }

    setLoading(false)

    // Limpiar mensaje después de 3 segundos
    setTimeout(() => {
      setSuccess('')
    }, 3000)
  }

  // Resetear contraseña
  const handleResetPassword = async (email) => {
    const confirmar = window.confirm(
      `¿Enviar email de recuperación de contraseña a ${email}?`
    )

    if (!confirmar) return

    setLoading(true)
    const { error } = await usuariosService.resetPassword(email)

    if (error) {
      setError(error)
    } else {
      setSuccess('Email de recuperación enviado')
    }

    setLoading(false)

    setTimeout(() => {
      setSuccess('')
    }, 3000)
  }

  // Obtener color del badge según rol
  const getRolBadgeClass = (rol) => {
    switch(rol) {
      case 'administrador': return 'badge-admin'
      case 'vendedor': return 'badge-vendedor'
      case 'guardia': return 'badge-guardia'
      case 'cliente': return 'badge-cliente'
      default: return 'badge-default'
    }
  }

  // Obtener iniciales del nombre
  const getIniciales = (nombre) => {
    return nombre
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  // Formatear fecha
  const formatFecha = (fecha) => {
    return new Date(fecha).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <div className="page-container">
      <Header title="Gestión de Usuarios" />

      <div className="page-content">
        {/* Mensajes de éxito y error */}
        {success && (
          <div className="alert alert-success">{success}</div>
        )}
        {error && (
          <div className="alert alert-error">{error}</div>
        )}

        {/* Filtros y botón nuevo */}
        <div className="usuarios-header">
          <div className="usuarios-filtros">
            <div className="search-box">
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#666' }} />
              <input
                type="text"
                placeholder="Buscar por nombre o email..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="input-search"
                style={{ paddingLeft: '40px' }}
              />
            </div>

            <select
              value={filtroRol}
              onChange={(e) => setFiltroRol(e.target.value)}
              className="select-filtro"
            >
              <option value="todos">Todos los roles</option>
              <option value="administrador">Administrador</option>
              <option value="vendedor">Vendedor</option>
              <option value="guardia">Guardia</option>
              <option value="cliente">Cliente</option>
            </select>
          </div>

          <button
            onClick={handleNuevoUsuario}
            className="btn btn-primary"
          >
            + Nuevo Usuario
          </button>
        </div>

        {/* Tabla de usuarios */}
        {loading && usuarios.length === 0 ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Cargando usuarios...</p>
          </div>
        ) : usuariosFiltrados.length === 0 ? (
          <div className="empty-state">
            <p>No se encontraron usuarios</p>
            {busqueda && (
              <button 
                onClick={() => setBusqueda('')}
                className="btn btn-secondary"
              >
                Limpiar búsqueda
              </button>
            )}
          </div>
        ) : (
          <div className="usuarios-table-container">
            <table className="usuarios-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Rol</th>
                  <th>Fecha</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map(usuario => (
                  <tr key={usuario.id}>
                    <td>
                      <div className="usuario-info">
                        <div className="usuario-avatar">
                          {getIniciales(usuario.nombre)}
                        </div>
                        <span className="usuario-nombre">{usuario.nombre}</span>
                      </div>
                    </td>
                    <td>{usuario.email}</td>
                    <td>{usuario.telefono}</td>
                    <td>
                      <span className={`badge ${getRolBadgeClass(usuario.rol)}`}>
                        {usuario.rol}
                      </span>
                    </td>
                    <td>{formatFecha(usuario.created_at)}</td>
                    <td>
                      <div className="acciones">
                        <button
                          onClick={() => handleEditarUsuario(usuario)}
                          className="btn-icon btn-edit"
                          title="Editar"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleResetPassword(usuario.email)}
                          className="btn-icon btn-reset"
                          title="Resetear contraseña"
                        >
                          <Key size={16} />
                        </button>
                        <button
                          onClick={() => handleEliminarUsuario(usuario)}
                          className="btn-icon btn-delete"
                          title="Eliminar"
                          disabled={usuario.id === user?.id}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de formulario */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingUsuario ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
              <button
                onClick={() => setShowModal(false)}
                className="modal-close"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="usuario-form">
              <div className="form-group">
                <label>Nombre completo *</label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                  className={formErrors.nombre ? 'input-error' : ''}
                />
                {formErrors.nombre && (
                  <span className="error-message">{formErrors.nombre}</span>
                )}
              </div>

              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  disabled={!!editingUsuario}
                  className={formErrors.email ? 'input-error' : ''}
                />
                {formErrors.email && (
                  <span className="error-message">{formErrors.email}</span>
                )}
                {editingUsuario && (
                  <span className="help-text">El email no puede modificarse</span>
                )}
              </div>

              <div className="form-group">
                <label>Teléfono *</label>
                <input
                  type="tel"
                  value={formData.telefono}
                  onChange={(e) => setFormData({...formData, telefono: e.target.value})}
                  className={formErrors.telefono ? 'input-error' : ''}
                />
                {formErrors.telefono && (
                  <span className="error-message">{formErrors.telefono}</span>
                )}
              </div>

              {!editingUsuario && (
                <>
                  <div className="form-group">
                    <label>Contraseña *</label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      className={formErrors.password ? 'input-error' : ''}
                    />
                    {formErrors.password && (
                      <span className="error-message">{formErrors.password}</span>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Confirmar contraseña *</label>
                    <input
                      type="password"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                      className={formErrors.confirmPassword ? 'input-error' : ''}
                    />
                    {formErrors.confirmPassword && (
                      <span className="error-message">{formErrors.confirmPassword}</span>
                    )}
                  </div>
                </>
              )}

              <div className="form-group">
                <label>Rol *</label>
                <select
                  value={formData.rol}
                  onChange={(e) => setFormData({...formData, rol: e.target.value})}
                  className={formErrors.rol ? 'input-error' : ''}
                >
                  <option value="vendedor">Vendedor</option>
                  <option value="guardia">Guardia</option>
                  <option value="administrador">Administrador</option>
                </select>
                {formErrors.rol && (
                  <span className="error-message">{formErrors.rol}</span>
                )}
                <span className="help-text">
                  Los clientes se registran por su cuenta
                </span>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary"
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Guardando...' : editingUsuario ? 'Actualizar' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}