import { useState, useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../App'

function Login() {
    const [documentoNumero, setDocumentoNumero] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const { login } = useContext(AuthContext)
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ documento_numero: documentoNumero })
            })

            const data = await response.json()

            if (!response.ok) {
                setError(data.error || 'Error al iniciar sesión')
                return
            }

            login(data.user, data.token)
            navigate('/reserva')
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
                    <h1 className="page-title">🛹 Skatepark Fontanar</h1>
                    <p className="page-subtitle">Sistema de Reservas</p>
                </div>

                <div className="card card-glass animate-slide-up" style={{ maxWidth: '450px', margin: '0 auto' }}>
                    <div className="card-header">
                        <h2 className="card-title">Iniciar Sesión</h2>
                        <p style={{ color: 'var(--color-text-muted)' }}>
                            Ingresa tu número de documento para continuar
                        </p>
                    </div>

                    <form className="form" onSubmit={handleSubmit}>
                        {error && (
                            <div className="alert alert-error">
                                <span>⚠️</span>
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="form-group">
                            <label className="form-label required">Número de Documento</label>
                            <input
                                type="text"
                                className="form-input"
                                value={documentoNumero}
                                onChange={(e) => setDocumentoNumero(e.target.value)}
                                placeholder="Ej: 1234567890"
                                required
                                autoFocus
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary btn-block btn-lg"
                            disabled={loading}
                        >
                            {loading ? 'Ingresando...' : 'Ingresar'}
                        </button>

                        <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                            ¿No tienes cuenta?{' '}
                            <Link to="/register">Regístrate aquí</Link>
                        </p>
                    </form>
                </div>

                <div style={{ textAlign: 'center', marginTop: 'var(--space-2xl)', color: 'var(--color-text-muted)' }}>
                    <p>Horario: Martes a Viernes, 7:00 PM - 9:30 PM</p>
                    <p style={{ marginTop: 'var(--space-sm)', fontSize: '0.875rem' }}>
                        <Link to="/scanner" style={{ marginRight: 'var(--space-lg)' }}>🔒 Acceso Vigilante</Link>
                        <Link to="/admin">🔒 Acceso Administrador</Link>
                    </p>
                </div>
            </div>
        </div>
    )
}

export default Login
