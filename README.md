# 🛹 Skatepark Fontanar del Río

Sistema de gestión de ingresos y reservas para el Skatepark Fontanar del Río.

## 🚀 Inicio Rápido

### Requisitos Previos
- Node.js 18+ instalado
- npm o yarn

### Instalación

```bash
# 1. Navegar al directorio del proyecto
cd skatepark-fontanar

# 2. Instalar dependencias
npm install

# 3. Iniciar la aplicación (backend + frontend)
npm run dev
```

La aplicación estará disponible en:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000

## 📱 Módulos

### Módulo Público (Usuarios)
- **Registro**: `/register` - Formulario completo de registro
- **Login**: `/login` - Acceso con número de documento
- **Reservas**: `/reserva` - Reservar cupo diario y ver QR

### Módulo Vigilante
- **Scanner**: `/scanner` - Escaneo de códigos QR
- **Credenciales**: `vigilante` / `skatepark2024`

### Módulo Administrador
- **Panel**: `/admin` - Gestión completa
- **Credenciales**: `admin` / `admin2024`

## ⚙️ Reglas de Negocio

| Día | Modalidades Permitidas |
|-----|------------------------|
| Martes | Skate, Roller, Scooter |
| Miércoles | BMX, Roller, Scooter |
| Jueves | Skate, Roller, Scooter |
| Viernes | BMX, Roller, Scooter |

- **Cupo máximo**: 70 personas por día
- **Horario**: 7:00 PM - 9:30 PM
- **Reservas**: Solo para el día actual

## 🗄️ Base de Datos

SQLite con las siguientes tablas:
- `usuarios` - Registro maestro de usuarios
- `reservas` - Historial de reservas
- `configuracion` - Parámetros del sistema

## 📁 Estructura del Proyecto

```
skatepark-fontanar/
├── server/
│   ├── db/database.js     # Conexión SQLite
│   ├── routes/
│   │   ├── auth.js        # Autenticación
│   │   ├── reservas.js    # Lógica de reservas
│   │   ├── scanner.js     # Validación QR
│   │   └── admin.js       # Administración
│   └── server.js          # Express server
├── src/
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Reserva.jsx
│   │   ├── Scanner.jsx
│   │   └── Admin.jsx
│   ├── App.jsx
│   └── index.css
├── index.html
└── package.json
```

## 🎨 Tecnologías

- **Frontend**: React 18, Vite, Chart.js
- **Backend**: Express.js, better-sqlite3
- **Estilos**: CSS custom con dark theme
- **QR**: html5-qrcode (scanner), API externa (generación)
