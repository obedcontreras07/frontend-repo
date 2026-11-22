const http = require('http');
const path = require('path');
const fs = require('fs');

const frontendDir = __dirname;
const viewsDir = path.join(frontendDir, 'views');

const mimeTypes = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  let reqUrl = decodeURIComponent(req.url.split('?')[0]);

  // Si piden raíz, servir dashboard.html o index.html
  if (reqUrl === '/') {
    reqUrl = '/dashboard.html';
  }

  // Lista de posibles ubicaciones del archivo en orden de prioridad
  const candidates = [
    path.join(viewsDir, reqUrl),
    path.join(viewsDir, reqUrl + '.html'),
    path.join(frontendDir, reqUrl),
    path.join(frontendDir, reqUrl.replace(/^\/views\//, '/')),
    path.join(frontendDir, 'views', reqUrl.replace(/^\/views\//, ''))
  ];

  let foundFile = null;
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      foundFile = candidate;
      break;
    }
  }

  if (!foundFile) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=UTF-8');
    res.end('<h1>404 - No encontrado</h1><p>El recurso solicitado no existe.</p><a href="/dashboard.html">Ir al Inicio</a>');
    return;
  }

  const ext = path.extname(foundFile).toLowerCase();
  res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
  fs.createReadStream(foundFile).pipe(res);
});

const PORT = process.env.PORT || 5173;
server.listen(PORT, () => {
  console.log(`Servidor institucional corriendo en http://localhost:${PORT}`);
});
