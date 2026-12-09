// Servidor local mínimo para probar el calendario en tu ordenador:
//   node probar.mjs        →  http://localhost:8080
// Truco: añade ?dia=15 a la dirección para ver el calendario como si fuera ese día
//        (por ejemplo http://localhost:8080/?dia=24). Y ?reset=1 para borrar lo guardado.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';

const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const PUERTO = Number(process.env.PORT) || 8080;
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  try {
    let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (ruta.endsWith('/')) ruta += 'index.html';
    const archivo = join(RAIZ, normalize(ruta));
    if (!archivo.startsWith(RAIZ)) throw new Error('fuera');
    const info = await stat(archivo);
    if (!info.isFile()) throw new Error('no es archivo');
    const cabeceras = { 'Content-Type': TIPOS[extname(archivo).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' };
    // Peticiones por trozos (Range): el iPhone las exige para reproducir audio y vídeo
    const rango = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (rango && (rango[1] || rango[2])) {
      const ini = rango[1] ? Number(rango[1]) : Math.max(0, info.size - Number(rango[2]));
      const fin = rango[1] && rango[2] ? Math.min(Number(rango[2]), info.size - 1) : info.size - 1;
      if (ini > fin || ini >= info.size) { res.writeHead(416, { 'Content-Range': `bytes */${info.size}` }); res.end(); return; }
      const datos = (await readFile(archivo)).subarray(ini, fin + 1);
      res.writeHead(206, { ...cabeceras, 'Content-Range': `bytes ${ini}-${fin}/${info.size}`, 'Content-Length': datos.length });
      res.end(datos);
      return;
    }
    res.writeHead(200, cabeceras);
    res.end(await readFile(archivo));
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('No encontrado');
  }
}).listen(PUERTO, '0.0.0.0', () => {
  console.log(`\n🎄 Calendario en  http://localhost:${PUERTO}`);
  for (const lista of Object.values(networkInterfaces())) {
    for (const i of lista ?? []) if (i.family === 'IPv4' && !i.internal) console.log(`   En tu móvil (misma wifi): http://${i.address}:${PUERTO}`);
  }
  console.log('   Prueba un día concreto:   http://localhost:' + PUERTO + '/?dia=24\n');
});
