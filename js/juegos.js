// Minijuegos: cada uno termina revelando un premio (mensaje y/o foto) y se recuerda como resuelto.

import { el, tpl, normalizar, mezclar, icono } from './util.js';
import { imagen } from './bloques.js';

/** Corazón rosado (o estrella dorada, que vale triple) para el juego de atrapar. */
function corazonSvg(oro) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = oro
    ? '<path d="M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.7 6.8-.8z" fill="#ffd98a"/>'
    : '<defs><linearGradient id="gcor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb1be"/><stop offset="1" stop-color="#e0506b"/></linearGradient></defs><path d="M12 21S3 15.6 3 9.4A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9 2.6C21 15.6 12 21 12 21z" fill="url(#gcor)"/>';
  return s;
}

function construirPremio(b, ctx) {
  const e = el('div', { class: 'premio' });
  const inner = el('div', { class: 'premio-in' },
    el('span', { class: 'premio-icono' }, b.icono ?? icono(b.iconoSvg ?? 'regalo')),
    b.mensaje ? el('p', { class: 'premio-texto' }, tpl(b.mensaje, ctx.config)) : null,
    b.fotoPremio ? imagen(b.fotoPremio) : null);
  e.append(inner);
  return e;
}

/** Estructura común: instrucción + zona de juego + premio que se revela al ganar. */
function envolver(b, ctx, { instruccion, crear }) {
  const clave = `${ctx.dia}.${ctx.idx}`;
  const raiz = el('div', { class: 'juego' });
  const instr = el('p', { class: 'instruccion' }, instruccion);
  const zona = el('div', { class: 'zona' });
  const premio = construirPremio(b, ctx);
  raiz.append(instr, zona, premio);

  const ganar = () => {
    ctx.marcarResuelto(clave);
    instr.classList.add('oculto');
    ctx.sonido('exito');
    setTimeout(() => {
      premio.classList.add('visible');
      ctx.confeti();
      ctx.seguir(premio);
      navigator.vibrate?.(30);
    }, 450);
  };
  const jugar = () => {
    zona.replaceChildren();
    premio.classList.remove('visible');
    instr.classList.remove('oculto');
    crear(zona, ganar);
  };
  if (ctx.estado.resueltos[clave]) {
    instr.classList.add('oculto');
    premio.classList.add('visible');
    zona.append(el('button', { class: 'btn suave', type: 'button', onclick: () => jugar() }, '↺ Volver a jugar'));
  } else {
    jugar();
  }
  return raiz;
}

// ───────────── Atrapa corazones ─────────────
function atrapa(b, ctx) {
  const objetivo = b.objetivo ?? 12;
  return envolver(b, ctx, {
    instruccion: `Toca ${objetivo} corazones antes de que se pierdan en la nieve`,
    crear(zona, ganar) {
      const campo = el('div', { class: 'atrapa-campo' });
      const marcador = el('div', { class: 'atrapa-marcador' }, `0 / ${objetivo}`);
      const barra = el('div', { class: 'atrapa-barra' }, el('i'));
      zona.append(marcador, barra, campo);
      let n = 0;
      let items = [];
      let spawn = 0;
      let vivo = true;
      let raf = 0;
      let ultimo = 0;

      const crearItem = () => {
        const oro = Math.random() < 0.13;
        const d = el('button', { class: 'corazon' + (oro ? ' oro' : ''), type: 'button', 'aria-label': 'corazón' }, corazonSvg(oro));
        const x = Math.random() * Math.max(10, campo.clientWidth - 48);
        d.style.left = `${x}px`;
        const it = { d, y: -50, v: 75 + Math.random() * 55 + n * 3, ph: Math.random() * 6.28, oro };
        d.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          if (!vivo || it.hecho) return;
          it.hecho = true;
          n += oro ? 3 : 1;
          const r = d.getBoundingClientRect();
          ctx.chispas(r.left + r.width / 2, r.top + r.height / 2, oro ? 22 : 12);
          ctx.sonido('ding');
          d.classList.add('pop');
          setTimeout(() => d.remove(), 260);
          marcador.textContent = `${Math.min(n, objetivo)} / ${objetivo}`;
          barra.firstChild.style.width = `${Math.min(100, (n / objetivo) * 100)}%`;
          if (n >= objetivo) {
            vivo = false;
            cancelAnimationFrame(raf);
            items.forEach((o) => !o.hecho && o.d.remove());
            ganar();
          }
        });
        campo.append(d);
        items.push(it);
      };

      const tick = (now) => {
        const dt = Math.min(0.05, (now - ultimo) / 1000 || 0.016);
        ultimo = now;
        spawn += dt;
        if (spawn > Math.max(0.38, 0.8 - n * 0.02)) { spawn = 0; crearItem(); }
        const alto = campo.clientHeight;
        for (const it of items) {
          if (it.hecho) continue;
          it.y += it.v * dt;
          it.d.style.transform = `translate(${Math.sin(now / 650 + it.ph) * 14}px, ${it.y}px)`;
          if (it.y > alto) { it.hecho = true; it.d.classList.add('perdido'); setTimeout(() => it.d.remove(), 300); }
        }
        items = items.filter((o) => !o.hecho);
        if (vivo) raf = requestAnimationFrame(tick);
      };
      ctx.alMontar(() => { raf = requestAnimationFrame((t) => { ultimo = t; tick(t); }); });
      ctx.limpieza(() => { vivo = false; cancelAnimationFrame(raf); });
    },
  });
}

