import React, { useState, useEffect } from 'react';
import { usuariosService } from '../../services/usuariosService';
import '../../assets/styles/usuarios.css';

const GestionUsuarios = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    password: '',
    rol: 'usuario',
    telefono: ''
  });
  const [mostrarPassword, setMostrarPassword] = useState(false);

  // Cargar usuarios al montar el componente
  useEffect(() => {
    cargarUsuarios();
  }, []);

  const cargarUsuarios = async () => {
    setCargando(true);
    const resultado = await usuariosService.getUsuarios();
    
    if (resultado.success) {
      setUsuarios(resultado.data);
    } else {
      mostrarMensaje('error', 'Error al cargar usuarios: ' + resultado.error);
    }
    setCargando(false);
  };

  const mostrarMensaje = (tipo, texto) => {
    setMensaje({ tipo, texto });
    setTimeout(() => setMensaje({ tipo: '', texto: '' }), 4000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const abrirModal = (usuario = null) => {
    if (usuario) {
      setModoEdicion(true);
      setUsuarioSeleccionado(usuario);
      setFormData({
        nombre: usuario.nombre,
        email: usuario.email,
        password: '', // No mostramos la contraseña al editar
        rol: usuario.rol,
        telefono: usuario.telefono || ''
      });
    } else {
      setModoEdicion(false);
      setUsuarioSeleccionado(null);
      setFormData({
        nombre: '',
        email: '',
        password: '',
        rol: 'usuario',
        telefono: ''
      });
    }
    setMostrarPassword(false);
    setMostrarModal(true);
  };

  const cerrarModal = () => {
    setMostrarModal(false);
    setModoEdicion(false);
    setUsuarioSeleccionado(null);
    setMostrarPassword(false);
    setFormData({
      nombre: '',
      email: '',
      password: '',
      rol: 'usuario',
      telefono: ''
    });
  };

  const validarFormulario = () => {
    if (!formData.nombre.trim()) {
      mostrarMensaje('error', 'El nombre es obligatorio');
      return false;
    }
    if (!formData.email.trim()) {
      mostrarMensaje('error', 'El email es obligatorio');
      return false;
    }
    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      mostrarMensaje('error', 'El formato del email no es válido');
      return false;
    }
    // Validar contraseña solo al crear (no al editar)
    if (!modoEdicion && !formData.password) {
      mostrarMensaje('error', 'La contraseña es obligatoria');
      return false;
    }
    if (!modoEdicion && formData.password.length < 6) {
      mostrarMensaje('error', 'La contraseña debe tener al menos 6 caracteres');
      return false;
    }
    return true;
  };

  const guardarUsuario = async () => {
    if (!validarFormulario()) return;

    setCargando(true);
    let resultado;

    if (modoEdicion) {
      // Al editar, solo enviar la contraseña si se ingresó una nueva
      const datosActualizar = { ...formData };
      if (!datosActualizar.password) {
        delete datosActualizar.password;
      }
      resultado = await usuariosService.updateUsuario(usuarioSeleccionado.id, datosActualizar);
    } else {
      resultado = await usuariosService.createUsuario(formData);
    }

    if (resultado.success) {
      mostrarMensaje('success', modoEdicion ? 'Usuario actualizado exitosamente' : 'Usuario creado exitosamente');
      await cargarUsuarios();
      cerrarModal();
    } else {
      mostrarMensaje('error', resultado.error);
    }
    setCargando(false);
  };

  const eliminarUsuario = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar este usuario? Esta acción no se puede deshacer.')) {
      return;
    }

    setCargando(true);
    const resultado = await usuariosService.deleteUsuario(id);

    if (resultado.success) {
      mostrarMensaje('success', 'Usuario eliminado exitosamente');
      await cargarUsuarios();
    } else {
      mostrarMensaje('error', 'Error al eliminar usuario: ' + resultado.error);
    }
    setCargando(false);
  };

  const usuariosFiltrados = usuarios.filter(u => 
    (u.nombre && u.nombre.toLowerCase().includes(busqueda.toLowerCase())) ||
    (u.email && u.email.toLowerCase().includes(busqueda.toLowerCase())) ||
    (u.telefono && u.telefono.toLowerCase().includes(busqueda.toLowerCase()))
  );

  const contarActivos = () => {
    // Como no tenemos campo "estado" en la BD, contamos todos los usuarios
    return usuarios.length;
  };

  const contarAdmins = () => {
    return usuarios.filter(u => u.rol === 'administrador').length;
  };

  const contarGuardias = () => {
    return usuarios.filter(u => u.rol === 'guardia').length;
  };

  return (
    <div className="gestion-usuarios-container">
      {/* Mensaje de notificación */}
      {mensaje.texto && (
        <div className={`mensaje-notificacion ${mensaje.tipo}`}>
          {mensaje.texto}
        </div>
      )}

      <div className="usuarios-header">
        <h1>Gestión de Usuarios</h1>
        <div className="header-actions">
          <div className="search-box">
            <input
              type="text"
              placeholder="Buscar usuario..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <button className="btn-nuevo" onClick={() => abrirModal()}>
            + Nuevo Usuario
          </button>
        </div>
      </div>

      <div className="usuarios-stats">
        <div className="stat-card">
          <div className="stat-icon usuarios-icon">👥</div>
          <div className="stat-info">
            <h3>{usuarios.length}</h3>
            <p>Total Usuarios</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon admins-icon">⭐</div>
          <div className="stat-info">
            <h3>{contarAdmins()}</h3>
            <p>Administradores</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon guardias-icon">🛡️</div>
          <div className="stat-info">
            <h3>{contarGuardias()}</h3>
            <p>Guardias</p>
          </div>
        </div>
      </div>

      <div className="usuarios-tabla-container">
        {cargando && usuarios.length === 0 ? (
          <div className="cargando">Cargando usuarios...</div>
        ) : usuariosFiltrados.length === 0 ? (
          <div className="sin-resultados">
            {busqueda ? 'No se encontraron usuarios con ese término de búsqueda' : 'No hay usuarios registrados'}
          </div>
        ) : (
          <table className="usuarios-tabla">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Email</th>
                <th>Teléfono</th>
                <th>Rol</th>
                <th>Fecha Registro</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuariosFiltrados.map(usuario => (
                <tr key={usuario.id}>
                  <td>{usuario.id.slice(0, 8)}...</td>
                  <td>{usuario.nombre}</td>
                  <td>{usuario.email}</td>
                  <td>{usuario.telefono || '-'}</td>
                  <td>
                    <span className={`rol-badge ${usuario.rol}`}>
                      {usuario.rol}
                    </span>
                  </td>
                  <td>{usuario.created_at ? new Date(usuario.created_at).toLocaleDateString() : '-'}</td>
                  <td className="acciones">
                    <button 
                      className="btn-accion editar"
                      onClick={() => abrirModal(usuario)}
                      title="Editar"
                      disabled={cargando}
                    >
                      ✎
                    </button>
                    <button 
                      className="btn-accion eliminar"
                      onClick={() => eliminarUsuario(usuario.id)}
                      title="Eliminar"
                      disabled={cargando}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {mostrarModal && (
        <div className="modal-overlay" onClick={cerrarModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{modoEdicion ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
              <button className="btn-cerrar" onClick={cerrarModal}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group form-group-full">
                  <label>Nombre Completo *</label>
                  <input
                    type="text"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleInputChange}
                    placeholder="Ingrese nombre completo"
                    disabled={cargando}
                  />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="correo@ejemplo.com"
                    disabled={cargando}
                  />
                </div>
                <div className="form-group">
                  <label>Teléfono</label>
                  <input
                    type="tel"
                    name="telefono"
                    value={formData.telefono}
                    onChange={handleInputChange}
                    placeholder="+591 7XXXXXXX"
                    disabled={cargando}
                  />
                </div>
                <div className="form-group form-group-full">
                  <label>{modoEdicion ? 'Contraseña (dejar vacío para no cambiar)' : 'Contraseña *'}</label>
                  <div className="password-input-container">
                    <input
                      type={mostrarPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder={modoEdicion ? "Nueva contraseña" : "Ingrese contraseña"}
                      disabled={cargando}
                    />
                    <button 
                      type="button"
                      className="btn-toggle-password"
                      onClick={() => setMostrarPassword(!mostrarPassword)}
                      disabled={cargando}
                    >
                      {mostrarPassword ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                  {!modoEdicion && (
                    <small className="password-hint">Mínimo 6 caracteres</small>
                  )}
                </div>
                <div className="form-group form-group-full">
                  <label>Rol *</label>
                  <select 
                    name="rol" 
                    value={formData.rol} 
                    onChange={handleInputChange}
                    disabled={cargando}
                  >
                    <option value="usuario">Usuario</option>
                    <option value="guardia">Guardia</option>
                    <option value="administrador">Administrador</option>
                  </select>
                </div>
              </div>
              <p className="form-nota">* Campos obligatorios</p>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-cancelar" 
                onClick={cerrarModal}
                disabled={cargando}
              >
                Cancelar
              </button>
              <button 
                className="btn-guardar" 
                onClick={guardarUsuario}
                disabled={cargando}
              >
                {cargando ? 'Guardando...' : (modoEdicion ? 'Actualizar' : 'Guardar')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionUsuarios;