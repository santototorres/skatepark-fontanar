import express from 'express';
import db from '../db/database.js';

const router = express.Router();

// Helper functions
function getTodayDate() {
    return new Date().toISOString().split('T')[0];
}

function getYesterdayDate() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().split('T')[0];
}

// Get all users with optional search
router.get('/usuarios', (req, res) => {
    try {
        const { search, estado } = req.query;

        let query = 'SELECT * FROM usuarios WHERE 1=1';
        const params = [];

        if (search) {
            query += ' AND (documento_numero LIKE ? OR nombre_completo LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }

        if (estado) {
            query += ' AND estado = ?';
            params.push(estado);
        }

        query += ' ORDER BY created_at DESC';

        const users = db.prepare(query).all(...params);
        res.json(users.map(u => ({ ...u, afiliacion_salud: Boolean(u.afiliacion_salud) })));
    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        res.status(500).json({ error: 'Error al obtener usuarios' });
    }
});

// Get single user with reservation history
router.get('/usuarios/:id', (req, res) => {
    try {
        const { id } = req.params;

        const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id);
        if (!user) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const reservations = db.prepare(`
      SELECT * FROM reservas WHERE usuario_id = ? ORDER BY fecha DESC LIMIT 20
    `).all(id);

        res.json({
            user: { ...user, afiliacion_salud: Boolean(user.afiliacion_salud) },
            reservations
        });
    } catch (error) {
        console.error('Error al obtener usuario:', error);
        res.status(500).json({ error: 'Error al obtener usuario' });
    }
});

// Toggle user status (ACTIVO <-> VETADO)
router.patch('/usuarios/:id/estado', (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        if (!['ACTIVO', 'VETADO'].includes(estado)) {
            return res.status(400).json({ error: 'Estado debe ser ACTIVO o VETADO' });
        }

        const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id);
        if (!user) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        db.prepare('UPDATE usuarios SET estado = ? WHERE id = ?').run(estado, id);

        const updatedUser = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id);
        res.json({
            message: `Usuario ${estado === 'VETADO' ? 'vetado' : 'activado'} exitosamente`,
            user: { ...updatedUser, afiliacion_salud: Boolean(updatedUser.afiliacion_salud) }
        });
    } catch (error) {
        console.error('Error al actualizar estado:', error);
        res.status(500).json({ error: 'Error al actualizar estado' });
    }
});

// Get potential no-shows (yesterday's PENDIENTE reservations)
router.get('/noshows', (req, res) => {
    try {
        const yesterday = getYesterdayDate();

        const noShows = db.prepare(`
      SELECT r.*, u.nombre_completo, u.documento_numero, u.estado as user_estado
      FROM reservas r
      JOIN usuarios u ON r.usuario_id = u.id
      WHERE r.fecha = ? AND r.estado_asistencia = 'PENDIENTE'
      ORDER BY r.created_at DESC
    `).all(yesterday);

        res.json({
            fecha: yesterday,
            count: noShows.length,
            noShows
        });
    } catch (error) {
        console.error('Error al obtener no-shows:', error);
        res.status(500).json({ error: 'Error al obtener no-shows' });
    }
});

// Mark reservation as NO_SHOW
router.patch('/reservas/:id/noshow', (req, res) => {
    try {
        const { id } = req.params;

        const reservation = db.prepare('SELECT * FROM reservas WHERE id = ?').get(id);
        if (!reservation) {
            return res.status(404).json({ error: 'Reserva no encontrada' });
        }

        db.prepare("UPDATE reservas SET estado_asistencia = 'NO_SHOW' WHERE id = ?").run(id);

        res.json({ message: 'Reserva marcada como NO_SHOW' });
    } catch (error) {
        console.error('Error al marcar no-show:', error);
        res.status(500).json({ error: 'Error al marcar no-show' });
    }
});

// Get statistics
router.get('/stats', (req, res) => {
    try {
        // Reservations by modality
        const byModality = db.prepare(`
      SELECT modalidad_dia, COUNT(*) as count
      FROM reservas
      GROUP BY modalidad_dia
    `).all();

        // Attendance stats
        const attendanceStats = db.prepare(`
      SELECT 
        estado_asistencia,
        COUNT(*) as count
      FROM reservas
      GROUP BY estado_asistencia
    `).all();

        // Today's stats
        const today = getTodayDate();
        const todayStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN estado_asistencia = 'ASISTIO' THEN 1 ELSE 0 END) as asistieron,
        SUM(CASE WHEN estado_asistencia = 'PENDIENTE' THEN 1 ELSE 0 END) as pendientes
      FROM reservas WHERE fecha = ?
    `).get(today);

        // Last 7 days reservations
        const last7Days = db.prepare(`
      SELECT fecha, COUNT(*) as count
      FROM reservas
      WHERE fecha >= date('now', '-7 days')
      GROUP BY fecha
      ORDER BY fecha ASC
    `).all();

        // Total users
        const userStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN estado = 'ACTIVO' THEN 1 ELSE 0 END) as activos,
        SUM(CASE WHEN estado = 'VETADO' THEN 1 ELSE 0 END) as vetados
      FROM usuarios
    `).get();

        res.json({
            byModality,
            attendanceStats,
            todayStats: todayStats || { total: 0, asistieron: 0, pendientes: 0 },
            last7Days,
            userStats: userStats || { total: 0, activos: 0, vetados: 0 }
        });
    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
});

// Update daily capacity
router.patch('/config/cupo', (req, res) => {
    try {
        const { cupo } = req.body;

        if (!cupo || cupo < 1 || cupo > 500) {
            return res.status(400).json({ error: 'Cupo debe ser entre 1 y 500' });
        }

        db.prepare("UPDATE configuracion SET valor = ? WHERE clave = 'CUPO_DIARIO'").run(String(cupo));

        res.json({ message: 'Cupo actualizado', cupo });
    } catch (error) {
        console.error('Error al actualizar cupo:', error);
        res.status(500).json({ error: 'Error al actualizar cupo' });
    }
});

export default router;