// ───────────── Memoria ─────────────
function memoria(b, ctx) {
  return envolver(b, ctx, {
    instruccion: 'Encuentra todas las parejas',
    crear(zona, ganar) {
      const pares = b.pares ?? ['🎄', '⛄', '🎁', '⭐', '🦌', '🍪'];
      const cartas = mezclar([...pares, ...pares]);
      const cols = cartas.length > 12 ? 4 : cartas.length > 8 ? 4 : 3;
      const tablero = el('div', { class: 'mem-tablero', style: { '--cols': cols } });
      const info = el('p', { class: 'mem-info' }, 'Movimientos: 0');
      let abierta = null;
      let bloqueo = false;
      let movs = 0;
      let hechas = 0;
      const esFoto = (v) => /[/.]/.test(v) && v.length > 3;
      cartas.forEach((v) => {
        const frente = el('span', { class: 'mem-cara mem-frente' }, esFoto(v) ? el('img', { src: v, alt: '', draggable: 'false' }) : v);
        const btn = el('button', { class: 'mem', type: 'button', 'aria-label': 'carta boca abajo' },
          el('span', { class: 'mem-in' }, el('span', { class: 'mem-cara mem-dorso' }, icono('estrella')), frente));
        btn.dataset.v = v;
        btn.addEventListener('click', () => {
          if (bloqueo || btn.classList.contains('vuelta') || btn.classList.contains('par')) return;
          btn.classList.add('vuelta');
          ctx.sonido('voltear');
          if (!abierta) { abierta = btn; return; }
          movs++;
          info.textContent = `Movimientos: ${movs}`;
          if (abierta.dataset.v === btn.dataset.v) {
            abierta.classList.add('par');
            btn.classList.add('par');
            const r = btn.getBoundingClientRect();
            ctx.chispas(r.left + r.width / 2, r.top + r.height / 2, 14);
            ctx.sonido('par');
            abierta = null;
            hechas++;
            if (hechas === pares.length) ganar();
          } else {
            bloqueo = true;
            const a = abierta;
            abierta = null;
            setTimeout(() => { a.classList.remove('vuelta'); btn.classList.remove('vuelta'); bloqueo = false; }, 850);
          }
        });
        tablero.append(btn);
      });
      zona.append(info, tablero);
    },
  });
}

