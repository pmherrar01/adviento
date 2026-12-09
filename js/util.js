// Utilidades pequeñas compartidas por todos los módulos.

export const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Crea un elemento: el('div', {class:'x', onclick: fn}, hijo1, 'texto') */
export function el(tag, props = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const h of hijos.flat()) {
    if (h == null || h === false) continue;
    e.append(h.nodeType ? h : document.createTextNode(h));
  }
  return e;
}

/** Sustituye {nombre} y {de} en los textos del contenido. */
export function tpl(s, cfg) {
  return String(s ?? '').replaceAll('{nombre}', cfg.nombre).replaceAll('{de}', cfg.de);
}

/** Fecha siempre en formato DD/MM/AAAA. */
export function fmtFecha(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Generador pseudoaleatorio con semilla (mulberry32): mismo pueblo en cada visita. */
export function semilla(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Minúsculas, sin tildes ni signos: para comparar respuestas escritas. */
export function normalizar(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mezclar(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const elegir = (arr, rnd = Math.random) => arr[Math.floor(rnd() * arr.length)];

/** Iconos de línea (SVG) para la interfaz: se pintan con el color del texto. */
const ICONOS = {
  camara: '<path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.4" r="3.6"/>',
  claqueta: '<rect x="3.5" y="9" width="17" height="10.5" rx="1.4"/><path d="M3.5 9l2.2-4.4 13.3 2.6L20.5 9M8.3 5.3l1.8 3.5m3.5-3l1.8 3.5"/>',
  nota: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.8" cy="17.6" r="2.4"/><circle cx="16.8" cy="15.6" r="2.4"/>',
  entrada: '<path d="M3.5 8.5a1.5 1.5 0 0 1 1.5-1.5h14a1.5 1.5 0 0 1 1.5 1.5v2a2 2 0 0 0 0 4v2a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16.5v-2a2 2 0 0 0 0-4z"/><path d="M14.5 7v2m0 2.5v1m0 2.5v2" stroke-dasharray="0"/>',
  regalo: '<rect x="3.5" y="9" width="17" height="11" rx="1.2"/><path d="M2.8 6.2h18.4V9H2.8zM12 6.2V20M12 6.2C9.6 6.2 7.2 5 8 3.6c1-1.6 3.4 0 4 2.6zm0 0c2.4 0 4.8-1.2 4-2.6-1-1.6-3.4 0-4 2.6z"/>',
  carta: '<rect x="3" y="5.5" width="18" height="13" rx="1.6"/><path d="M3.4 6.6L12 13l8.6-6.4"/>',
  estrella: '<path d="M12 3.2l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.5l6.1-.7z"/>',
  corazon: '<path d="M12 20.2S3.8 15 3.8 9.2A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8.2 2.2C20.2 15 12 20.2 12 20.2z"/>',
};
export function icono(nombre) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'ico');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONOS[nombre] ?? ICONOS.estrella;
  return s;
}
export const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

/** Reconoce YouTube, Spotify, audio y vídeo a partir de un enlace pegado tal cual. */
export function analizarMedia(url) {
  if (!url) return null;
  let m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
  if (m) return { tipo: 'youtube', src: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1&playsinline=1` };
  m = url.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
  if (m) return { tipo: 'spotify', src: `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`, alto: m[1] === 'track' ? 152 : 352 };
  if (/\.(mp3|m4a|ogg|wav|aac)(\?|$)/i.test(url)) return { tipo: 'audio', src: url };
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return { tipo: 'video', src: url };
  return { tipo: 'enlace', src: url };
}

/** localStorage que nunca revienta (modo privado de Safari, etc.). */
export const almacen = {
  leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignorar */ } },
  borrar(k) { try { localStorage.removeItem(k); } catch { /* ignorar */ } },
};
