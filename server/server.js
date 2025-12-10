import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import db from './db/database.js';

// Import routes
import authRoutes from './routes/auth.js';
import reservasRoutes from './routes/reservas.js';
import adminRoutes from './routes/admin.js';
import scannerRoutes from './routes/scanner.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/reservas', reservasRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/scanner', scannerRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
    const distPath = join(__dirname, '..', 'dist');
    app.use(express.static(distPath));

    // Handle SPA routing - serve index.html for all non-API routes
    app.get('*', (req, res) => {
        res.sendFile(join(distPath, 'index.html'));
    });
}

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🛹 Servidor Skatepark corriendo en http://localhost:${PORT}`);
    console.log(`   Modo: ${process.env.NODE_ENV || 'development'}`);
});

export default app;