// ───────────── Rascar ─────────────
function rascar(b, ctx) {
  const clave = `${ctx.dia}.${ctx.idx}`;
  const resuelto = ctx.estado.resueltos[clave];
  const raiz = el('div', { class: 'juego' });
  const instr = el('p', { class: 'instruccion' }, 'Rasca la capa dorada con el dedo');
  const caja = el('div', { class: 'rascar-caja' });
  const fondo = el('div', { class: 'rascar-fondo' }, el('div', { class: 'rascar-revelado' }, tpl(b.revelado ?? '¡Sorpresa!', ctx.config)));
  caja.append(fondo);
  const premio = b.revelado ? construirPremio({ ...b, iconoSvg: 'carta' }, ctx) : null;
  raiz.append(instr, caja);
  if (premio) raiz.append(premio);
  if (resuelto) {
    instr.classList.add('oculto');
    premio?.classList.add('visible');
    return raiz;
  }

  const lienzo = el('canvas', { class: 'rascar-lienzo' });
  caja.append(lienzo);
  ctx.alMontar(() => {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    const w = caja.offsetWidth;
    const h = caja.offsetHeight;
    lienzo.width = w * d;
    lienzo.height = h * d;
    const c = lienzo.getContext('2d', { willReadFrequently: true });
    c.scale(d, d);
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#b98a3e'); g.addColorStop(0.35, '#f6dca0'); g.addColorStop(0.55, '#c9923f'); g.addColorStop(1, '#efcf8e');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`;
      c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }
    c.fillStyle = '#6b4a14';
    c.font = '500 18px Jost, system-ui, sans-serif';
    if ('letterSpacing' in c) c.letterSpacing = '6px';
    c.textAlign = 'center';
    c.fillText('RASCA AQUÍ', w / 2, h / 2 + 6);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.globalCompositeOperation = 'destination-out';
    c.lineWidth = 38;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    let dibujando = false;
    let ant = null;
    let terminado = false;
    const pos = (e) => { const b2 = lienzo.getBoundingClientRect(); return [e.clientX - b2.left, e.clientY - b2.top]; };
    const comprobar = () => {
      if (terminado) return;
      const datos = c.getImageData(0, 0, lienzo.width, lienzo.height).data;
      let claros = 0;
      let total = 0;
      for (let i = 3; i < datos.length; i += 64) { total++; if (datos[i] < 40) claros++; }
      if (claros / total > 0.5) {
        terminado = true;
        lienzo.classList.add('fuera');
        ctx.marcarResuelto(clave);
        ctx.sonido('exito');
        ctx.confeti();
        navigator.vibrate?.(30);
        instr.classList.add('oculto');
        setTimeout(() => { premio?.classList.add('visible'); ctx.seguir(premio ?? caja); }, 500);
      }
    };
    let tc = 0;
    lienzo.addEventListener('pointerdown', (e) => { dibujando = true; lienzo.setPointerCapture(e.pointerId); ant = pos(e); c.beginPath(); c.arc(ant[0], ant[1], 19, 0, 6.283); c.fill(); });
    lienzo.addEventListener('pointermove', (e) => {
      if (!dibujando) return;
      const p = pos(e);
      c.beginPath(); c.moveTo(ant[0], ant[1]); c.lineTo(p[0], p[1]); c.stroke();
      ant = p;
      if (Math.random() < 0.15) ctx.chispas(e.clientX, e.clientY, 2, 0.5);
      const ahora = performance.now();
      if (ahora - tc > 350) { tc = ahora; comprobar(); }
    });
    const fin = () => { dibujando = false; comprobar(); };
    lienzo.addEventListener('pointerup', fin);
    lienzo.addEventListener('pointercancel', fin);
  });
  return raiz;
}

// ───────────── Puzzle ─────────────
function dibujoDeRespaldo(texto) {
  const c = document.createElement('canvas');
  c.width = c.height = 600;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 600, 600);
  g.addColorStop(0, '#2b3478'); g.addColorStop(1, '#0c1130');
  x.fillStyle = g;
  x.fillRect(0, 0, 600, 600);
  x.fillStyle = 'rgba(233,196,124,.22)';
  for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(Math.random() * 600, Math.random() * 600, 3 + Math.random() * 6, 0, 6.283); x.fill(); }
  x.fillStyle = '#e9c47c';
  x.beginPath();
  x.moveTo(300, 410);
  x.bezierCurveTo(90, 270, 130, 100, 300, 195);
  x.bezierCurveTo(470, 100, 510, 270, 300, 410);
  x.fill();
  x.fillStyle = '#ffe6ae';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = '600 74px "Cormorant Garamond", Georgia, serif';
  x.fillText(texto, 300, 510);
  return c.toDataURL('image/jpeg', 0.9);
}

