import express from 'express';
import db from '../db/database.js';

const router = express.Router();

// Helper function to get today's date in YYYY-MM-DD format
function getTodayDate() {
    const now = new Date();
    return now.toISOString().split('T')[0];
}

// Helper function to get day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
function getDayOfWeek(dateStr) {
    return new Date(dateStr + 'T12:00:00').getDay();
}

// Get daily capacity from config
function getDailyCapacity() {
    const config = db.prepare('SELECT valor FROM configuracion WHERE clave = ?').get('CUPO_DIARIO');
    return config ? parseInt(config.valor) : 70;
}

// Get reservation count for a specific date
function getReservationCount(fecha) {
    const result = db.prepare('SELECT COUNT(*) as count FROM reservas WHERE fecha = ?').get(fecha);
    return result.count;
}

// Business logic validations
function validateReservation(userId, fecha, modalidad_dia) {
    const errors = [];
    const today = getTodayDate();

    // 1. Check if user exists and is not vetado
    const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(userId);
    if (!user) {
        return { valid: false, error: 'Usuario no encontrado' };
    }
    if (user.estado === 'VETADO') {
        return { valid: false, error: 'Tu cuenta está vetada. No puedes hacer reservas.' };
    }

    // 2. Validate reservation window (only same-day reservations)
    if (fecha !== today) {
        return { valid: false, error: 'Solo puedes hacer reservas para el día de hoy.' };
    }

    // 3. Check if user already has a reservation for today
    const existingReservation = db.prepare(
        'SELECT * FROM reservas WHERE usuario_id = ? AND fecha = ?'
    ).get(userId, fecha);
    if (existingReservation) {
        return { valid: false, error: 'Ya tienes una reserva para hoy.', existingReservation };
    }

    // 4. Validate day of week (only Tue-Fri: 2,3,4,5)
    const dayOfWeek = getDayOfWeek(fecha);
    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

    if (dayOfWeek === 0 || dayOfWeek === 1 || dayOfWeek === 6) {
        return { valid: false, error: 'El skatepark no opera hoy. Horario: Martes a Viernes.' };
    }

    // 5. Validate modality/day rules
    // Tuesday (2) or Thursday (4): Skate, Roller, Scooter allowed. BMX blocked.
    // Wednesday (3) or Friday (5): BMX, Roller, Scooter allowed. Skate blocked.
    if ((dayOfWeek === 2 || dayOfWeek === 4) && modalidad_dia === 'BMX') {
        return {
            valid: false,
            error: `${dayNames[dayOfWeek]} es día de Skate, Roller y Scooter. BMX no está permitido hoy.`
        };
    }
    if ((dayOfWeek === 3 || dayOfWeek === 5) && modalidad_dia === 'Skate') {
        return {
            valid: false,
            error: `${dayNames[dayOfWeek]} es día de BMX, Roller y Scooter. Skate no está permitido hoy.`
        };
    }

    // 6. Check daily capacity
    const currentCount = getReservationCount(fecha);
    const capacity = getDailyCapacity();
    if (currentCount >= capacity) {
        return { valid: false, error: `El cupo de ${capacity} personas para hoy está lleno.` };
    }

    return { valid: true, user, remainingSpots: capacity - currentCount - 1 };
}

// Create reservation
router.post('/', (req, res) => {
    try {
        const { usuario_id, modalidad_dia } = req.body;
        const fecha = getTodayDate();

        if (!usuario_id || !modalidad_dia) {
            return res.status(400).json({ error: 'usuario_id y modalidad_dia son requeridos' });
        }

        // Validate business rules
        const validation = validateReservation(usuario_id, fecha, modalidad_dia);

        if (!validation.valid) {
            // If user already has reservation, return it
            if (validation.existingReservation) {
                return res.status(400).json({
                    error: validation.error,
                    reservation: validation.existingReservation
                });
            }
            return res.status(400).json({ error: validation.error });
        }

        // Create reservation
        const stmt = db.prepare(`
      INSERT INTO reservas (usuario_id, fecha, modalidad_dia)
      VALUES (?, ?, ?)
    `);
        const result = stmt.run(usuario_id, fecha, modalidad_dia);

        const reservation = db.prepare('SELECT * FROM reservas WHERE id = ?').get(result.lastInsertRowid);

        res.status(201).json({
            message: '¡Reserva creada exitosamente!',
            reservation,
            user: validation.user,
            remainingSpots: validation.remainingSpots
        });
    } catch (error) {
        console.error('Error al crear reserva:', error);
        res.status(500).json({ error: 'Error al crear reserva' });
    }
});

// Check if user has reservation for today
router.get('/check/:userId', (req, res) => {
    try {
        const { userId } = req.params;
        const today = getTodayDate();

        const reservation = db.prepare(`
      SELECT r.*, u.nombre_completo, u.documento_numero 
      FROM reservas r
      JOIN usuarios u ON r.usuario_id = u.id
      WHERE r.usuario_id = ? AND r.fecha = ?
    `).get(userId, today);

        if (reservation) {
            res.json({ hasReservation: true, reservation });
        } else {
            // Return current status info
            const dayOfWeek = getDayOfWeek(today);
            const currentCount = getReservationCount(today);
            const capacity = getDailyCapacity();

            res.json({
                hasReservation: false,
                todayInfo: {
                    fecha: today,
                    dayOfWeek,
                    currentCount,
                    capacity,
                    remainingSpots: capacity - currentCount
                }
            });
        }
    } catch (error) {
        console.error('Error al verificar reserva:', error);
        res.status(500).json({ error: 'Error al verificar reserva' });
    }
});

// Get today's info (capacity, current count, day rules)
router.get('/today-info', (req, res) => {
    try {
        const today = getTodayDate();
        const dayOfWeek = getDayOfWeek(today);
        const currentCount = getReservationCount(today);
        const capacity = getDailyCapacity();
        const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

        let allowedModalities = [];
        let blockedModality = null;
        let isOperating = true;

        if (dayOfWeek === 0 || dayOfWeek === 1 || dayOfWeek === 6) {
            isOperating = false;
        } else if (dayOfWeek === 2 || dayOfWeek === 4) {
            // Tuesday or Thursday
            allowedModalities = ['Skate', 'Roller', 'Scooter'];
            blockedModality = 'BMX';
        } else if (dayOfWeek === 3 || dayOfWeek === 5) {
            // Wednesday or Friday
            allowedModalities = ['BMX', 'Roller', 'Scooter'];
            blockedModality = 'Skate';
        }

        res.json({
            fecha: today,
            dayName: dayNames[dayOfWeek],
            dayOfWeek,
            isOperating,
            currentCount,
            capacity,
            remainingSpots: capacity - currentCount,
            isFull: currentCount >= capacity,
            allowedModalities,
            blockedModality
        });
    } catch (error) {
        console.error('Error al obtener info del día:', error);
        res.status(500).json({ error: 'Error al obtener información' });
    }
});

export default router;
