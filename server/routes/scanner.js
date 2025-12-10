import express from 'express';
import db from '../db/database.js';

const router = express.Router();

// Helper function to get today's date
function getTodayDate() {
    return new Date().toISOString().split('T')[0];
}

// Validate QR and mark attendance
router.post('/validate', (req, res) => {
    try {
        const { userId, documentoNumero } = req.body;

        if (!userId || !documentoNumero) {
            return res.status(400).json({
                valid: false,
                status: 'ERROR',
                message: 'Datos del QR incompletos'
            });
        }

        // Find user
        const user = db.prepare('SELECT * FROM usuarios WHERE id = ? AND documento_numero = ?')
            .get(userId, documentoNumero);

        if (!user) {
            return res.json({
                valid: false,
                status: 'ERROR',
                message: 'Usuario no encontrado'
            });
        }

        // Check if user is vetado
        if (user.estado === 'VETADO') {
            return res.json({
                valid: false,
                status: 'VETADO',
                message: 'USUARIO VETADO',
                user: { nombre: user.nombre_completo, documento: user.documento_numero }
            });
        }

        const today = getTodayDate();

        // Find today's reservation
        const reservation = db.prepare(`
      SELECT * FROM reservas 
      WHERE usuario_id = ? AND fecha = ?
    `).get(userId, today);

        if (!reservation) {
            return res.json({
                valid: false,
                status: 'SIN_RESERVA',
                message: 'SIN RESERVA PARA HOY',
                user: { nombre: user.nombre_completo, documento: user.documento_numero }
            });
        }

        // Check if already attended
        if (reservation.estado_asistencia === 'ASISTIO') {
            return res.json({
                valid: false,
                status: 'YA_INGRESO',
                message: 'YA INGRESÓ HOY',
                user: { nombre: user.nombre_completo, documento: user.documento_numero }
            });
        }

        // Update attendance status to ASISTIO
        db.prepare(`
      UPDATE reservas SET estado_asistencia = 'ASISTIO' WHERE id = ?
    `).run(reservation.id);

        res.json({
            valid: true,
            status: 'PERMITIDO',
            message: 'INGRESO PERMITIDO',
            user: {
                nombre: user.nombre_completo,
                documento: user.documento_numero,
                modalidad: reservation.modalidad_dia
            },
            reservation: { ...reservation, estado_asistencia: 'ASISTIO' }
        });
    } catch (error) {
        console.error('Error al validar QR:', error);
        res.status(500).json({
            valid: false,
            status: 'ERROR',
            message: 'Error al validar'
        });
    }
});

export default router;
