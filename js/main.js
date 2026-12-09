// Arranque: estado guardado, fecha real, intro, pueblo 3D (o rejilla si no hay WebGL), marcadores, mando y secretos.

import { CONFIG } from './config.js';
import { CONTENIDO } from './contenido.js';
import { el, tpl, fmtFecha, almacen, elegir, limitar, reducido } from './util.js';
import * as fx from './fx.js';
import * as sonido from './sonido.js';
import { crearModal } from './modal.js';

const $ = (s) => document.querySelector(s);

// ── Modo prueba: ?dia=15 simula ese día (no toca lo guardado de verdad). ?reset=1 borra lo guardado ──
const params = new URLSearchParams(location.search);
const PRUEBA = params.has('dia') ? limitar(parseInt(params.get('dia'), 10) || 0, 0, 24) : null;
const CLAVE = `adviento-${CONFIG.anio}${PRUEBA != null ? '-prueba' : ''}`;
if (params.has('reset')) almacen.borrar(CLAVE);
const estado = { abiertos: {}, resueltos: {}, canjeados: {}, intro: false, silencio: false, ...(almacen.leer(CLAVE) || {}) };
const guardar = () => almacen.guardar(CLAVE, estado);

const ahora = () => (PRUEBA === 0 ? new Date(CONFIG.anio, 10, 30, 12) : PRUEBA != null ? new Date(CONFIG.anio, 11, PRUEBA, 12) : new Date());
function diaActual() {
  if (PRUEBA === 0) return 0;
  const n = ahora();
  if (n.getFullYear() > CONFIG.anio) return 24;
  if (n.getFullYear() < CONFIG.anio || n.getMonth() < 11) return 0;
  return Math.min(24, n.getDate());
}
let dia = diaActual();

// ── Aviso flotante ──
let tToast = 0;
function aviso(texto) {
  const t = $('#toast');
  t.textContent = texto;
  t.classList.add('on');
  clearTimeout(tToast);
  tToast = setTimeout(() => t.classList.remove('on'), 3800);
}

// ── Cabecera ──
const titulo = CONFIG.titulo ?? `El pueblito de ${CONFIG.nombre}`;
document.title = titulo;
$('#titulo').textContent = titulo;
$('#anio').textContent = CONFIG.anio;
$('#pie').textContent = tpl(CONFIG.pie, CONFIG);
if (PRUEBA != null) document.body.append(el('div', { class: 'prueba' }, `Modo prueba · día ${PRUEBA}`));

// ── Estado de cada puerta ──
const estadoDe = (d) => (d > dia ? 'bloqueada' : estado.abiertos[d] ? 'abierta' : d === dia ? 'hoy' : 'pendiente');
const TEXTO_ESTADO = { bloqueada: 'Aún cerrada', pendiente: 'Sin abrir', hoy: 'Hoy · sin abrir', abierta: 'Abierta' };
const fechaDia = (d) => fmtFecha(new Date(CONFIG.anio, 11, d));

