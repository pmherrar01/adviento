// Geometría del mundo: el camino, el terreno y las texturas generadas en el momento.
import * as THREE from 'three';

export const Z0 = 34; // donde empieza el camino
export const LARGO = 372; // longitud del camino (llega hasta z = Z0 - LARGO)
export const ZFIN = Z0 - LARGO;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mezcla = (a, b, t) => a + (b - a) * t;

/** Eje del camino: una curva suave en x para cada z. */
export const xr = (z) => 15 * Math.sin(z * 0.031) + 8 * Math.sin(z * 0.0097 + 1.3);

/** Altura del terreno: valle llano junto al camino y colinas que suben al alejarse. */
export function altura(x, z) {
  const d = Math.abs(x - xr(z));
  const valle = suave(8, 62, d);
  const onda = 0.9 * Math.sin(x * 0.06 + z * 0.035) + 0.55 * Math.sin(x * 0.13 - z * 0.08) + 0.3 * Math.sin(x * 0.29 + z * 0.21);
  const colinas = valle * valle * (15 + 9 * Math.sin(z * 0.021 + x * 0.012) + 5 * Math.sin(x * 0.05 - z * 0.03));
  // el mundo se cierra con montes en los dos extremos
  const cierre = suave(Z0 + 40, Z0 + 95, z) * 30 + suave(-ZFIN + 36, -ZFIN + 100, -z) * 34;
  return onda * (0.25 + 0.75 * valle) + colinas + cierre * suave(0, 30, d + 22);
}
export const yCamino = (z) => altura(xr(z), z);

/** Generador pseudoaleatorio con semilla. */
export function semilla(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───────────── Texturas procedurales ─────────────
function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
const aTextura = (c, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

/** Punto suave (copos, polvo, destellos). */
export function texPunto() {
  const [c, x] = lienzo(64, 64);
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return aTextura(c, false);
}

/** Charco de luz cálida sobre la nieve. */
export function texLuz() {
  const [c, x] = lienzo(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,200,120,.95)');
  g.addColorStop(0.35, 'rgba(255,170,80,.4)');
  g.addColorStop(1, 'rgba(255,150,60,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return aTextura(c, false);
}

/** Tablones de madera (se tiñe con el color de cada casa). */
export function texTablones() {
  const [c, x] = lienzo(128, 128);
  x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, 128, 128);
  const r = semilla(5);
  for (let i = 0; i < 16; i++) {
    const v = 175 + r() * 60;
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.fillRect(i * 8, 0, 7, 128);
    x.fillStyle = 'rgba(0,0,0,.35)';
    x.fillRect(i * 8 + 7, 0, 1, 128);
  }
  for (let i = 0; i < 90; i++) {
    x.fillStyle = `rgba(0,0,0,${r() * 0.08})`;
    x.fillRect(r() * 128, r() * 128, 1, 6 + r() * 20);
  }
  const t = aTextura(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Luna con mares y cráteres. */
export function texLuna() {
  const [c, x] = lienzo(256, 256);
  const g = x.createRadialGradient(100, 90, 10, 128, 128, 128);
  g.addColorStop(0, '#fffdf2'); g.addColorStop(0.7, '#f2e6c2'); g.addColorStop(1, '#d6c796');
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 128, 0, 6.283); x.fill();
  const r = semilla(9);
  x.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 9; i++) {
    const rg = 14 + r() * 38;
    const px = 40 + r() * 176, py = 40 + r() * 176;
    const gg = x.createRadialGradient(px, py, 0, px, py, rg);
    gg.addColorStop(0, `rgba(150,140,110,${0.35 + r() * 0.25})`); gg.addColorStop(1, 'rgba(150,140,110,0)');
    x.fillStyle = gg; x.beginPath(); x.arc(px, py, rg, 0, 6.283); x.fill();
  }
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = `rgba(120,110,85,${0.1 + r() * 0.2})`; x.lineWidth = 1;
    x.beginPath(); x.arc(30 + r() * 196, 30 + r() * 196, 2 + r() * 7, 0, 6.283); x.stroke();
  }
  return aTextura(c);
}

/** Silueta del trineo con renos (dorada) para cruzar el cielo. */
export function texTrineo() {
  const [c, x] = lienzo(512, 128);
  x.translate(120, 70);
  x.fillStyle = x.strokeStyle = '#ffe9b0';
  x.shadowColor = '#ffcf7a'; x.shadowBlur = 10;
  x.lineWidth = 2.4; x.lineCap = 'round';
  const reno = (ox, p) => {
    x.beginPath(); x.ellipse(ox, 0, 18, 9, 0, 0, 6.283); x.fill();
    x.beginPath(); x.arc(ox + 22, -12, 6.4, 0, 6.283); x.fill();
    x.beginPath(); x.moveTo(ox + 17, -8); x.lineTo(ox + 21, -3); x.lineTo(ox + 25, -6); x.fill();
    x.beginPath(); x.moveTo(ox + 20, -18); x.lineTo(ox + 16, -32); x.moveTo(ox + 18, -26); x.lineTo(ox + 24, -30); x.stroke();
    x.beginPath(); x.moveTo(ox + 12, 6); x.lineTo(ox + 12 + p, 22); x.moveTo(ox - 12, 6); x.lineTo(ox - 12 - p, 22); x.stroke();
  };
  reno(8, 6); reno(70, -5);
  x.fillStyle = '#ff6a6a'; x.shadowColor = '#ff5050'; x.beginPath(); x.arc(98, -12, 3.6, 0, 6.283); x.fill();
  x.fillStyle = x.strokeStyle = '#ffe9b0'; x.shadowColor = '#ffcf7a';
  x.beginPath(); x.moveTo(-132, -8); x.quadraticCurveTo(-136, 16, -108, 16); x.lineTo(-48, 16); x.quadraticCurveTo(-24, 16, -20, -8); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(-144, 28); x.lineTo(-36, 28); x.quadraticCurveTo(-16, 28, -16, 16); x.stroke();
  x.beginPath(); x.arc(-70, -14, 8.4, 0, 6.283); x.fill();
  x.beginPath(); x.moveTo(-78, -20); x.lineTo(-66, -34); x.lineTo(-60, -20); x.fill();
  x.beginPath(); x.arc(-106, -14, 12, 0, 6.283); x.fill();
  x.lineWidth = 1.4; x.globalAlpha = 0.7;
  x.beginPath(); x.moveTo(-14, -2); x.lineTo(12, 0); x.moveTo(46, -2); x.lineTo(60, 0); x.stroke();
  return aTextura(c);
}

/** Gradiente vertical para los haces de luz. */
export function texHaz() {
  const [c, x] = lienzo(16, 128);
  const g = x.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, 'rgba(255,214,140,.9)'); g.addColorStop(0.5, 'rgba(255,200,120,.25)'); g.addColorStop(1, 'rgba(255,200,120,0)');
  x.fillStyle = g; x.fillRect(0, 0, 16, 128);
  return aTextura(c, false);
}
