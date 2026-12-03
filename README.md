# Frontend — Sistema de Matrícula

Aplicación académica no oficial para demostración. Utiliza únicamente datos ficticios; no ingreses información personal ni credenciales institucionales reales.

## Desarrollo local

Requiere Node.js 20 o compatible.

```bash
npm run dev
```

Abre `http://localhost:5173`. En localhost, la aplicación usa `http://localhost:3000/api`.

## Compilar y desplegar en GitHub Pages

```bash
npm run build
```

La compilación genera `dist/`, con las páginas HTML en la raíz y los directorios `js`, `css` y `assets`. Las rutas estáticas e internas se adaptan a `/frontend-repo/`, conservando intactas las rutas REST. En producción se conecta a `https://registro-unah-backend.onrender.com/api`.

El workflow `.github/workflows/pages.yml` compila y despliega `dist` desde `main`. En la configuración del repositorio, selecciona **Settings → Pages → Build and deployment → GitHub Actions**.

URL del sitio: <https://obedcontreras07.github.io/frontend-repo/>.
