// La tarjeta que se abre desde la casita: cabecera, contenido (uno o varios bloques) y cierre.

import { el, fmtFecha } from './util.js';
import * as B from './bloques.js';
import { JUEGOS } from './juegos.js';

const RENDER = { carta: B.carta, foto: B.foto, cancion: B.cancion, video: B.video, cupon: B.cupon, final: B.final, ...JUEGOS };

export function crearModal({ config, contenido, estado, guardar, sonido, escena, aviso, app, alCerrar, restaurarMusica }) {
  const raiz = document.getElementById('modal');
  const tarjeta = raiz.querySelector('.tarjeta');
  const cuerpo = raiz.querySelector('.cuerpo');
  const etiqueta = raiz.querySelector('.dia-etq');
  const titulo = raiz.querySelector('.mtitulo');
  let abierto = false;
  let diaAbierto = 0;
  let limpiezas = [];
  let montajes = [];
  let musicaCambiada = false;
  let origenEl = null;
  let tCierre = 0;

  const seguir = (nodo) => {
    if (!nodo || !nodo.getBoundingClientRect) return;
    const rc = nodo.getBoundingClientRect();
    const rb = cuerpo.getBoundingClientRect();
    if (rc.bottom > rb.bottom - 16) cuerpo.scrollBy({ top: rc.bottom - rb.bottom + 48, behavior: 'smooth' });
  };

  function crearCtx(dia, idx) {
    return {
      dia, idx, config, estado, guardar, seguir,
      marcarResuelto(k) { estado.resueltos[k] = true; guardar(); },
      sonido: (n) => sonido.tocar(n),
      confeti: (x, y) => escena.confeti(x ?? window.innerWidth / 2, y ?? window.innerHeight * 0.72, 90),
      chispas: (x, y, n, e) => escena.chispas(x, y, n, e),
      fuegos: (n) => escena.fuegos(n),
      aviso,
      alMontar: (fn) => montajes.push(fn),
      limpieza: (fn) => limpiezas.push(fn),
      pausarMusica: () => { sonido.detenerMusica(); musicaCambiada = true; },
      // El día 24 sigue sonando tu canción; solo si no hay canción cambia la cajita a «Cascabel»
      musicaFinal: () => { if (!sonido.hayCancion()) { sonido.musica('jingle'); musicaCambiada = true; } },
    };
  }

  function abrir(dia, origen) {
    if (abierto) return;
    clearTimeout(tCierre);
    abierto = true;
    diaAbierto = dia;
    origenEl = origen ?? null;
    musicaCambiada = false;
    limpiezas = [];
    montajes = [];
    const c = contenido[dia - 1] ?? { tipo: 'carta', titulo: `Día ${dia}`, texto: '' };
    etiqueta.textContent = `Día ${dia} · ${fmtFecha(new Date(config.anio, 11, dia))}`;
    titulo.textContent = c.titulo ?? '';
    cuerpo.replaceChildren();
    const bloques = c.bloques ?? [c];
    bloques.forEach((b, idx) => {
      const f = RENDER[b.tipo] ?? RENDER.carta;
      cuerpo.append(el('section', { class: `bloque bloque-${b.tipo}` }, f(b, crearCtx(dia, idx))));
    });
    cuerpo.append(el('div', { class: 'pie-tarjeta' }, el('button', { class: 'btn suave', type: 'button', onclick: () => cerrar() }, '← Volver al pueblo')));
    cuerpo.scrollTop = 0;

    // De dónde sale la tarjeta: desde la casita tocada
    raiz.classList.add('medir');
    const rt = tarjeta.getBoundingClientRect();
    raiz.classList.remove('medir');
    if (origen) {
      const ro = origen.getBoundingClientRect();
      tarjeta.style.setProperty('--ox', `${ro.left + ro.width / 2 - (rt.left + rt.width / 2)}px`);
      tarjeta.style.setProperty('--oy', `${ro.top + ro.height / 2 - (rt.top + rt.height / 2)}px`);
    } else {
      tarjeta.style.setProperty('--ox', '0px');
      tarjeta.style.setProperty('--oy', '60px');
    }
    void tarjeta.offsetWidth;
    raiz.classList.add('abierto');
    app.inert = true;
    document.body.classList.add('con-modal');
    history.pushState({ modal: dia }, '', location.href);
    montajes.forEach((fn) => fn());
    setTimeout(() => tarjeta.focus({ preventScroll: true }), 350);
  }

  function cerrarReal() {
    if (!abierto) return;
    abierto = false;
    limpiezas.forEach((fn) => { try { fn(); } catch { /* ignorar */ } });
    limpiezas = [];
    cuerpo.querySelectorAll('audio,video').forEach((m) => m.pause());
    cuerpo.querySelectorAll('iframe').forEach((f) => { f.src = 'about:blank'; });
    raiz.classList.remove('abierto');
    app.inert = false;
    document.body.classList.remove('con-modal');
    sonido.tocar('cerrar');
    if (musicaCambiada) restaurarMusica();
    tCierre = setTimeout(() => cuerpo.replaceChildren(), 500);
    if (origenEl && origenEl.focus) origenEl.focus({ preventScroll: true });
    alCerrar(diaAbierto);
  }

  function cerrar() {
    if (!abierto) return;
    if (history.state && history.state.modal) history.back();
    else cerrarReal();
  }

  window.addEventListener('popstate', () => { if (abierto) cerrarReal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) cerrar(); });
  raiz.querySelector('.velo').addEventListener('click', cerrar);
  raiz.querySelector('.cerrar').addEventListener('click', cerrar);

  return { abrir, cerrar, estaAbierto: () => abierto };
}
