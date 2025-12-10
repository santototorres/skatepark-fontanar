# 🚀 Guía de Deployment - Skatepark Fontanar

Esta guía te ayudará a implementar el proyecto en tu VPS (Ubuntu/Debian).

## 📋 Requisitos Previos

- VPS con Ubuntu 20.04+ o Debian 11+
- Acceso SSH al servidor
- Dominio (opcional, pero recomendado)
- Puerto 80/443 disponibles

---

## 🔧 Paso 1: Preparar el VPS

### 1.1 Conectar al VPS
```bash
ssh usuario@tu-ip-del-vps
```

### 1.2 Actualizar el sistema
```bash
sudo apt update && sudo apt upgrade -y
```

### 1.3 Instalar Node.js 18+
```bash
# Instalar Node.js usando NodeSource
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verificar instalación
node --version
npm --version
```

### 1.4 Instalar dependencias de compilación (para better-sqlite3)
```bash
sudo apt install -y build-essential python3
```

### 1.5 Instalar PM2 (gestor de procesos)
```bash
sudo npm install -g pm2
```

### 1.6 Instalar Nginx (proxy inverso)
```bash
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

---

## 📁 Paso 2: Subir el Proyecto

### Opción A: Usando Git (Recomendado)

Si tu proyecto está en GitHub/GitLab:
```bash
cd /var/www
sudo git clone https://github.com/tu-usuario/skatepark-fontanar.git
cd skatepark-fontanar
```

### Opción B: Usando SCP (desde tu PC)

Desde tu computadora Windows (PowerShell):
```powershell
# Primero, construir el frontend localmente
cd C:\Users\Pc\.gemini\antigravity\scratch\skatepark-fontanar
npm run build

# Copiar al VPS
scp -r ./* usuario@tu-ip-del-vps:/var/www/skatepark-fontanar/
```

### Opción C: Usando FileZilla/SFTP

1. Conectar con FileZilla a tu VPS
2. Subir la carpeta del proyecto a `/var/www/skatepark-fontanar/`

---

## 📦 Paso 3: Instalar Dependencias y Construir

```bash
cd /var/www/skatepark-fontanar

# Dar permisos al usuario
sudo chown -R $USER:$USER /var/www/skatepark-fontanar

# Instalar dependencias
npm install

# Construir el frontend para producción
npm run build
```

**Nota:** El comando `npm run build` crea la carpeta `dist/` con los archivos optimizados.

---

## 🔐 Paso 4: Configurar Variables de Entorno (Opcional)

Crear archivo de configuración:
```bash
nano .env
```

Contenido:
```env
NODE_ENV=production
PORT=3000
```

---

## 🚀 Paso 5: Iniciar con PM2

```bash
# Iniciar la aplicación
pm2 start server/server.js --name "skatepark" -i max --env production

# Guardar configuración para que inicie con el sistema
pm2 save
pm2 startup

# Ver logs
pm2 logs skatepark

# Ver estado
pm2 status
```

### Comandos útiles de PM2:
```bash
pm2 restart skatepark   # Reiniciar
pm2 stop skatepark      # Detener
pm2 delete skatepark    # Eliminar
pm2 monit               # Monitor en tiempo real
```

---

## 🌐 Paso 6: Configurar Nginx

### 6.1 Crear configuración del sitio
```bash
sudo nano /etc/nginx/sites-available/skatepark
```

### 6.2 Agregar esta configuración:

**Sin dominio (solo IP):**
```nginx
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Con dominio:**
```nginx
server {
    listen 80;
    server_name skatepark.tudominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 6.3 Habilitar el sitio
```bash
# Habilitar configuración
sudo ln -s /etc/nginx/sites-available/skatepark /etc/nginx/sites-enabled/

# Eliminar sitio por defecto (opcional)
sudo rm /etc/nginx/sites-enabled/default

# Verificar configuración
sudo nginx -t

# Reiniciar Nginx
sudo systemctl restart nginx
```

---

## 🔒 Paso 7: Configurar SSL con Let's Encrypt (Opcional pero Recomendado)

Si tienes un dominio:

```bash
# Instalar Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtener certificado SSL
sudo certbot --nginx -d skatepark.tudominio.com

# Renovación automática (ya configurada por defecto)
sudo certbot renew --dry-run
```

---

## 🔥 Paso 8: Configurar Firewall

```bash
# Permitir SSH
sudo ufw allow ssh

# Permitir HTTP y HTTPS
sudo ufw allow 'Nginx Full'

# Habilitar firewall
sudo ufw enable

# Ver estado
sudo ufw status
```

---

## ✅ Verificación Final

1. **Verificar que la app está corriendo:**
   ```bash
   pm2 status
   curl http://localhost:3000/api/health
   ```

2. **Acceder desde el navegador:**
   - Sin dominio: `http://tu-ip-del-vps`
   - Con dominio: `https://skatepark.tudominio.com`

---

## 🔄 Actualizar el Proyecto

Cuando hagas cambios:

```bash
cd /var/www/skatepark-fontanar

# Si usas Git
git pull

# Reinstalar dependencias si hubo cambios
npm install

# Reconstruir frontend
npm run build

# Reiniciar la aplicación
pm2 restart skatepark
```

---

## 🛠️ Solución de Problemas

### Error: EADDRINUSE (puerto en uso)
```bash
# Encontrar proceso usando el puerto
sudo lsof -i :3000
# Matar el proceso
sudo kill -9 <PID>
```

### Error con better-sqlite3
```bash
# Reinstalar con compilación
npm rebuild better-sqlite3
```

### Ver logs de errores
```bash
pm2 logs skatepark --lines 100
sudo tail -f /var/log/nginx/error.log
```

### Permisos de la base de datos
```bash
# Asegurar permisos de escritura en la carpeta de la BD
chmod 755 /var/www/skatepark-fontanar/server/db
chmod 644 /var/www/skatepark-fontanar/server/db/skatepark.db
```

---

## 📊 Estructura del Proyecto en Producción

```
/var/www/skatepark-fontanar/
├── dist/               # Frontend compilado (generado por npm run build)
├── server/
│   ├── db/
│   │   └── skatepark.db   # Base de datos SQLite
│   ├── routes/
│   └── server.js
├── package.json
└── node_modules/
```

---

## 🎉 ¡Listo!

Tu aplicación debería estar funcionando en:
- **Panel Admin:** `http://tu-vps/admin`
- **Vigilante:** `http://tu-vps/login` → Vigilante
- **Público (Reservas):** `http://tu-vps/`

---

## 📝 Notas Adicionales

- **Respaldo de BD:** La base de datos está en `server/db/skatepark.db`. Haz respaldos periódicos.
- **Logs:** Usa `pm2 logs` para monitorear la aplicación.
- **Recursos:** Para un VPS pequeño (1GB RAM), considera usar `-i 1` en lugar de `-i max` con PM2.
