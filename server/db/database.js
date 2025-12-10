import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, 'skatepark.db'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize tables
db.exec(`
  -- Tabla usuarios
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre_completo TEXT NOT NULL,
    documento_numero TEXT UNIQUE NOT NULL,
    documento_tipo TEXT CHECK(documento_tipo IN ('TI','CC','CE','PPT')) NOT NULL,
    modalidad_principal TEXT CHECK(modalidad_principal IN ('BMX','Skate','Roller','Scooter')) NOT NULL,
    telefono TEXT,
    email TEXT,
    localidad TEXT,
    direccion TEXT,
    afiliacion_salud INTEGER DEFAULT 0,
    eps TEXT,
    contacto_emergencia_nombre TEXT,
    contacto_emergencia_numero TEXT,
    parentesco TEXT,
    estado TEXT DEFAULT 'ACTIVO' CHECK(estado IN ('ACTIVO','VETADO')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Tabla reservas
  CREATE TABLE IF NOT EXISTS reservas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    fecha TEXT NOT NULL,
    modalidad_dia TEXT CHECK(modalidad_dia IN ('BMX','Skate','Roller','Scooter')) NOT NULL,
    estado_asistencia TEXT DEFAULT 'PENDIENTE' CHECK(estado_asistencia IN ('PENDIENTE','ASISTIO','NO_SHOW')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
  );

  -- Tabla configuracion
  CREATE TABLE IF NOT EXISTS configuracion (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL
  );

  -- Insertar configuración por defecto si no existe
  INSERT OR IGNORE INTO configuracion (clave, valor) VALUES ('CUPO_DIARIO', '70');
`);

export default db;