function puzzle(b, ctx) {
  return envolver(b, ctx, {
    instruccion: 'Toca dos piezas para intercambiarlas y recompón la imagen',
    crear(zona, ganar) {
      const N = 3;
      const tablero = el('div', { class: 'pz-tablero' });
      const info = el('p', { class: 'mem-info' }, 'Movimientos: 0');
      zona.append(info, tablero);
      let orden = [];
      let sel = -1;
      let movs = 0;
      let resuelto = false;
      const piezas = [];
      const poner = (src) => {
        for (let id = 0; id < N * N; id++) {
          const p = el('button', { class: 'pz', type: 'button', 'aria-label': `pieza ${id + 1}` });
          p.style.backgroundImage = `url("${src}")`;
          p.style.backgroundSize = `${N * 100}% ${N * 100}%`;
          p.style.backgroundPosition = `${((id % N) / (N - 1)) * 100}% ${(Math.floor(id / N) / (N - 1)) * 100}%`;
          p.style.width = p.style.height = `${100 / N}%`;
          piezas.push(p);
          tablero.append(p);
          p.addEventListener('click', () => {
            if (resuelto) return;
            const pos = orden.indexOf(id);
            if (sel < 0) { sel = pos; p.classList.add('sel'); ctx.sonido('voltear'); return; }
            if (sel === pos) { sel = -1; p.classList.remove('sel'); return; }
            const a = orden[sel];
            orden[sel] = orden[pos];
            orden[pos] = a;
            piezas.forEach((q) => q.classList.remove('sel'));
            sel = -1;
            movs++;
            info.textContent = `Movimientos: ${movs}`;
            ctx.sonido('par');
            colocar();
            if (orden.every((v, i) => v === i)) {
              resuelto = true;
              tablero.classList.add('completo');
              ganar();
            }
          });
        }
        do { orden = mezclar([...Array(N * N).keys()]); } while (orden.every((v, i) => v === i));
        colocar();
      };
      const colocar = () => {
        orden.forEach((id, pos) => {
          const p = piezas[id];
          p.style.left = `${(pos % N) * (100 / N)}%`;
          p.style.top = `${Math.floor(pos / N) * (100 / N)}%`;
          p.classList.toggle('bien', id === pos);
        });
      };
      const prueba = new Image();
      prueba.onload = () => poner(b.foto);
      prueba.onerror = () => poner(dibujoDeRespaldo(b.textoRespaldo ?? 'Te quiero'));
      if (b.foto) prueba.src = b.foto; else prueba.onerror();
    },
  });
}

