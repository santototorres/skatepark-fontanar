import { useState, useEffect, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../App'

const modalities = [
    { value: 'Skate', label: 'Skate', icon: '🛹' },
    { value: 'BMX', label: 'BMX', icon: '🚲' },
    { value: 'Roller', label: 'Roller', icon: '⛸️' },
    { value: 'Scooter', label: 'Scooter', icon: '🛴' }
]

function Reserva() {
    const { user, logout } = useContext(AuthContext)
    const navigate = useNavigate()
    const [todayInfo, setTodayInfo] = useState(null)
    const [reservation, setReservation] = useState(null)
    const [selectedModality, setSelectedModality] = useState(user?.modalidad_principal || 'Skate')
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [qrCode, setQrCode] = useState(null)

    // Fetch today's info and check existing reservation
    useEffect(() => {
        const fetchData = async () => {
            try {
                // Get today's info
                const infoRes = await fetch('/api/reservas/today-info')
                const infoData = await infoRes.json()
                setTodayInfo(infoData)

                // Check existing reservation
                const checkRes = await fetch(`/api/reservas/check/${user.id}`)
                const checkData = await checkRes.json()

                if (checkData.hasReservation) {
                    setReservation(checkData.reservation)
                    // Generate QR code
                    generateQR(user.id, user.documento_numero)
                }
            } catch (err) {
                setError('Error al cargar información')
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [user])

    const generateQR = async (userId, documentoNumero) => {
        // Create QR data payload
        const payload = JSON.stringify({ userId, documentoNumero })
        // Using a simple data URL approach for the QR
        // In production, this would come from the server using the qrcode package
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(payload)}`
        setQrCode(qrUrl)
    }

    const handleReserve = async () => {
        setError('')
        setSubmitting(true)

        try {
            const response = await fetch('/api/reservas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    usuario_id: user.id,
                    modalidad_dia: selectedModality
                })
            })

            const data = await response.json()

            if (!response.ok) {
                setError(data.error)
                if (data.reservation) {
                    setReservation(data.reservation)
                    generateQR(user.id, user.documento_numero)
                }
                return
            }

            setReservation(data.reservation)
            generateQR(user.id, user.documento_numero)

            // Refresh today info
            const infoRes = await fetch('/api/reservas/today-info')
            const infoData = await infoRes.json()
            setTodayInfo(infoData)
        } catch (err) {
            setError('Error de conexión')
        } finally {
            setSubmitting(false)
        }
    }

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        )
    }

    const isDisabled = (modality) => {
        if (!todayInfo?.isOperating) return true
        if (todayInfo.blockedModality === modality) return true
        return false
    }

    return (
        <div className="page">
            {/* Navigation */}
            <nav className="nav">
                <div className="nav-container">
                    <div className="nav-brand">
                        <span className="nav-brand-icon">🛹</span>
                        <span>Skatepark Fontanar</span>
                    </div>
                    <div className="nav-user">
                        <span style={{ color: 'var(--color-text-secondary)' }}>
                            Hola, <strong>{user.nombre_completo.split(' ')[0]}</strong>
                        </span>
                        <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                            Salir
                        </button>
                    </div>
                </div>
            </nav>

            <div className="container" style={{ paddingTop: 'var(--space-xl)' }}>
                {/* Status Banner */}
                {todayInfo && (
                    <div className={`alert ${todayInfo.isOperating ? 'alert-success' : 'alert-warning'}`}
                        style={{ marginBottom: 'var(--space-xl)', justifyContent: 'center' }}>
                        {todayInfo.isOperating ? (
                            <>
                                <span>📍</span>
                                <span>
                                    Hoy es <strong>{todayInfo.dayName}</strong> —
                                    Modalidades permitidas: <strong>{todayInfo.allowedModalities?.join(', ')}</strong>
                                </span>
                            </>
                        ) : (
                            <>
                                <span>🚫</span>
                                <span>El skatepark no opera hoy ({todayInfo.dayName}). Horario: Martes a Viernes.</span>
                            </>
                        )}
                    </div>
                )}

                {/* If already has reservation, show QR */}
                {reservation ? (
                    <div className="card card-glass animate-slide-up" style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'center' }}>
                        <div className="card-header">
                            <h2 className="card-title">✅ ¡Reserva Confirmada!</h2>
                            <p style={{ color: 'var(--color-text-muted)' }}>
                                Presenta este código QR en la entrada
                            </p>
                        </div>

                        {/* QR Code */}
                        <div className="qr-container" style={{ marginBottom: 'var(--space-xl)' }}>
                            {qrCode && (
                                <img
                                    src={qrCode}
                                    alt="Código QR de reserva"
                                    className="qr-code"
                                    style={{ width: '200px', height: '200px' }}
                                />
                            )}
                            <div className="qr-info">
                                <p className="qr-name">{user.nombre_completo}</p>
                                <p className="qr-document">{user.documento_tipo}: {user.documento_numero}</p>
                            </div>
                        </div>

                        {/* Reservation Details */}
                        <div style={{
                            padding: 'var(--space-lg)',
                            background: 'var(--color-bg-elevated)',
                            borderRadius: 'var(--radius-lg)',
                            marginBottom: 'var(--space-lg)'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-sm)' }}>
                                <span style={{ color: 'var(--color-text-muted)' }}>Fecha:</span>
                                <strong>{reservation.fecha}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-sm)' }}>
                                <span style={{ color: 'var(--color-text-muted)' }}>Modalidad:</span>
                                <span className={`badge badge-${reservation.modalidad_dia.toLowerCase()}`}>
                                    {reservation.modalidad_dia}
                                </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--color-text-muted)' }}>Estado:</span>
                                <span className={`badge ${reservation.estado_asistencia === 'ASISTIO' ? 'badge-success' : 'badge-warning'}`}>
                                    {reservation.estado_asistencia}
                                </span>
                            </div>
                        </div>

                        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                            Horario: 7:00 PM - 9:30 PM
                        </p>
                    </div>
                ) : (
                    /* Reservation Form */
                    <div className="card card-glass animate-slide-up" style={{ maxWidth: '600px', margin: '0 auto' }}>
                        <div className="card-header" style={{ textAlign: 'center' }}>
                            <h2 className="card-title">Reservar mi Cupo para Hoy</h2>
                            <p style={{ color: 'var(--color-text-muted)' }}>
                                Selecciona tu modalidad y confirma tu reserva
                            </p>
                        </div>

                        {/* Capacity Indicator */}
                        {todayInfo && todayInfo.isOperating && (
                            <div style={{ marginBottom: 'var(--space-xl)' }}>
                                <div className="capacity-bar">
                                    <div
                                        className={`capacity-fill ${todayInfo.currentCount / todayInfo.capacity > 0.8 ? 'warning' : ''} ${todayInfo.isFull ? 'full' : ''}`}
                                        style={{ width: `${(todayInfo.currentCount / todayInfo.capacity) * 100}%` }}
                                    ></div>
                                </div>
                                <div className="capacity-text">
                                    <span>{todayInfo.currentCount} / {todayInfo.capacity} personas</span>
                                    <span>{todayInfo.remainingSpots} cupos disponibles</span>
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="alert alert-error" style={{ marginBottom: 'var(--space-lg)' }}>
                                <span>⚠️</span>
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Modality Selection */}
                        {todayInfo?.isOperating && !todayInfo.isFull && (
                            <>
                                <h4 style={{ marginBottom: 'var(--space-md)' }}>Selecciona tu modalidad de hoy:</h4>
                                <div className="modality-grid" style={{ marginBottom: 'var(--space-xl)' }}>
                                    {modalities.map(mod => (
                                        <div
                                            key={mod.value}
                                            className={`modality-card ${selectedModality === mod.value ? 'selected' : ''} ${isDisabled(mod.value) ? 'disabled' : ''}`}
                                            data-modality={mod.value}
                                            onClick={() => !isDisabled(mod.value) && setSelectedModality(mod.value)}
                                        >
                                            <span className="modality-icon">{mod.icon}</span>
                                            <span className="modality-name">{mod.label}</span>
                                            {isDisabled(mod.value) && (
                                                <span style={{ fontSize: '0.75rem', color: 'var(--color-error)' }}>No disponible</span>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <button
                                    className="btn btn-primary btn-block btn-lg"
                                    onClick={handleReserve}
                                    disabled={submitting || isDisabled(selectedModality)}
                                >
                                    {submitting ? 'Reservando...' : '🎟️ Reservar mi Cupo para Hoy'}
                                </button>
                            </>
                        )}

                        {todayInfo?.isFull && (
                            <div className="alert alert-error" style={{ justifyContent: 'center' }}>
                                <span>😔</span>
                                <span>El cupo de hoy está lleno. Intenta mañana.</span>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default Reserva
