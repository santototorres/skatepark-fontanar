import { useState, useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../App'

const documentTypes = [
    { value: 'CC', label: 'Cédula de Ciudadanía' },
    { value: 'TI', label: 'Tarjeta de Identidad' },
    { value: 'CE', label: 'Cédula de Extranjería' },
    { value: 'PPT', label: 'Permiso de Protección Temporal' }
]

const modalities = [
    { value: 'Skate', label: 'Skate', icon: '🛹' },
    { value: 'BMX', label: 'BMX', icon: '🚲' },
    { value: 'Roller', label: 'Roller', icon: '⛸️' },
    { value: 'Scooter', label: 'Scooter', icon: '🛴' }
]

function Register() {
    const [formData, setFormData] = useState({
        nombre_completo: '',
        documento_numero: '',
        documento_tipo: 'CC',
        modalidad_principal: 'Skate',
        telefono: '',
        email: '',
        localidad: '',
        direccion: '',
        afiliacion_salud: false,
        eps: '',
        contacto_emergencia_nombre: '',
        contacto_emergencia_numero: '',
        parentesco: ''
    })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const { login } = useContext(AuthContext)
    const navigate = useNavigate()

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            const data = await response.json()

            if (!response.ok) {
                setError(data.error || 'Error al registrar')
                return
            }

            // Auto login after registration
            const loginRes = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ documento_numero: formData.documento_numero })
            })
            const loginData = await loginRes.json()

            if (loginRes.ok) {
                login(loginData.user, loginData.token)
                navigate('/reserva')
            }
        } catch (err) {
            setError('Error de conexión. Intenta de nuevo.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="page">
            <div className="container">
                <div className="page-header animate-slide-up">
                    <h1 className="page-title">🛹 Registro de Usuario</h1>
                    <p className="page-subtitle">Completa tus datos para reservar tu cupo</p>
                </div>

                <div className="card card-glass animate-slide-up" style={{ maxWidth: '700px', margin: '0 auto' }}>
                    <form className="form" onSubmit={handleSubmit}>
                        {error && (
                            <div className="alert alert-error">
                                <span>⚠️</span>
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Personal Info */}
                        <h3 style={{ marginBottom: 'var(--space-md)' }}>👤 Información Personal</h3>

                        <div className="form-group">
                            <label className="form-label required">Nombre Completo</label>
                            <input
                                type="text"
                                name="nombre_completo"
                                className="form-input"
                                value={formData.nombre_completo}
                                onChange={handleChange}
                                placeholder="Juan Pérez García"
                                required
                            />
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label required">Tipo de Documento</label>
                                <select
                                    name="documento_tipo"
                                    className="form-select"
                                    value={formData.documento_tipo}
                                    onChange={handleChange}
                                    required
                                >
                                    {documentTypes.map(type => (
                                        <option key={type.value} value={type.value}>{type.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="form-label required">Número de Documento</label>
                                <input
                                    type="text"
                                    name="documento_numero"
                                    className="form-input"
                                    value={formData.documento_numero}
                                    onChange={handleChange}
                                    placeholder="1234567890"
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Teléfono</label>
                                <input
                                    type="tel"
                                    name="telefono"
                                    className="form-input"
                                    value={formData.telefono}
                                    onChange={handleChange}
                                    placeholder="3001234567"
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Email</label>
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="correo@ejemplo.com"
                                />
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Localidad</label>
                                <input
                                    type="text"
                                    name="localidad"
                                    className="form-input"
                                    value={formData.localidad}
                                    onChange={handleChange}
                                    placeholder="Fontanar del Río"
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Dirección</label>
                                <input
                                    type="text"
                                    name="direccion"
                                    className="form-input"
                                    value={formData.direccion}
                                    onChange={handleChange}
                                    placeholder="Calle 123 #45-67"
                                />
                            </div>
                        </div>

                        {/* Modality */}
                        <h3 style={{ marginTop: 'var(--space-lg)', marginBottom: 'var(--space-md)' }}>
                            🎯 Modalidad Principal
                        </h3>

                        <div className="modality-grid">
                            {modalities.map(mod => (
                                <div
                                    key={mod.value}
                                    className={`modality-card ${formData.modalidad_principal === mod.value ? 'selected' : ''}`}
                                    data-modality={mod.value}
                                    onClick={() => setFormData(prev => ({ ...prev, modalidad_principal: mod.value }))}
                                >
                                    <span className="modality-icon">{mod.icon}</span>
                                    <span className="modality-name">{mod.label}</span>
                                </div>
                            ))}
                        </div>

                        {/* Health Info */}
                        <h3 style={{ marginTop: 'var(--space-lg)', marginBottom: 'var(--space-md)' }}>
                            🏥 Información de Salud
                        </h3>

                        <label className="form-checkbox">
                            <input
                                type="checkbox"
                                name="afiliacion_salud"
                                checked={formData.afiliacion_salud}
                                onChange={handleChange}
                            />
                            Tengo afiliación a salud
                        </label>

                        {formData.afiliacion_salud && (
                            <div className="form-group" style={{ marginTop: 'var(--space-md)' }}>
                                <label className="form-label">EPS</label>
                                <input
                                    type="text"
                                    name="eps"
                                    className="form-input"
                                    value={formData.eps}
                                    onChange={handleChange}
                                    placeholder="Nombre de la EPS"
                                />
                            </div>
                        )}

                        {/* Emergency Contact */}
                        <h3 style={{ marginTop: 'var(--space-lg)', marginBottom: 'var(--space-md)' }}>
                            📞 Contacto de Emergencia
                        </h3>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Nombre del Contacto</label>
                                <input
                                    type="text"
                                    name="contacto_emergencia_nombre"
                                    className="form-input"
                                    value={formData.contacto_emergencia_nombre}
                                    onChange={handleChange}
                                    placeholder="María García"
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Teléfono del Contacto</label>
                                <input
                                    type="tel"
                                    name="contacto_emergencia_numero"
                                    className="form-input"
                                    value={formData.contacto_emergencia_numero}
                                    onChange={handleChange}
                                    placeholder="3009876543"
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Parentesco</label>
                            <select
                                name="parentesco"
                                className="form-select"
                                value={formData.parentesco}
                                onChange={handleChange}
                            >
                                <option value="">Seleccionar...</option>
                                <option value="Madre">Madre</option>
                                <option value="Padre">Padre</option>
                                <option value="Hermano/a">Hermano/a</option>
                                <option value="Esposo/a">Esposo/a</option>
                                <option value="Hijo/a">Hijo/a</option>
                                <option value="Otro">Otro</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary btn-block btn-lg"
                            disabled={loading}
                            style={{ marginTop: 'var(--space-lg)' }}
                        >
                            {loading ? 'Registrando...' : 'Completar Registro'}
                        </button>

                        <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                            ¿Ya tienes cuenta?{' '}
                            <Link to="/login">Inicia sesión aquí</Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default Register
