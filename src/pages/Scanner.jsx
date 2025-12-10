import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Html5Qrcode } from 'html5-qrcode'

function Scanner() {
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [loginError, setLoginError] = useState('')
    const [scanning, setScanning] = useState(false)
    const [result, setResult] = useState(null)
    const [error, setError] = useState('')
    const scannerRef = useRef(null)
    const html5QrcodeRef = useRef(null)
    const navigate = useNavigate()

    // Check if already authenticated
    useEffect(() => {
        const token = localStorage.getItem('skatepark_vigilante_token')
        if (token) {
            setIsAuthenticated(true)
        }
    }, [])

    // Cleanup scanner on unmount
    useEffect(() => {
        return () => {
            if (html5QrcodeRef.current) {
                html5QrcodeRef.current.stop().catch(() => { })
            }
        }
    }, [])

    const handleLogin = async (e) => {
        e.preventDefault()
        setLoginError('')

        try {
            const response = await fetch('/api/auth/login/vigilante', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            })

            const data = await response.json()

            if (!response.ok) {
                setLoginError(data.error || 'Credenciales incorrectas')
                return
            }

            localStorage.setItem('skatepark_vigilante_token', data.token)
            setIsAuthenticated(true)
        } catch (err) {
            setLoginError('Error de conexión')
        }
    }

    const handleLogout = () => {
        localStorage.removeItem('skatepark_vigilante_token')
        setIsAuthenticated(false)
        if (html5QrcodeRef.current) {
            html5QrcodeRef.current.stop().catch(() => { })
        }
        setScanning(false)
    }

    const startScanning = async () => {
        setError('')
        setResult(null)

        try {
            html5QrcodeRef.current = new Html5Qrcode('scanner-container')

            await html5QrcodeRef.current.start(
                { facingMode: 'environment' },
                { fps: 10, qrbox: { width: 250, height: 250 } },
                onScanSuccess,
                () => { } // Ignore scan errors
            )

            setScanning(true)
        } catch (err) {
            setError('No se pudo acceder a la cámara. Verifica los permisos.')
        }
    }

    const stopScanning = async () => {
        if (html5QrcodeRef.current) {
            await html5QrcodeRef.current.stop()
            setScanning(false)
        }
    }

    const onScanSuccess = async (decodedText) => {
        // Stop scanning immediately
        await stopScanning()

        try {
            // Parse QR data
            const qrData = JSON.parse(decodedText)

            // Validate with backend
            const response = await fetch('/api/scanner/validate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: qrData.userId,
                    documentoNumero: qrData.documentoNumero
                })
            })

            const data = await response.json()
            setResult(data)

            // Auto-clear result after 5 seconds
            setTimeout(() => {
                setResult(null)
            }, 5000)
        } catch (err) {
            setResult({
                valid: false,
                status: 'ERROR',
                message: 'QR INVÁLIDO',
                user: null
            })

            setTimeout(() => {
                setResult(null)
            }, 3000)
        }
    }

    const clearResult = () => {
        setResult(null)
    }

    // Login View
    if (!isAuthenticated) {
        return (
            <div className="page">
                <div className="container">
                    <div className="page-header animate-slide-up">
                        <h1 className="page-title">🔒 Acceso Vigilante</h1>
                        <p className="page-subtitle">Scanner de Códigos QR</p>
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
                                    placeholder="Usuario"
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
                                    placeholder="Contraseña"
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

    // Scanner View
    return (
        <div className="page" style={{ background: 'var(--color-bg-primary)' }}>
            {/* Result Overlay */}
            {result && (
                <div
                    className={`scanner-result ${result.valid ? 'success' : 'error'}`}
                    onClick={clearResult}
                >
                    <div className="scanner-result-icon">
                        {result.valid ? '✅' : result.status === 'VETADO' ? '🚫' : '❌'}
                    </div>
                    <div className="scanner-result-message">
                        {result.message}
                    </div>
                    {result.user && (
                        <div className="scanner-result-info">
                            <p><strong>{result.user.nombre}</strong></p>
                            <p>{result.user.documento}</p>
                            {result.user.modalidad && (
                                <p style={{ marginTop: 'var(--space-sm)' }}>
                                    Modalidad: {result.user.modalidad}
                                </p>
                            )}
                        </div>
                    )}
                    <p style={{ marginTop: 'var(--space-xl)', opacity: 0.7 }}>
                        Toca para continuar
                    </p>
                </div>
            )}

            {/* Header */}
            <nav className="nav">
                <div className="nav-container">
                    <div className="nav-brand">
                        <span className="nav-brand-icon">📷</span>
                        <span>Scanner QR</span>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                        Salir
                    </button>
                </div>
            </nav>

            <div className="container" style={{ paddingTop: 'var(--space-xl)', textAlign: 'center' }}>
                <h2 style={{ marginBottom: 'var(--space-lg)' }}>
                    {scanning ? 'Escaneando...' : 'Scanner de Entrada'}
                </h2>

                {error && (
                    <div className="alert alert-error" style={{ marginBottom: 'var(--space-lg)', justifyContent: 'center' }}>
                        <span>⚠️</span>
                        <span>{error}</span>
                    </div>
                )}

                {/* Scanner Container */}
                <div className="scanner-wrapper" style={{ marginBottom: 'var(--space-xl)' }}>
                    <div
                        id="scanner-container"
                        ref={scannerRef}
                        style={{
                            width: '100%',
                            minHeight: scanning ? 'auto' : '300px',
                            background: 'var(--color-bg-elevated)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        {!scanning && (
                            <p style={{ color: 'var(--color-text-muted)' }}>
                                Cámara inactiva
                            </p>
                        )}
                    </div>
                </div>

                {/* Controls */}
                {!scanning ? (
                    <button className="btn btn-primary btn-lg" onClick={startScanning}>
                        📷 Activar Cámara
                    </button>
                ) : (
                    <button className="btn btn-secondary btn-lg" onClick={stopScanning}>
                        ⏹️ Detener Scanner
                    </button>
                )}

                <p style={{ marginTop: 'var(--space-xl)', color: 'var(--color-text-muted)' }}>
                    Apunta la cámara al código QR del usuario
                </p>
            </div>
        </div>
    )
}

export default Scanner