// ───────────── Adivinanza / pregunta ─────────────
function adivinanza(b, ctx) {
  return envolver(b, ctx, {
    instruccion: b.opciones ? 'Elige la respuesta' : 'Escribe tu respuesta',
    crear(zona, ganar) {
      const fallosTxt = b.fallos ?? ['Mmm, casi 🙈', 'Frío, frío… ❄️', 'Piénsalo un poquito más 😏'];
      let fallos = 0;
      const msg = el('p', { class: 'adiv-msg', 'aria-live': 'polite' });
      const pregunta = el('h3', { class: 'adiv-pregunta' }, tpl(b.pregunta, ctx.config));
      const caja = el('div', { class: 'adiv-caja' });
      const pistaBtn = b.pista ? el('button', { class: 'btn suave pequeno oculto', type: 'button', onclick: () => { msg.textContent = `💡 Pista: ${tpl(b.pista, ctx.config)}`; } }, '💡 Dame una pista') : null;
      const fallar = (nodo) => {
        fallos++;
        ctx.sonido('error');
        nodo?.classList.remove('tiembla'); void nodo?.offsetWidth; nodo?.classList.add('tiembla');
        msg.textContent = fallosTxt[(fallos - 1) % fallosTxt.length];
        if (fallos >= 2) pistaBtn?.classList.remove('oculto');
      };
      const acertar = () => { msg.textContent = '¡Correcto!'; caja.classList.add('hecho'); ganar(); };

      if (b.opciones) {
        b.opciones.forEach((t, i) => {
          const o = el('button', { class: 'opcion', type: 'button' }, tpl(t, ctx.config));
          o.addEventListener('click', () => {
            if (i === b.correcta) { o.classList.add('ok'); acertar(); } else { o.classList.add('no'); fallar(o); setTimeout(() => o.classList.remove('no'), 700); }
          });
          caja.append(o);
        });
      } else {
        const lista = (Array.isArray(b.respuesta) ? b.respuesta : [b.respuesta]).map(normalizar);
        const campo = el('input', { class: 'campo', type: 'text', placeholder: 'Tu respuesta…', autocomplete: 'off', autocapitalize: 'none', 'aria-label': 'Tu respuesta' });
        const ir = el('button', { class: 'btn', type: 'button' }, 'Probar');
        const probar = () => {
          const v = normalizar(campo.value);
          if (!v) return;
          if (lista.includes(v)) acertar(); else { fallar(campo); campo.select(); }
        };
        ir.addEventListener('click', probar);
        campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') probar(); });
        caja.append(campo, ir);
      }
      zona.append(pregunta, caja, msg);
      if (pistaBtn) zona.append(pistaBtn);
    },
  });
}

// ───────────── Regalo que se desenvuelve ─────────────
function regalo(b, ctx) {
  const total = b.toques ?? 5;
  return envolver(b, ctx, {
    instruccion: 'Toca el regalo para desenvolverlo',
    crear(zona, ganar) {
      let n = 0;
      const colores = ['#7a1f33', '#1f4a3a', '#1f3763', '#4a2a63'];
      const c = colores[ctx.dia % colores.length];
      const caja = el('button', { class: 'regalo-caja', type: 'button', 'aria-label': 'Regalo' });
      caja.innerHTML = `<svg viewBox="0 0 160 170" aria-hidden="true">
        <ellipse cx="80" cy="162" rx="58" ry="6" fill="rgba(0,0,0,.18)"/>
        <rect class="rg-base" x="26" y="74" width="108" height="86" rx="6" fill="${c}"/>
        <rect x="80" y="74" width="54" height="86" rx="4" fill="rgba(0,0,0,.14)"/>
        <rect x="72" y="74" width="16" height="86" fill="#e9c47c"/>
        <g class="rg-tapa"><rect x="18" y="52" width="124" height="28" rx="6" fill="${c}"/><rect x="72" y="52" width="16" height="28" fill="#e9c47c"/>
        <g class="rg-lazo"><path d="M80 52C62 24 34 34 50 52Z" fill="#e9c47c"/><path d="M80 52C98 24 126 34 110 52Z" fill="#e9c47c"/><circle cx="80" cy="50" r="7" fill="#c9923f"/></g></g></svg>`;
      const contador = el('p', { class: 'regalo-cont' }, `0 / ${total}`);
      caja.addEventListener('click', () => {
        if (n >= total) return;
        n++;
        contador.textContent = `${n} / ${total}`;
        ctx.sonido('regalo');
        caja.style.setProperty('--k', n / total);
        caja.classList.remove('sacude'); void caja.offsetWidth; caja.classList.add('sacude');
        const r = caja.getBoundingClientRect();
        ctx.chispas(r.left + r.width / 2, r.top + r.height * 0.4, 6 + n * 3);
        navigator.vibrate?.(10);
        if (n >= total) {
          caja.classList.add('abierto');
          caja.disabled = true;
          ganar();
        }
      });
      zona.append(caja, contador);
    },
  });
}

export const JUEGOS = { atrapa, memoria, rascar, puzzle, adivinanza, regalo };
