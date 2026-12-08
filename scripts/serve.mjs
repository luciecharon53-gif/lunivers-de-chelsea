// Petit serveur local pour prévisualiser dist/ : npm start  →  http://localhost:8080
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = Number(process.env.PORT || 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.yml': 'text/yaml; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.gif': 'image/gif', '.avif': 'image/avif', '.map': 'application/json',
};

async function trouver(chemin) {
  const nettoye = path.normalize(decodeURIComponent(chemin)).replace(/^(\.\.[/\\])+/, '');
  let cible = path.join(dist, nettoye);
  if (!cible.startsWith(dist)) return null;
  try {
    const st = await fs.stat(cible);
    if (st.isDirectory()) cible = path.join(cible, 'index.html');
    await fs.access(cible);
    return cible;
  } catch {
    return null;
  }
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let fichier = await trouver(url.pathname);
  let statut = 200;
  if (!fichier) { fichier = path.join(dist, '404.html'); statut = 404; }
  const donnees = await fs.readFile(fichier);
  res.writeHead(statut, { 'Content-Type': TYPES[path.extname(fichier)] || 'application/octet-stream' });
  res.end(donnees);
}).listen(port, () => console.log(`Prévisualisation : http://localhost:${port}  (Ctrl+C pour arrêter)`));
