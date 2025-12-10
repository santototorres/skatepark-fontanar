const modalities = [
    { value: 'Skate', label: 'Skate', icon: '🛹' },
    { value: 'BMX', label: 'BMX', icon: '🚲' },
    { value: 'Roller', label: 'Roller', icon: '⛸️' },
    { value: 'Scooter', label: 'Scooter', icon: '🛴' }
]

function ModalitySelector({ selected, onChange, disabledModality, disabled }) {
    const isDisabled = (modality) => {
        if (disabled) return true
        if (disabledModality === modality) return true
        return false
    }

    return (
        <div className="modality-grid">
            {modalities.map(mod => (
                <div
                    key={mod.value}
                    className={`modality-card ${selected === mod.value ? 'selected' : ''} ${isDisabled(mod.value) ? 'disabled' : ''}`}
                    data-modality={mod.value}
                    onClick={() => !isDisabled(mod.value) && onChange(mod.value)}
                >
                    <span className="modality-icon">{mod.icon}</span>
                    <span className="modality-name">{mod.label}</span>
                    {isDisabled(mod.value) && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-error)' }}>No disponible</span>
                    )}
                </div>
            ))}
        </div>
    )
}

export default ModalitySelector
