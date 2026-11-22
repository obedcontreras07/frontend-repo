# Frontend – Sistema de Matrícula (HTML + JS + Bootstrap)

## 📂 Estructura del proyecto
```
frontend/
├─ index.html                # página de bienvenida
├─ login.html                # formulario de inicio de sesión
├─ register.html             # formulario de registro
├─ dashboard.html            # vista principal después del login
├─ catalog.html              # listado de materias y secciones
├─ selection.html            # selección provisional del estudiante
├─ receipt.html              # página del comprobante (mock)
├─ server.js                 # servidor estático simple (Node.js)
├─ package.json              # script npm "dev"
├─ js/
│   ├─ utils.js              # helpers (mockFetch)
│   ├─ auth.js               # login / registro / logout
│   ├─ catalog.js            # carga y render del catálogo
│   ├─ selection.js          # manejo de la selección provisional
│   └─ receipt.js            # mock de descarga del PDF
├─ css/ (opcional)          # puedes colocar estilos propios aquí
└─ assets/ (opcional)      # imágenes, logotipos, etc.
```

## 🚀 Cómo lanzar la aplicación
1. **Requisitos**: Node.js (>= 14) instalado en tu máquina.
2. Abre una terminal en la carpeta `frontend`:
   ```powershell
   cd "C:\Users\DELL\Desktop\Sistema Registro\frontend"
   ```
3. (Opcional) instala dependencias – en este proyecto **no hay dependencias externas**, así que este paso es opcional:
   ```powershell
   npm install   # no instala nada, solo crea node_modules vacío
   ```
4. Ejecuta el script de desarrollo:
   ```powershell
   npm run dev
   ```
   Verás en la consola:
   ```
   Static server running at http://localhost:5173
   ```
5. Abre tu navegador y navega a `http://localhost:5173/`.  Todos los archivos HTML estarán disponibles.

## 🔐 Flujo de usuario (mock)
- **Registro** → cualquier dato es aceptado; el mock devuelve un mensaje de éxito.
- **Login** → siempre devuelve el token `mock-token` y redirige al `dashboard.html`.
- **Dashboard** → muestra un mensaje de bienvenida y enlaces a Catálogo y Selección.
- **Catálogo** → muestra materias y secciones mockeadas. Los botones **Agregar** están presentes pero sin lógica de guardado (puedes extenderlos usando `localStorage`).
- **Selección** → muestra la selección provisional guardada en `localStorage`; permite retirar materias y confirmar matrícula (solo muestra una alerta mock).
- **Logout** → elimina el token y vuelve a `login.html`.

## 📦 Personalización
- **Estilos propios**: agrega CSS a `css/custom.css` y enlázalo desde cualquier HTML con `<link rel="stylesheet" href="css/custom.css">`.
- **Persistencia real**: reemplaza las funciones de `mockFetch` en `js/utils.js` por llamadas reales a tu API (`fetch('/api/...')`).
- **Añadir más páginas**: simplemente crea un nuevo `*.html` y añádelo a la barra de navegación.

## 🧹 Limpieza final (ya hecha)
- Se eliminaron los archivos y carpetas de React/Vite (`src/`, `vite.config.js`, dependencias de React en `package.json`).
- Sólo queda código estático y el servidor ligero.

---
**¡Listo!** Ahora tienes un frontend funcional, liviano y sin dependencias de React. Ejecuta `npm run dev` y comienza a usar la aplicación.
