// Efectos 2D por encima de todo: chispas doradas, confeti elegante (oro, marfil, champán) y fuegos artificiales.
// Solo trabaja mientras hay algo que pintar; el resto del tiempo no gasta nada.

const lienzo = document.getElementById('fx');
const c = lienzo.getContext('2d');
let W = 1, H = 1, dpr = 1;
let parts = [];
let cohetes = [];
let corriendo = false;
let ultimo = 0;

const ORO = ['#ffd98a', '#f6c35e', '#ffe9b8', '#fff6dc', '#e8b04a', '#ffffff'];
const FIESTA = [...ORO, '#ff8f9c', '#9ec4ff', '#c9b2ff'];

function medir() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
}
window.addEventListener('resize', medir);
medir();

function arrancar() {
  if (corriendo) return;
  corriendo = true;
  ultimo = performance.now();
  requestAnimationFrame(bucle);
}

export function chispas(x, y, n = 12, escala = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = (30 + Math.random() * 100) * escala;
    parts.push({ t: 'chispa', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 24, e: 0, max: 0.7 + Math.random() * 0.7, c: ORO[(Math.random() * 4) | 0], r: 0.8 + Math.random() * 1.8, g: 70 });
  }
  arrancar();
}

export function confeti(x, y, n = 90) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = 240 + Math.random() * 420;
    parts.push({
      t: 'papel', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, e: 0, max: 2.6 + Math.random() * 1.8,
      c: ORO[(Math.random() * ORO.length) | 0], w: 4 + Math.random() * 6, h: 7 + Math.random() * 9,
      rot: Math.random() * 6.283, vr: (Math.random() - 0.5) * 12, g: 380,
    });
  }
  arrancar();
}

export function fuegos(n = 6) {
  for (let i = 0; i < n; i++) {
    setTimeout(() => {
      cohetes.push({ x: W * (0.15 + Math.random() * 0.7), y: H + 10, vy: -(H * 0.95 + Math.random() * H * 0.25), ty: H * (0.12 + Math.random() * 0.3), c: FIESTA[(Math.random() * FIESTA.length) | 0] });
      arrancar();
    }, i * 420 + Math.random() * 200);
  }
}

function explotar(x, y, color) {
  const n = 80 + ((Math.random() * 40) | 0);
  const dos = Math.random() < 0.5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + Math.random() * 0.08, v = (dos && i % 2 ? 70 : 150) + Math.random() * 130;
    parts.push({ t: 'fuego', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, e: 0, max: 1.2 + Math.random() * 1.0, c: Math.random() < 0.3 ? '#fff6dc' : color, r: 1.3 + Math.random() * 1.3, g: 80 });
  }
}

function bucle(ahora) {
  const dt = Math.min(0.05, (ahora - ultimo) / 1000 || 0.016);
  ultimo = ahora;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter';

  for (const k of cohetes) {
    k.y += k.vy * dt; k.vy *= Math.pow(0.45, dt);
    c.fillStyle = '#fff6dc'; c.fillRect(k.x - 1, k.y, 2, 9);
    parts.push({ t: 'chispa', x: k.x, y: k.y + 9, vx: (Math.random() - 0.5) * 24, vy: 30, e: 0, max: 0.45, c: '#ffd98a', r: 1.1, g: 0 });
    if (k.y <= k.ty || Math.abs(k.vy) < 40) { k.listo = true; explotar(k.x, k.y, k.c); }
  }
  cohetes = cohetes.filter((k) => !k.listo);

  for (const p of parts) {
    p.e += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const k = 1 - p.e / p.max;
    if (k <= 0) continue;
    if (p.t === 'papel') {
      p.rot += p.vr * dt; p.vx *= Math.pow(0.35, dt); p.vy = Math.min(p.vy, 190);
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = Math.min(1, k * 2);
      c.fillStyle = p.c;
      c.fillRect(-p.w / 2, -p.h / 2, p.w, Math.max(1, p.h * Math.abs(Math.cos(p.rot * 1.7))));
      c.restore();
    } else {
      c.globalAlpha = Math.min(1, k * 1.5);
      c.fillStyle = p.c;
      const r = p.r * (p.t === 'fuego' ? 0.5 + k * 0.7 : 1);
      c.beginPath(); c.arc(p.x, p.y, r, 0, 6.283); c.fill();
      if (r > 1.2) { c.globalAlpha *= 0.25; c.beginPath(); c.arc(p.x, p.y, r * 3, 0, 6.283); c.fill(); }
    }
  }
  c.globalAlpha = 1;
  parts = parts.filter((p) => p.e < p.max);

  if (parts.length || cohetes.length) requestAnimationFrame(bucle);
  else { corriendo = false; c.clearRect(0, 0, W, H); }
}

export const fx = { chispas, confeti, fuegos };
