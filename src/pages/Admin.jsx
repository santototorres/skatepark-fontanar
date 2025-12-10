import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'

// Register ChartJS components
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
)

function Admin() {
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [loginError, setLoginError] = useState('')
    const [activeTab, setActiveTab] = useState('usuarios')
    const [users, setUsers] = useState([])
    const [noShows, setNoShows] = useState({ noShows: [], fecha: '', count: 0 })
    const [stats, setStats] = useState(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [loading, setLoading] = useState(true)
    const [selectedUser, setSelectedUser] = useState(null)
    const navigate = useNavigate()

    // Check authentication
    useEffect(() => {
        const token = localStorage.getItem('skatepark_admin_token')
        if (token) {
            setIsAuthenticated(true)
        }
    }, [])

    // Load data when authenticated
    useEffect(() => {
        if (isAuthenticated) {
            loadData()
        }
    }, [isAuthenticated, activeTab])

    const loadData = async () => {
        setLoading(true)
        try {
            if (activeTab === 'usuarios') {
                const res = await fetch(`/api/admin/usuarios${searchTerm ? `?search=${searchTerm}` : ''}`)
                const data = await res.json()
                setUsers(data)
            } else if (activeTab === 'noshows') {
                const res = await fetch('/api/admin/noshows')
                const data = await res.json()
                setNoShows(data)
            } else if (activeTab === 'stats') {
                const res = await fetch('/api/admin/stats')
                const data = await res.json()
                setStats(data)
            }
        } catch (err) {
            console.error('Error loading data:', err)
        } finally {
            setLoading(false)
        }
    }

    const handleLogin = async (e) => {
        e.preventDefault()
        setLoginError('')

        try {
            const response = await fetch('/api/auth/login/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            })

            const data = await response.json()

            if (!response.ok) {
                setLoginError(data.error || 'Credenciales incorrectas')
                return
            }

            localStorage.setItem('skatepark_admin_token', data.token)
            setIsAuthenticated(true)
        } catch (err) {
            setLoginError('Error de conexión')
        }
    }

    const handleLogout = () => {
        localStorage.removeItem('skatepark_admin_token')
        setIsAuthenticated(false)
    }

    const handleSearch = (e) => {
        e.preventDefault()
        loadData()
    }

    const toggleUserStatus = async (userId, currentStatus) => {
        const newStatus = currentStatus === 'ACTIVO' ? 'VETADO' : 'ACTIVO'

        try {
            const res = await fetch(`/api/admin/usuarios/${userId}/estado`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ estado: newStatus })
            })

            if (res.ok) {
                setUsers(users.map(u =>
                    u.id === userId ? { ...u, estado: newStatus } : u
                ))
            }
        } catch (err) {
            console.error('Error updating status:', err)
        }
    }

    const markNoShow = async (reservationId) => {
        try {
            await fetch(`/api/admin/reservas/${reservationId}/noshow`, {
                method: 'PATCH'
            })
            loadData()
        } catch (err) {
            console.error('Error marking no-show:', err)
        }
    }

    // Login View
    if (!isAuthenticated) {
        return (
            <div className="page">
                <div className="container">
                    <div className="page-header animate-slide-up">
                        <h1 className="page-title">🔐 Panel de Administración</h1>
                        <p className="page-subtitle">Acceso restringido</p>
                    </div>

                    <div className="card card-glass animate-slide-up" style={{ maxWidth: '400px', margin: '0 auto' }}>
                        <form className="form" onSubmit={handleLogin}>
                            {loginError && (
                                <div className="alert alert-error">
                                    <span>⚠️</span>
                                    <span>{loginError}</span>
                                </div>
                            )}

                            <div className="form-group">
                                <label className="form-label">Usuario</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="admin"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Contraseña</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                />
                            </div>

                            <button type="submit" className="btn btn-primary btn-block btn-lg">
                                Ingresar
                            </button>
                        </form>
                    </div>

                    <p style={{ textAlign: 'center', marginTop: 'var(--space-xl)', color: 'var(--color-text-muted)' }}>
                        <a href="#" onClick={() => navigate('/login')}>← Volver al inicio</a>
                    </p>
                </div>
            </div>
        )
    }

    // Admin Dashboard
    return (
        <div className="page">
            {/* Header */}
            <nav className="nav">
                <div className="nav-container">
                    <div className="nav-brand">
                        <span className="nav-brand-icon">⚙️</span>
                        <span>Admin Panel</span>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                        Salir
                    </button>
                </div>
            </nav>

            <div className="container" style={{ paddingTop: 'var(--space-xl)' }}>
                {/* Tabs */}
                <div className="tabs">
                    <button
                        className={`tab ${activeTab === 'usuarios' ? 'active' : ''}`}
                        onClick={() => setActiveTab('usuarios')}
                    >
                        👥 Usuarios
                    </button>
                    <button
                        className={`tab ${activeTab === 'noshows' ? 'active' : ''}`}
                        onClick={() => setActiveTab('noshows')}
                    >
                        ⚠️ No-Shows
                    </button>
                    <button
                        className={`tab ${activeTab === 'stats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('stats')}
                    >
                        📊 Estadísticas
                    </button>
                </div>

                {/* Content */}
                {loading ? (
                    <div className="loading">
                        <div className="spinner"></div>
                    </div>
                ) : (
                    <>
                        {/* Users Tab */}
                        {activeTab === 'usuarios' && (
                            <div className="animate-fade-in">
                                {/* Search */}
                                <form className="search-bar" onSubmit={handleSearch}>
                                    <input
                                        type="text"
                                        className="search-input"
                                        placeholder="Buscar por documento o nombre..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                    <button type="submit" className="btn btn-primary">
                                        🔍 Buscar
                                    </button>
                                </form>

                                {/* Users Table */}
                                <div className="table-wrapper">
                                    <table className="table">
                                        <thead>
                                            <tr>
                                                <th>Nombre</th>
                                                <th>Documento</th>
                                                <th>Modalidad</th>
                                                <th>Estado</th>
                                                <th>Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {users.length === 0 ? (
                                                <tr>
                                                    <td colSpan="5" style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                                        No hay usuarios registrados
                                                    </td>
                                                </tr>
                                            ) : (
                                                users.map(user => (
                                                    <tr key={user.id}>
                                                        <td>
                                                            <span
                                                                className="user-name-link"
                                                                onClick={() => setSelectedUser(user)}
                                                            >
                                                                <strong>{user.nombre_completo}</strong>
                                                            </span>
                                                            <br />
                                                            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                                                                {user.telefono || 'Sin teléfono'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="badge badge-warning">{user.documento_tipo}</span>
                                                            <br />
                                                            {user.documento_numero}
                                                        </td>
                                                        <td>
                                                            <span className={`badge badge-${user.modalidad_principal.toLowerCase()}`}>
                                                                {user.modalidad_principal}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`badge ${user.estado === 'ACTIVO' ? 'badge-success' : 'badge-error'}`}>
                                                                {user.estado}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <button
                                                                className={`btn btn-sm ${user.estado === 'ACTIVO' ? 'btn-danger' : 'btn-success'}`}
                                                                onClick={() => toggleUserStatus(user.id, user.estado)}
                                                            >
                                                                {user.estado === 'ACTIVO' ? 'Vetar' : 'Activar'}
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {/* User Profile Modal */}
                                {selectedUser && (
                                    <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
                                        <div className="modal" onClick={(e) => e.stopPropagation()}>
                                            <div className="modal-header">
                                                <h3 className="modal-title">
                                                    <span>👤</span>
                                                    <span>Ficha de Usuario</span>
                                                </h3>
                                                <button
                                                    className="modal-close"
                                                    onClick={() => setSelectedUser(null)}
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                            <div className="modal-body">
                                                {/* Profile Header */}
                                                <div className="profile-header">
                                                    <div className="profile-avatar">
                                                        {selectedUser.nombre_completo.charAt(0).toUpperCase()}
                                                    </div>
                                                    <h2 className="profile-name">{selectedUser.nombre_completo}</h2>
                                                    <div className="profile-badges">
                                                        <span className={`badge badge-${selectedUser.modalidad_principal.toLowerCase()}`}>
                                                            {selectedUser.modalidad_principal}
                                                        </span>
                                                        <span className={`badge ${selectedUser.estado === 'ACTIVO' ? 'badge-success' : 'badge-error'}`}>
                                                            {selectedUser.estado}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Document Info */}
                                                <div className="profile-section">
                                                    <h4 className="profile-section-title">
                                                        <span>📋</span>
                                                        <span>Información de Documento</span>
                                                    </h4>
                                                    <div className="profile-grid">
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Tipo de Documento</div>
                                                            <div className="profile-field-value">{selectedUser.documento_tipo}</div>
                                                        </div>
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Número de Documento</div>
                                                            <div className="profile-field-value">{selectedUser.documento_numero}</div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Contact Info */}
                                                <div className="profile-section">
                                                    <h4 className="profile-section-title">
                                                        <span>📞</span>
                                                        <span>Información de Contacto</span>
                                                    </h4>
                                                    <div className="profile-grid">
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Teléfono</div>
                                                            <div className={`profile-field-value ${!selectedUser.telefono ? 'empty' : ''}`}>
                                                                {selectedUser.telefono || 'No registrado'}
                                                            </div>
                                                        </div>
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Email</div>
                                                            <div className={`profile-field-value ${!selectedUser.email ? 'empty' : ''}`}>
                                                                {selectedUser.email || 'No registrado'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Location Info */}
                                                <div className="profile-section">
                                                    <h4 className="profile-section-title">
                                                        <span>📍</span>
                                                        <span>Ubicación</span>
                                                    </h4>
                                                    <div className="profile-grid">
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Localidad</div>
                                                            <div className={`profile-field-value ${!selectedUser.localidad ? 'empty' : ''}`}>
                                                                {selectedUser.localidad || 'No registrado'}
                                                            </div>
                                                        </div>
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Dirección</div>
                                                            <div className={`profile-field-value ${!selectedUser.direccion ? 'empty' : ''}`}>
                                                                {selectedUser.direccion || 'No registrado'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Health Info */}
                                                <div className="profile-section">
                                                    <h4 className="profile-section-title">
                                                        <span>🏥</span>
                                                        <span>Información de Salud</span>
                                                    </h4>
                                                    <div className="profile-grid">
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Afiliación a Salud</div>
                                                            <div className="profile-field-value">
                                                                <span className={`badge ${selectedUser.afiliacion_salud ? 'badge-success' : 'badge-warning'}`}>
                                                                    {selectedUser.afiliacion_salud ? 'Sí' : 'No'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">EPS</div>
                                                            <div className={`profile-field-value ${!selectedUser.eps ? 'empty' : ''}`}>
                                                                {selectedUser.eps || 'No registrado'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Emergency Contact */}
                                                <div className="profile-section">
                                                    <h4 className="profile-section-title">
                                                        <span>🚨</span>
                                                        <span>Contacto de Emergencia</span>
                                                    </h4>
                                                    <div className="profile-grid">
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Nombre</div>
                                                            <div className={`profile-field-value ${!selectedUser.contacto_emergencia_nombre ? 'empty' : ''}`}>
                                                                {selectedUser.contacto_emergencia_nombre || 'No registrado'}
                                                            </div>
                                                        </div>
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Teléfono</div>
                                                            <div className={`profile-field-value ${!selectedUser.contacto_emergencia_numero ? 'empty' : ''}`}>
                                                                {selectedUser.contacto_emergencia_numero || 'No registrado'}
                                                            </div>
                                                        </div>
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Parentesco</div>
                                                            <div className={`profile-field-value ${!selectedUser.parentesco ? 'empty' : ''}`}>
                                                                {selectedUser.parentesco || 'No registrado'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Registration Date */}
                                                {selectedUser.created_at && (
                                                    <div className="profile-section">
                                                        <h4 className="profile-section-title">
                                                            <span>📅</span>
                                                            <span>Registro</span>
                                                        </h4>
                                                        <div className="profile-field">
                                                            <div className="profile-field-label">Fecha de Registro</div>
                                                            <div className="profile-field-value">
                                                                {new Date(selectedUser.created_at).toLocaleDateString('es-CO', {
                                                                    year: 'numeric',
                                                                    month: 'long',
                                                                    day: 'numeric',
                                                                    hour: '2-digit',
                                                                    minute: '2-digit'
                                                                })}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* No-Shows Tab */}
                        {activeTab === 'noshows' && (
                            <div className="animate-fade-in">
                                <div className="alert alert-warning" style={{ marginBottom: 'var(--space-lg)' }}>
                                    <span>ℹ️</span>
                                    <span>
                                        Mostrando reservas de ayer ({noShows.fecha}) con estado PENDIENTE.
                                        Estos usuarios posiblemente no asistieron.
                                    </span>
                                </div>

                                {noShows.count === 0 ? (
                                    <div className="card" style={{ textAlign: 'center' }}>
                                        <p style={{ color: 'var(--color-text-muted)' }}>
                                            ✅ No hay posibles no-shows para revisar
                                        </p>
                                    </div>
                                ) : (
                                    <div className="table-wrapper">
                                        <table className="table">
                                            <thead>
                                                <tr>
                                                    <th>Usuario</th>
                                                    <th>Documento</th>
                                                    <th>Modalidad</th>
                                                    <th>Estado Usuario</th>
                                                    <th>Acciones</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {noShows.noShows.map(item => (
                                                    <tr key={item.id}>
                                                        <td>{item.nombre_completo}</td>
                                                        <td>{item.documento_numero}</td>
                                                        <td>
                                                            <span className={`badge badge-${item.modalidad_dia.toLowerCase()}`}>
                                                                {item.modalidad_dia}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`badge ${item.user_estado === 'ACTIVO' ? 'badge-success' : 'badge-error'}`}>
                                                                {item.user_estado}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <button
                                                                className="btn btn-sm btn-secondary"
                                                                onClick={() => markNoShow(item.id)}
                                                                style={{ marginRight: 'var(--space-sm)' }}
                                                            >
                                                                Marcar No-Show
                                                            </button>
                                                            <button
                                                                className="btn btn-sm btn-danger"
                                                                onClick={() => toggleUserStatus(item.usuario_id, item.user_estado)}
                                                            >
                                                                Vetar
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Stats Tab */}
                        {activeTab === 'stats' && stats && (
                            <div className="animate-fade-in">
                                {/* Summary Cards */}
                                <div className="stats-grid" style={{ marginBottom: 'var(--space-xl)' }}>
                                    <div className="stat-card">
                                        <span className="stat-title">Usuarios Totales</span>
                                        <span className="stat-value">{stats.userStats.total}</span>
                                        <span className="stat-subtitle">
                                            {stats.userStats.activos} activos | {stats.userStats.vetados} vetados
                                        </span>
                                    </div>
                                    <div className="stat-card">
                                        <span className="stat-title">Reservas Hoy</span>
                                        <span className="stat-value">{stats.todayStats.total}</span>
                                        <span className="stat-subtitle">
                                            {stats.todayStats.asistieron} asistieron | {stats.todayStats.pendientes} pendientes
                                        </span>
                                    </div>
                                </div>

                                {/* Charts */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-xl)' }}>
                                    {/* Modality Chart */}
                                    <div className="card">
                                        <h3 style={{ marginBottom: 'var(--space-lg)' }}>Reservas por Modalidad</h3>
                                        {stats.byModality.length > 0 ? (
                                            <Doughnut
                                                data={{
                                                    labels: stats.byModality.map(m => m.modalidad_dia),
                                                    datasets: [{
                                                        data: stats.byModality.map(m => m.count),
                                                        backgroundColor: [
                                                            '#f97316', // BMX
                                                            '#06b6d4', // Skate
                                                            '#8b5cf6', // Roller
                                                            '#22c55e', // Scooter
                                                        ],
                                                        borderWidth: 0
                                                    }]
                                                }}
                                                options={{
                                                    plugins: {
                                                        legend: {
                                                            position: 'bottom',
                                                            labels: { color: '#a1a1aa' }
                                                        }
                                                    }
                                                }}
                                            />
                                        ) : (
                                            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center' }}>
                                                Sin datos
                                            </p>
                                        )}
                                    </div>

                                    {/* Attendance Chart */}
                                    <div className="card">
                                        <h3 style={{ marginBottom: 'var(--space-lg)' }}>Estado de Asistencia</h3>
                                        {stats.attendanceStats.length > 0 ? (
                                            <Doughnut
                                                data={{
                                                    labels: stats.attendanceStats.map(a =>
                                                        a.estado_asistencia === 'ASISTIO' ? 'Asistió' :
                                                            a.estado_asistencia === 'PENDIENTE' ? 'Pendiente' : 'No Show'
                                                    ),
                                                    datasets: [{
                                                        data: stats.attendanceStats.map(a => a.count),
                                                        backgroundColor: [
                                                            '#22c55e', // ASISTIO
                                                            '#f59e0b', // PENDIENTE
                                                            '#ef4444', // NO_SHOW
                                                        ],
                                                        borderWidth: 0
                                                    }]
                                                }}
                                                options={{
                                                    plugins: {
                                                        legend: {
                                                            position: 'bottom',
                                                            labels: { color: '#a1a1aa' }
                                                        }
                                                    }
                                                }}
                                            />
                                        ) : (
                                            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center' }}>
                                                Sin datos
                                            </p>
                                        )}
                                    </div>

                                    {/* Last 7 Days Chart */}
                                    <div className="card" style={{ gridColumn: 'span 2' }}>
                                        <h3 style={{ marginBottom: 'var(--space-lg)' }}>Reservas Últimos 7 Días</h3>
                                        {stats.last7Days.length > 0 ? (
                                            <Bar
                                                data={{
                                                    labels: stats.last7Days.map(d => d.fecha),
                                                    datasets: [{
                                                        label: 'Reservas',
                                                        data: stats.last7Days.map(d => d.count),
                                                        backgroundColor: 'rgba(124, 58, 237, 0.6)',
                                                        borderColor: '#7c3aed',
                                                        borderWidth: 2,
                                                        borderRadius: 8
                                                    }]
                                                }}
                                                options={{
                                                    responsive: true,
                                                    plugins: {
                                                        legend: { display: false }
                                                    },
                                                    scales: {
                                                        x: {
                                                            grid: { color: 'rgba(255,255,255,0.1)' },
                                                            ticks: { color: '#a1a1aa' }
                                                        },
                                                        y: {
                                                            grid: { color: 'rgba(255,255,255,0.1)' },
                                                            ticks: { color: '#a1a1aa' }
                                                        }
                                                    }
                                                }}
                                            />
                                        ) : (
                                            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center' }}>
                                                Sin datos
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}

export default Admin
