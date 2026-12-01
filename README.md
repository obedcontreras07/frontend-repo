# Frontend — Sistema Integral de Matrícula Universitaria (UNAH | DIPP)

Interfaz web institucional responsive construida con **HTML5, CSS3, Bootstrap 5 y JavaScript Vanilla (ES Modules)**, conectada a la API REST del backend (`http://localhost:3000/api`).

---

## 📂 Estructura del proyecto

```text
frontend/
├─ server.js              # Servidor estático Node.js (puerto 5173)
├─ package.json           # Script npm run dev
├─ assets/
│  └─ puma_unah.jpg       # Mascota institucional UNAH
├─ css/
│  └─ custom.css          # Identidad visual UNAH (#002244 y #fdb913)
├─ views/
│  ├─ login.html          # Acceso con selector Estudiante / Administrador
│  ├─ register.html       # Registro de nuevo expediente estudiantil
│  ├─ dashboard.html      # Panel del estudiante (créditos y clases)
│  ├─ catalog.html        # Oferta académica (búsqueda, aula, cupos)
│  ├─ selection.html      # Mi matrícula (confirmación y retiro)
│  ├─ history.html        # Comprobante oficial (PDF) e historial real
│  ├─ profile.html        # Perfil del estudiante y edición de datos
│  └─ admin.html          # Panel de Administración Académica (rol admin)
└─ js/
   ├─ utils.js            # Cliente HTTP apiFetch, sesión JWT y roles
   ├─ auth.js             # Login por rol, registro y logout
   ├─ catalog.js          # Carga de secciones reales (GET /api/sections)
   ├─ dashboard.js        # Consulta de matrícula vigente (GET /api/enroll/me)
   ├─ selection.js        # Confirmación (POST /api/enroll) y retiro
   ├─ history.js          # Comprobante e historial de movimientos
   ├─ profile.js          # Consulta y actualización (GET/PATCH /api/auth/me)
   └─ admin.js            # Gestión de asignaturas, secciones, períodos y reportes
```

---

## 🚀 Cómo ejecutar en local

1. Asegúrate de tener el **backend** corriendo en `http://localhost:3000` (con MongoDB activo y `npm run seed` ejecutado).
2. Inicia el servidor del frontend:
   ```powershell
   cd frontend
   npm run dev
   ```
3. Abre en tu navegador: `http://localhost:5173/login.html`.

---

## 🔐 Credenciales de demostración (`npm run seed`)

- **Estudiante:** Cuenta `20260000000` | Contraseña `Estudiante123!`
- **Administrador:** Usuario `admin` | Contraseña `Admin123!`