function textoFalta(d) {
  const h = ahora();
  const faltan = Math.round((new Date(CONFIG.anio, 11, d) - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 86400000);
  return faltan <= 1 ? 'mañana' : `dentro de ${faltan} días`;
}

function faltaCorta(d) {
  const t = textoFalta(d);
  return t === 'mañana' ? 'Se abre mañana' : 'En ' + t.replace('dentro de ', '');
}

// ── Motor 3D (si el dispositivo lo permite) ──
let mundo = null;
const canvas = $('#mundo');
const marcas = [];     // botones sobre las casas
const rielPts = [];    // puntos de la línea del tiempo
let diaCercano = 1;
let enVuelo = true;

// ── Tarjeta ──
const modal = crearModal({
  config: CONFIG, contenido: CONTENIDO, estado, guardar, sonido, escena: fx, aviso,
  app: $('#app'),
  alCerrar: (d) => { refrescar(); document.querySelectorAll('.abriendo').forEach((b) => b.classList.remove('abriendo')); if (d === 24) fx.fuegos(4); },
  restaurarMusica: () => { if (!estado.silencio) sonido.musica('noche'); },
});

function alTocar(d, boton) {
  if (d > dia) {
    sonido.tocar('toc');
    boton.classList.remove('sacude');
    void boton.offsetWidth;
    boton.classList.add('sacude');
    aviso(elegir(CONFIG.mensajesCerrada).replaceAll('{fecha}', fechaDia(d)).replaceAll('{falta}', textoFalta(d)));
    return;
  }
  const yaAbierta = !!estado.abiertos[d];
  if (!yaAbierta) { estado.abiertos[d] = fmtFecha(new Date()); guardar(); }
  boton.classList.add('abriendo');
  sonido.tocar('abrir');
  const r = boton.getBoundingClientRect();
  fx.chispas(r.left + r.width / 2, r.top + r.height / 2, yaAbierta ? 8 : 26);
  setTimeout(() => modal.abrir(d, boton), reducido ? 0 : yaAbierta ? 120 : 380);
}

// ── Marcadores sobre las casas ──
function crearMarcas() {
  const cont = $('#marcas');
  for (let d = 1; d <= 24; d++) {
    const b = el('button', { class: 'marca', type: 'button', 'data-d': d, onclick: () => alTocar(d, b) },
      el('span', { class: 'mk-aro' }, el('span', { class: 'mk-num' }, d)),
      el('span', { class: 'mk-etq' }));
    cont.append(b);
    marcas.push(b);
  }
}

// ── Línea del tiempo (derecha) ──
function crearRiel() {
  const riel = $('#riel');
  for (let d = 1; d <= 24; d++) {
    const p = el('button', { class: 'r-pt', type: 'button', 'data-d': d, tabindex: '-1', 'aria-label': `Ir al día ${d}`, onclick: () => irADia(d) }, el('i'));
    riel.append(p);
    rielPts.push(p);
  }
}

// ── Recorrido: el scroll de la página mueve la cámara por el camino ──
const recorrido = $('#recorrido');
const maxScroll = () => Math.max(1, recorrido.offsetHeight - window.innerHeight);
const uDeScroll = () => mundo.U_MIN + limitar(window.scrollY / maxScroll(), 0, 1) * (mundo.U_MAX - mundo.U_MIN);
const scrollDeU = (u) => ((u - mundo.U_MIN) / (mundo.U_MAX - mundo.U_MIN)) * maxScroll();

function irADia(d, suave = true) {
  if (!mundo) return;
  window.scrollTo({ top: scrollDeU(mundo.uCamara(limitar(d, 1, 24))), behavior: suave && !reducido ? 'smooth' : 'auto' });
}

window.addEventListener('scroll', () => {
  if (!mundo || enVuelo) return;
  mundo.fijarU(uDeScroll());
  if (window.scrollY > 80) $('#pista').classList.add('oculta');
}, { passive: true });

function diaMasCercano(u) {
  if (u > 0.942) return 24;
  return limitar(Math.round((u - 0.05) / (0.85 / 22)) + 1, 1, 23);
}

// Cada fotograma: coloca los marcadores sobre las casas y actualiza el mando
let ultimoDia = 0;
function cadaFotograma() {
  const pts = mundo.proyectar();
  for (let i = 0; i < 24; i++) {
    const p = pts[i], b = marcas[i];
    const visible = p.visible && !enVuelo;
    if (!visible) { if (b._v !== false) { b.style.visibility = 'hidden'; b._v = false; } continue; }
    if (b._v !== true) { b.style.visibility = 'visible'; b._v = true; }
    const s = limitar(1.55 - p.dist / 52, 0.52, 1.12);
    b.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${s.toFixed(3)})`;
    b.style.opacity = limitar((100 - p.dist) / 38, 0, 1).toFixed(2);
    b.style.zIndex = String(2000 - Math.round(p.dist));
  }
  if (!enVuelo) {
    const d = diaMasCercano(mundo.uActual());
    if (d !== ultimoDia) { ultimoDia = d; diaCercano = d; pintarMando(); }
  }
}

// ── Mando inferior: anterior / actual / siguiente ──
function pintarMando() {
  const d = diaCercano;
  const e = estadoDe(d);
  $('#m-dia').textContent = d;
  $('#m-fecha').textContent = fechaDia(d);
  $('#m-estado').textContent = e === 'bloqueada' ? faltaCorta(d) : TEXTO_ESTADO[e];
  $('#mando').dataset.e = e;
  $('#m-ant').disabled = d <= 1;
  $('#m-sig').disabled = d >= 24;
  rielPts.forEach((p, i) => p.classList.toggle('act', i + 1 === d));
  $('#ir-hoy').hidden = !(mundo && !enVuelo && dia >= 1 && Math.abs(d - Math.min(dia, 24)) > 1);
}
$('#m-ant').addEventListener('click', () => irADia(diaCercano - 1));
$('#m-sig').addEventListener('click', () => irADia(diaCercano + 1));
$('#m-centro').addEventListener('click', () => alTocar(diaCercano, marcas[diaCercano - 1]));
$('#ir-hoy').addEventListener('click', () => irADia(Math.min(dia, 24)));
document.addEventListener('keydown', (e) => {
  if (modal.estaAbierto() || enVuelo || !mundo) return;
  if (e.key === 'ArrowRight') irADia(diaCercano + 1);
  else if (e.key === 'ArrowLeft') irADia(diaCercano - 1);
});

// Arrastrar sobre la línea del tiempo salta de día
{
  const riel = $('#riel');
  let arrastrando = false;
  const salto = (ev) => {
    const r = riel.getBoundingClientRect();
    irADia(Math.round(limitar((ev.clientY - r.top) / r.height, 0, 1) * 23) + 1, false);
  };
  riel.addEventListener('pointerdown', (ev) => { if (!mundo || enVuelo) return; arrastrando = true; riel.setPointerCapture(ev.pointerId); salto(ev); });
  riel.addEventListener('pointermove', (ev) => { if (arrastrando) salto(ev); });
  riel.addEventListener('pointerup', () => { arrastrando = false; });
  riel.addEventListener('pointercancel', () => { arrastrando = false; });
}

// ── Refrescar todo lo que depende de qué está abierto y de qué día es ──
function refrescar() {
  mundo?.aplicarEstados(dia, estado.abiertos);
  marcas.forEach((b, i) => {
    const d = i + 1, e = estadoDe(d);
    b.className = `marca e-${e}`;
    b.setAttribute('aria-label', `Día ${d}: ${e === 'bloqueada' ? 'cerrado hasta el ' + fechaDia(d) : TEXTO_ESTADO[e].toLowerCase()}`);
    b.querySelector('.mk-etq').textContent = e === 'hoy' ? 'Hoy' : '';
  });
  rielPts.forEach((p, i) => { p.className = `r-pt e-${estadoDe(i + 1)}${i + 1 === diaCercano ? ' act' : ''}`; });
  document.querySelectorAll('.puerta').forEach((b) => { b.className = `puerta e-${estadoDe(Number(b.dataset.d))}`; });
  pintarMando();
  actualizarCuenta();
}

// ── Cuenta atrás hasta la próxima puerta ──
function actualizarCuenta() {
  const p = $('#cuenta');
  if (dia >= 24) { p.textContent = 'Todas las puertas están abiertas'; return; }
  const ms = new Date(CONFIG.anio, 11, dia + 1) - ahora();
  if (ms <= 0) return;
  const dd = Math.floor(ms / 86400000), hh = Math.floor((ms % 86400000) / 3600000), mm = Math.floor((ms % 3600000) / 60000), ss = Math.floor((ms % 60000) / 1000);
  const x = (n) => String(n).padStart(2, '0');
  p.textContent = `${dia === 0 ? 'La primera puerta se abre en' : 'Próxima puerta en'} ${dd > 0 ? `${dd} d ` : ''}${x(hh)}:${x(mm)}:${x(ss)}`;
}

setInterval(() => {
  const nuevo = diaActual();
  if (nuevo !== dia) {
    const anterior = dia;
    dia = nuevo;
    refrescar();
    if (nuevo > anterior && !modal.estaAbierto()) { aviso(`Se ha abierto la puerta ${nuevo}`); sonido.tocar('abrir'); }
  } else actualizarCuenta();
}, 1000);

// Con la tarjeta abierta el pueblo se queda quieto detrás (ahorra batería y el desenfoque va más suave)
new MutationObserver(() => mundo?.pausar(document.body.classList.contains('con-modal'))).observe(document.body, { attributes: true, attributeFilter: ['class'] });

// ── Sonido ──
// La música suena siempre al entrar; si ella la silencia con el altavoz, se recuerda para la próxima vez.
sonido.prepararCancion(CONFIG.musica);
const btnSonido = $('#btn-sonido');
function iconoSonido() {
  btnSonido.setAttribute('aria-pressed', String(!estado.silencio));
  btnSonido.setAttribute('aria-label', estado.silencio ? 'Activar música' : 'Silenciar');
}
btnSonido.addEventListener('click', () => {
  estado.silencio = !estado.silencio;
  guardar();
  sonido.activar(!estado.silencio);
  if (!estado.silencio) { sonido.musica('noche'); sonido.tocar('ding'); }
  iconoSonido();
});
iconoSonido();

// ── Secretos: la luna y la estrella del árbol ──
canvas.addEventListener('click', (e) => {
  if (!mundo || enVuelo || modal.estaAbierto()) return;
  const dentro = (o, minimo) => o.delante && Math.hypot(e.clientX - o.x, e.clientY - o.y) < Math.max(o.r * 1.2, minimo);
  if (dentro(mundo.lunaPantalla(), 34)) {
    aviso(elegir(CONFIG.secretos.luna));
    fx.chispas(e.clientX, e.clientY, 24);
    sonido.tocar('ding');
  } else if (dentro(mundo.estrellaPantalla(), 30)) {
    aviso(elegir(CONFIG.secretos.estrella));
    fx.chispas(e.clientX, e.clientY, 30);
    sonido.tocar('exito');
  } else fx.chispas(e.clientX, e.clientY, 6, 0.6);
});

// ── Pantalla de bienvenida ──
const SIMBOLO = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"><path d="M24 4v40M5.5 14l37 20M5.5 34l37-20"/><path d="M24 10l-4-4m4 4l4-4M24 38l-4 4m4-4l4 4M10.7 17.7l-5.6.4m5.6-.4L9 12.5M37.3 30.3l5.6-.4m-5.6.4L39 35.5M10.7 30.3l-5.6-.4m5.6.4L9 35.5M37.3 17.7l5.6.4m-5.6-.4L39 12.5"/><circle cx="24" cy="24" r="3.2"/></svg>';

function sinAbrirHasta(hasta) {
  const lista = [];
  for (let d = 1; d <= Math.min(hasta, 24); d++) if (!estado.abiertos[d]) lista.push(d);
  return lista;
}
const primeraSinAbrir = () => sinAbrirHasta(dia)[0] ?? Math.max(1, Math.min(dia, 24));

function mostrarIntro() {
  return new Promise((resolve) => {
    const intro = $('#intro'), texto = $('#intro-texto'), acciones = $('#intro-acciones'), saltar = $('#intro-saltar');
    const primera = !estado.intro;
    intro.hidden = false;
    $('.intro-marca').innerHTML = SIMBOLO;
    document.body.classList.add('con-intro');
    requestAnimationFrame(() => requestAnimationFrame(() => intro.classList.add('on')));
    let mostrado = false;
    let timer = 0;

    // El toque en «Entrar» es lo que deja al navegador (sobre todo iPhone) empezar a sonar
    const entrar = () => {
      estado.intro = true;
      guardar();
      sonido.activar(!estado.silencio);
      if (!estado.silencio) { sonido.musica('noche'); sonido.tocar('abrir'); }
      iconoSonido();
      intro.classList.add('sale');
      setTimeout(() => { intro.hidden = true; resolve(); }, 1100);
    };
    const botones = () => {
      if (mostrado) return;
      mostrado = true;
      saltar.classList.add('oculta');
      acciones.replaceChildren(el('button', { class: 'btn grande', type: 'button', onclick: entrar }, 'Entrar'));
      acciones.classList.add('on');
    };
    const pregunta = () => {
      if (mostrado) return;
      mostrado = true;
      saltar.classList.add('oculta');
      const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
      const campo = el('input', { class: 'campo', type: 'text', placeholder: 'Tu respuesta…', autocomplete: 'off', 'aria-label': 'Respuesta secreta' });
      const msg = el('p', { class: 'adiv-msg' });
      const validas = (Array.isArray(CONFIG.entrada.respuesta) ? CONFIG.entrada.respuesta : [CONFIG.entrada.respuesta]).map(norm);
      const probar = () => {
        if (validas.includes(norm(campo.value))) entrar(); else { msg.textContent = 'Mmm… esa no es.'; sonido.tocar('error'); }
      };
      campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') probar(); });
      acciones.replaceChildren(el('p', { class: 'intro-pregunta' }, CONFIG.entrada.pregunta), campo, el('button', { class: 'btn', type: 'button', onclick: probar }, 'Entrar'), msg);
      acciones.classList.add('on');
    };
    const final = () => (primera && CONFIG.entrada ? pregunta() : botones());

    if (primera) {
      const lineas = CONFIG.intro.map((t) => el('p', { class: 'intro-linea' }, tpl(t, CONFIG)));
      texto.replaceChildren(...lineas);
      let i = 0;
      const siguiente = () => {
        if (i < lineas.length) { lineas[i].classList.add('on'); i++; timer = setTimeout(siguiente, 2400); } else timer = setTimeout(final, 800);
      };
      timer = setTimeout(siguiente, 900);
      intro.addEventListener('click', (e) => {
        if (e.target.closest('button, input') || mostrado) return;
        clearTimeout(timer);
        lineas.forEach((l) => l.classList.add('on'));
        i = lineas.length;
        final();
      });
    } else {
      saltar.classList.add('oculta');
      const pend = sinAbrirHasta(dia);
      const linea = dia === 0 ? 'El pueblo duerme bajo la nieve.'
        : !pend.length ? (dia >= 24 ? 'Todas las puertas están abiertas.' : 'Hoy ya lo has abierto todo. Vuelve mañana.')
          : pend.length > 1 ? `Tienes ${pend.length} sorpresas esperándote.`
            : pend[0] === dia ? 'Hoy hay una puerta nueva.' : 'Tienes una sorpresa sin abrir.';
      texto.replaceChildren(el('p', { class: 'intro-linea on grande-t' }, titulo), el('p', { class: 'intro-linea on' }, linea));
      timer = setTimeout(botones, 900);
    }
  });
}

// ── Alternativa sin 3D: una rejilla de 24 puertas ──
function construirRejilla() {
  const cont = $('#rejilla');
  cont.hidden = false;
  for (let d = 1; d <= 24; d++) {
    const b = el('button', { class: 'puerta', type: 'button', 'data-d': d, onclick: () => alTocar(d, b) },
      el('span', { class: 'p-num' }, d), el('span', { class: 'p-fecha' }, fechaDia(d)));
    cont.append(b);
  }
}

// ── Inicio ──
async function iniciar() {
  crearMarcas();
  crearRiel();

  if (!params.has('sin3d')) {
    try {
      const api = await import('../vendor/mundo.js');
      if (api.soportaWebGL()) mundo = Object.assign(api.crearMundo(canvas), { U_MIN: api.U_MIN, U_MAX: api.U_MAX, uCamara: api.uCamara });
    } catch (err) { console.warn('Sin 3D:', err); mundo = null; }
  }

  if (!mundo) {
    document.body.classList.add('sin-3d');
    enVuelo = false;
    construirRejilla();
    refrescar();
    await mostrarIntro();
    finInicio();
    return;
  }

  if (params.has('debug')) window.__mundo = mundo; // solo para pruebas
  mundo.aereo();
  mundo.alFrame(cadaFotograma);
  canvas.classList.add('listo');
  refrescar();
  await mostrarIntro();

  // Vuelo desde las alturas hasta la primera sorpresa sin abrir
  const objetivo = primeraSinAbrir();
  document.body.classList.add('volando');
  await mundo.volarA(mundo.uCamara(objetivo), reducido || params.has('rapido') ? 0 : 5);
  enVuelo = false;
  document.body.classList.remove('volando');
  window.scrollTo(0, scrollDeU(mundo.uCamara(objetivo)));
  diaCercano = objetivo; ultimoDia = 0;
  pintarMando();
  finInicio();
}

function finInicio() {
  document.body.classList.remove('con-intro');
  $('#pista').classList.add('on');
  const pendientes = sinAbrirHasta(dia);
  if (dia === 0) aviso('Aún no es diciembre. El pueblo duerme bajo la nieve.');
  else if (pendientes.length > 1) aviso(`Tienes ${pendientes.length} sorpresas esperándote.`);
  else if (pendientes.length === 1) aviso(pendientes[0] === dia ? 'Hoy hay una puerta nueva.' : 'Tienes una sorpresa sin abrir.');
  else aviso('Hoy ya lo has abierto todo. Vuelve mañana.');
}
iniciar();

// ── App instalable y funcionamiento sin conexión ──
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
