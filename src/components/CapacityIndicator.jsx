import { useState, useEffect } from 'react'

function CapacityIndicator({ current, total }) {
    const percentage = (current / total) * 100
    const isWarning = percentage > 80
    const isFull = percentage >= 100

    return (
        <div style={{ marginBottom: 'var(--space-lg)' }}>
            <div className="capacity-bar">
                <div
                    className={`capacity-fill ${isWarning ? 'warning' : ''} ${isFull ? 'full' : ''}`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                ></div>
            </div>
            <div className="capacity-text">
                <span>{current} / {total} personas</span>
                <span>{Math.max(0, total - current)} cupos disponibles</span>
            </div>
        </div>
    )
}

export default CapacityIndicator
