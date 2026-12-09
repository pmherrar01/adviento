// Sonido: la canción de fondo (un MP3 que pones tú) y la cajita de música generada con Web Audio
// (efectos al abrir puertas, juegos… y melodía de reserva si no hay canción).

let ctx = null;
let maestro = null;
let activo = false;
let musicaActual = null;

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// Melodías: [nota MIDI, duración en "corcheas"] (0 = silencio)
const MELODIAS = {
  // Noche de paz (dominio público)
  noche: {
    vel: 0.3, vol: 0.15, pausa: 4,
    notas: [
      [67, 3], [69, 1], [67, 2], [64, 6],
      [67, 3], [69, 1], [67, 2], [64, 6],
      [74, 4], [74, 2], [71, 6],
      [72, 4], [72, 2], [67, 6],
      [69, 4], [69, 2], [72, 3], [71, 1], [69, 2],
      [67, 3], [69, 1], [67, 2], [64, 6],
      [69, 4], [69, 2], [72, 3], [71, 1], [69, 2],
      [67, 3], [69, 1], [67, 2], [64, 6],
      [74, 4], [74, 2], [77, 3], [74, 1], [71, 2],
      [72, 6], [76, 6],
      [72, 4], [67, 2], [64, 4], [67, 2], [65, 4], [62, 2], [60, 6],
    ],
  },
  // Cascabel, cascabel (dominio público)
  jingle: {
    vel: 0.16, vol: 0.17, pausa: 3,
    notas: [
      [64, 2], [64, 2], [64, 4], [64, 2], [64, 2], [64, 4],
      [64, 2], [67, 2], [60, 3], [62, 1], [64, 8],
      [65, 2], [65, 2], [65, 3], [65, 1], [65, 2], [64, 2], [64, 2], [64, 1], [64, 1],
      [64, 2], [62, 2], [62, 2], [64, 2], [62, 4], [67, 4],
    ],
  },
};

function asegurar() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    maestro = ctx.createGain();
    maestro.gain.value = 0.9;
    // Un poco de reverberación para que suene a sala vacía con nieve fuera
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.8);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    conv.buffer = buf;
    const humedo = ctx.createGain();
    humedo.gain.value = 0.3;
    maestro.connect(ctx.destination);
    maestro.connect(conv);
    conv.connect(humedo);
    humedo.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return true;
}

// Una nota de cajita de música: seno + armónico metálico que se apaga enseguida
function nota(m, t, dur = 1.4, vol = 0.2, destino = maestro, brillo = 1) {
  const f = midi(m);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(destino);
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.value = f;
  o.connect(g);
  o.start(t);
  o.stop(t + dur + 0.05);

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(vol * 0.32 * brillo, t);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.3);
  g2.connect(destino);
  const o2 = ctx.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = f * 4.01;
  o2.connect(g2);
  o2.start(t);
  o2.stop(t + dur * 0.35);
}

// ── Canción de fondo (archivo de audio). Si no está o falla, suena la cajita con «Noche de paz». ──
let cancion = null;       // <audio>
let cancionSonando = false;
let fundido = 0;
const VOL_CANCION = 0.6;   // iPhone ignora el volumen por código: allí suena al volumen del móvil

export function prepararCancion(src) {
  if (!src) return;
  cancion = new Audio();
  cancion.loop = true;
  cancion.preload = 'auto';
  cancion.addEventListener('error', fallaCancion);
  cancion.src = src;
}
function fallaCancion() {
  if (!cancion) return;
  console.warn('No se pudo cargar la canción de fondo:', cancion.src, '→ suena la cajita de música');
  cancion = null;
  if (cancionSonando) { cancionSonando = false; musica('noche'); }
}
function fundir(objetivo, ms, alAcabar) {
  clearInterval(fundido);
  const c = cancion;
  if (!c) return;
  const desde = c.volume, t0 = performance.now();
  fundido = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    try { c.volume = desde + (objetivo - desde) * k; } catch { /* ignorar */ }
    if (k >= 1) { clearInterval(fundido); alAcabar?.(); }
  }, 40);
}
function sonarCancion() {
  const c = cancion;
  cancionSonando = true;
  if (!c.paused) { fundir(VOL_CANCION, 600); return; }
  try { c.volume = 0; } catch { /* ignorar */ }
  const p = c.play();
  const ok = () => fundir(VOL_CANCION, 1800);
  if (!p) { ok(); return; }
  p.then(ok).catch((e) => {
    if (e?.name === 'NotAllowedError') {
      // El navegador no dejó arrancarla sin un toque: arranca con el siguiente toque en la pantalla
      const reintento = () => { if (cancionSonando && cancion === c && c.paused) c.play().then(ok).catch(() => {}); };
      window.addEventListener('pointerdown', reintento, { once: true, capture: true });
      window.addEventListener('keydown', reintento, { once: true, capture: true });
    } else if (cancion === c) fallaCancion();
  });
}
export const hayCancion = () => !!cancion;

