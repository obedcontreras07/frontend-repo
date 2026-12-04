const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const basePath = '/frontend-repo';

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

function rewritePaths(content) {
  return content
    // Static resources and internal HTML navigation are rooted under the Pages project path.
    .replace(/(["'(=:\s])\/(js|css|assets)\//g, `$1${basePath}/$2/`)
    // Rewrite only HTML route paths; REST endpoints and other API paths remain unchanged.
    .replace(/(["'`=:\s])\/(?!\/)([A-Za-z0-9_-]+\.html(?:\?[^"'`\s]*)?)/g, `$1${basePath}/$2`)
    // CSS url() references can be unquoted.
    .replace(/url\(\s*(['"]?)\/(assets|css|js)\//g, `url($1${basePath}/$2/`);
}

function copyTree(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      copyTree(from, to);
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (['.html', '.js', '.css'].includes(ext)) {
        fs.writeFileSync(to, rewritePaths(fs.readFileSync(from, 'utf8')));
      } else {
        fs.copyFileSync(from, to);
      }
    }
  }
}

for (const directory of ['js', 'css', 'assets']) {
  const source = path.join(root, directory);
  if (fs.existsSync(source)) copyTree(source, path.join(output, directory));
}

for (const entry of fs.readdirSync(path.join(root, 'views'), { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
  const source = path.join(root, 'views', entry.name);
  const destination = path.join(output, entry.name);
  fs.writeFileSync(destination, rewritePaths(fs.readFileSync(source, 'utf8')));
}

console.log(`GitHub Pages build listo: ${path.relative(root, output)}`);
