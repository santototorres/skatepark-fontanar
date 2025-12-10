import express from 'express';
import db from '../db/database.js';

const router = express.Router();

// Register new user
router.post('/register', (req, res) => {
    try {
        const {
            nombre_completo,
            documento_numero,
            documento_tipo,
            modalidad_principal,
            telefono,
            email,
            localidad,
            direccion,
            afiliacion_salud,
            eps,
            contacto_emergencia_nombre,
            contacto_emergencia_numero,
            parentesco
        } = req.body;

        // Validate required fields
        if (!nombre_completo || !documento_numero || !documento_tipo || !modalidad_principal) {
            return res.status(400).json({
                error: 'Campos requeridos: nombre_completo, documento_numero, documento_tipo, modalidad_principal'
            });
        }

        // Check if user already exists
        const existingUser = db.prepare('SELECT id FROM usuarios WHERE documento_numero = ?').get(documento_numero);
        if (existingUser) {
            return res.status(400).json({ error: 'Ya existe un usuario con este número de documento' });
        }

        const stmt = db.prepare(`
      INSERT INTO usuarios (
        nombre_completo, documento_numero, documento_tipo, modalidad_principal,
        telefono, email, localidad, direccion, afiliacion_salud, eps,
        contacto_emergencia_nombre, contacto_emergencia_numero, parentesco
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

        const result = stmt.run(
            nombre_completo, documento_numero, documento_tipo, modalidad_principal,
            telefono || null, email || null, localidad || null, direccion || null,
            afiliacion_salud ? 1 : 0, eps || null,
            contacto_emergencia_nombre || null, contacto_emergencia_numero || null, parentesco || null
        );

        const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(result.lastInsertRowid);

        res.status(201).json({
            message: 'Usuario registrado exitosamente',
            user: { ...user, afiliacion_salud: Boolean(user.afiliacion_salud) }
        });
    } catch (error) {
        console.error('Error en registro:', error);
        res.status(500).json({ error: 'Error al registrar usuario' });
    }
});

// Login user
router.post('/login', (req, res) => {
    try {
        const { documento_numero } = req.body;

        if (!documento_numero) {
            return res.status(400).json({ error: 'Número de documento requerido' });
        }

        const user = db.prepare('SELECT * FROM usuarios WHERE documento_numero = ?').get(documento_numero);

        if (!user) {
            return res.status(404).json({ error: 'Usuario no encontrado. Por favor regístrate primero.' });
        }

        // Generate simple token (in production, use JWT)
        const token = Buffer.from(`${user.id}:${user.documento_numero}:${Date.now()}`).toString('base64');

        res.json({
            message: 'Login exitoso',
            user: { ...user, afiliacion_salud: Boolean(user.afiliacion_salud) },
            token
        });
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: 'Error al iniciar sesión' });
    }
});

// Login for vigilante
router.post('/login/vigilante', (req, res) => {
    const { username, password } = req.body;

    if (username === 'vigilante' && password === 'skatepark2024') {
        const token = Buffer.from(`vigilante:${Date.now()}`).toString('base64');
        res.json({ message: 'Login exitoso', role: 'vigilante', token });
    } else {
        res.status(401).json({ error: 'Credenciales incorrectas' });
    }
});

// Login for admin
router.post('/login/admin', (req, res) => {
    const { username, password } = req.body;

    if (username === 'admin' && password === 'admin2024') {
        const token = Buffer.from(`admin:${Date.now()}`).toString('base64');
        res.json({ message: 'Login exitoso', role: 'admin', token });
    } else {
        res.status(401).json({ error: 'Credenciales incorrectas' });
    }
});

export default router;