export function activar(on) {
  activo = on;
  if (on) asegurar();
  else detenerMusica();
}
export const estaActivo = () => activo;

export function tocar(nombre) {
  if (!activo || !asegurar()) return;
  const t = ctx.currentTime + 0.01;
  const arp = (notas, paso, dur, vol) => notas.forEach((m, i) => nota(m, t + i * paso, dur, vol));
  switch (nombre) {
    case 'abrir': arp([72, 76, 79, 84, 88], 0.08, 1.8, 0.17); break;
    case 'exito': arp([76, 79, 83, 88, 91], 0.09, 1.6, 0.16); break;
    case 'ding': nota(88, t, 0.9, 0.11); break;
    case 'par': arp([79, 84], 0.08, 0.8, 0.12); break;
    case 'voltear': nota(86, t, 0.25, 0.07); break;
    case 'toc': nota(50, t, 0.4, 0.28, maestro, 0); break;
    case 'error': arp([60, 58], 0.13, 0.5, 0.12); break;
    case 'cerrar': arp([79, 72], 0.09, 0.7, 0.1); break;
    case 'regalo': nota(84 + Math.floor(Math.random() * 5), t, 0.6, 0.1); break;
    default: break;
  }
}

export function musica(clave = 'noche') {
  if (!activo) return;
  // La música de fondo es la canción (si hay); la cajita solo si falta o para otra melodía (día 24 sin canción)
  if (clave === 'noche' && cancion) {
    detenerCajita();
    asegurar();
    sonarCancion();
    return;
  }
  if (!asegurar()) return;
  detenerMusica();
  const m = MELODIAS[clave];
  const bus = ctx.createGain();
  bus.gain.value = 1;
  bus.connect(maestro);
  const sesion = { bus, parar: false, timer: 0 };
  let i = 0;
  let t = ctx.currentTime + 0.2;
  const planificar = () => {
    if (sesion.parar) return;
    while (t < ctx.currentTime + 1.3) {
      const [n, u] = m.notas[i];
      if (n) nota(n, t, Math.min(2.6, u * m.vel + 1.2), m.vol, bus);
      t += u * m.vel;
      i++;
      if (i >= m.notas.length) { i = 0; t += m.pausa; }
    }
    sesion.timer = setTimeout(planificar, 300);
  };
  planificar();
  musicaActual = sesion;
}

export function detenerMusica() {
  // La canción se pausa (no se rebobina): al volver sigue por donde iba
  if (cancion && cancionSonando) {
    cancionSonando = false;
    const c = cancion;
    fundir(0, 500, () => { if (!cancionSonando) c.pause(); });
  }
  detenerCajita();
}
function detenerCajita() {
  if (!musicaActual) return;
  const s = musicaActual;
  musicaActual = null;
  s.parar = true;
  clearTimeout(s.timer);
  try { s.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.06); } catch { /* ignorar */ }
  setTimeout(() => { try { s.bus.disconnect(); } catch { /* ignorar */ } }, 600);
}
export const hayMusica = () => !!musicaActual || cancionSonando;

// Si la pestaña se oculta, silencio total (ahorra batería y no molesta)
document.addEventListener('visibilitychange', () => {
  if (cancion && cancionSonando) {
    if (document.hidden) cancion.pause();
    else if (activo) cancion.play().catch(() => {});
  }
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {});
  else if (activo) ctx.resume().catch(() => {});
});
