// Las "sorpresas" que no son juegos: carta, foto, canción, vídeo, cupón y el gran final.
// Cada función recibe (bloque, ctx) y devuelve el elemento que se pinta dentro de la tarjeta.

import { el, tpl, analizarMedia, fmtFecha, icono } from './util.js';

/** Imagen que, si no existe el archivo, se convierte en un recuadro con aviso en vez de un icono roto. */
// encuadre: qué parte de la foto se ve en el recuadro cuadrado ('arriba', 'abajo' o un % vertical, p. ej. '25%')
export function imagen(src, pieFallback, encuadre) {
  const marco = el('div', { class: 'foto-marco' });
  const img = el('img', { src, alt: '', loading: 'lazy', decoding: 'async' });
  if (encuadre) img.style.objectPosition = `50% ${({ arriba: '0%', abajo: '100%' })[encuadre] ?? encuadre}`;
  img.addEventListener('error', () => {
    img.remove();
    marco.classList.add('sin-foto');
    marco.append(el('div', { class: 'sin-foto-txt' }, icono('camara'), el('small', {}, pieFallback || 'Aquí irá una foto vuestra'), src ? el('code', {}, src) : null));
  });
  marco.append(img);
  return marco;
}

// ───────────── Carta con máquina de escribir ─────────────
export function carta(b, ctx, opciones = {}) {
  const texto = tpl(b.texto, ctx.config);
  const papel = el('div', { class: 'carta' + (opciones.clase ? ` ${opciones.clase}` : ''), 'aria-label': texto });
  const parrafos = texto.split(/\n\n+/).map((t) => {
    const vis = el('span', { class: 'v' });
    const oculto = el('span', { class: 'o' }, t);
    return { p: el('p', {}, vis, oculto), vis, oculto, resto: t };
  });
  parrafos.forEach((x) => papel.append(x.p));
  const firma = el('p', { class: 'carta-firma' }, `— ${b.firma ?? ctx.config.de}`);
  papel.append(firma);
  if (b.ps) papel.append(el('p', { class: 'carta-ps' }, 'P.D. ' + tpl(b.ps, ctx.config)));

  let terminado = false;
  let timer = 0;
  let pi = 0;
  const acabar = () => {
    terminado = true;
    clearTimeout(timer);
    parrafos.forEach((x) => { x.vis.textContent = x.vis.textContent + x.resto; x.resto = ''; x.oculto.textContent = ''; });
    papel.classList.add('listo');
    if (opciones.alTerminar) opciones.alTerminar();
  };
  const paso = () => {
    if (terminado) return;
    while (pi < parrafos.length && !parrafos[pi].resto) pi++;
    if (pi >= parrafos.length) { acabar(); return; }
    const x = parrafos[pi];
    const c = x.resto[0];
    x.vis.textContent += c;
    x.resto = x.resto.slice(1);
    x.oculto.textContent = x.resto;
    if (x.vis.textContent.length % 12 === 0) ctx.seguir(x.vis);
    timer = setTimeout(paso, /[.!?…]/.test(c) ? 190 : /[,;:]/.test(c) ? 90 : 20);
  };
  papel.addEventListener('click', () => { if (!terminado) acabar(); });
  ctx.limpieza(() => clearTimeout(timer));
  ctx.alMontar(() => { timer = setTimeout(paso, opciones.retraso ?? 450); });
  papel.append(el('p', { class: 'toca-saltar' }, 'Toca para leer del tirón'));
  return papel;
}

// ───────────── Fotos (una o varias, se deslizan) ─────────────
export function foto(b, ctx) {
  const fotos = b.fotos ?? [{ src: b.src, pie: b.pie }];
  const cont = el('div', { class: 'fotos' });
  const pista = el('div', { class: 'fotos-pista' });
  const giros = [-2.2, 1.8, -1.2, 2.4];
  fotos.forEach((f, i) => {
    const pol = el('figure', { class: 'polaroid', style: { '--giro': `${giros[i % giros.length]}deg` } },
      el('span', { class: 'cinta' }),
      imagen(f.src, undefined, f.encuadre),
      el('figcaption', {}, tpl(f.pie ?? '', ctx.config)));
    pista.append(el('div', { class: 'foto-slide' }, pol));
  });
  cont.append(pista);
  if (fotos.length > 1) {
    const puntos = el('div', { class: 'puntos' }, fotos.map((_, i) => el('i', { class: i === 0 ? 'on' : '' })));
    cont.append(puntos, el('p', { class: 'toca-saltar' }, 'Desliza → para ver más'));
    pista.addEventListener('scroll', () => {
      const i = Math.round(pista.scrollLeft / pista.clientWidth);
      [...puntos.children].forEach((p, k) => p.classList.toggle('on', k === i));
    }, { passive: true });
  }
  return cont;
}

// ───────────── Canción ─────────────
function reproductor(url, ctx, tipoPreferido) {
  const m = analizarMedia(url);
  if (!m) return null;
  if (m.tipo === 'youtube') {
    return el('div', { class: 'media media-16-9' }, el('iframe', { src: m.src, title: 'Vídeo', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, loading: 'lazy' }));
  }
  if (m.tipo === 'spotify') {
    return el('div', { class: 'media' }, el('iframe', { src: m.src, title: 'Canción', height: m.alto, allow: 'encrypted-media', loading: 'lazy', style: { width: '100%', border: '0', borderRadius: '14px' } }));
  }
  if (m.tipo === 'audio') return el('audio', { src: m.src, controls: true, preload: 'none', class: 'media-audio' });
  if (m.tipo === 'video') return el('video', { src: m.src, controls: true, playsinline: true, preload: 'metadata', class: 'media-video' });
  return el('a', { class: 'btn', href: m.src, target: '_blank', rel: 'noopener' }, tipoPreferido === 'video' ? 'Ver el vídeo' : 'Escuchar la canción');
}

export function cancion(b, ctx) {
  const disco = el('div', { class: 'disco-vinilo' }, el('div', { class: 'etiqueta-disco' }, '♥'));
  const cont = el('div', { class: 'cancion' }, disco,
    el('h3', {}, tpl(b.titulo2 ?? 'Nuestra canción', ctx.config)),
    b.artista ? el('p', { class: 'artista' }, b.artista) : null,
    b.dedicatoria ? el('p', { class: 'dedicatoria' }, tpl(b.dedicatoria, ctx.config)) : null);
  const rep = reproductor(b.url, ctx, 'audio');
  if (rep) {
    cont.append(rep);
    ctx.pausarMusica();
    disco.classList.add('gira');
  } else {
    cont.append(el('p', { class: 'aviso-vacio' }, 'Aquí sonará vuestra canción.'));
  }
  return cont;
}

// ───────────── Vídeo ─────────────
export function video(b, ctx) {
  const cont = el('div', { class: 'video' });
  const rep = reproductor(b.url, ctx, 'video');
  if (rep) { cont.append(rep); ctx.pausarMusica(); } else cont.append(el('div', { class: 'media media-16-9 media-vacio' }, icono('claqueta'), el('small', {}, 'Aquí irá un vídeo para ti')));
  if (b.pie) cont.append(el('p', { class: 'dedicatoria' }, tpl(b.pie, ctx.config)));
  return cont;
}

// ───────────── Cupón canjeable ─────────────
export function cupon(b, ctx) {
  const clave = `${ctx.dia}.${ctx.idx}`;
  const canje = ctx.estado.canjeados[clave];
  const sello = el('div', { class: 'sello' });
  const boton = el('button', { class: 'btn', type: 'button' }, 'Canjear ahora');
  const marcar = (fecha) => {
    sello.innerHTML = '';
    sello.append(el('span', {}, 'CANJEADO'), el('small', {}, fecha));
    sello.classList.add('puesto');
    boton.disabled = true;
    boton.textContent = 'Canjeado';
  };
  boton.addEventListener('click', async () => {
    const fecha = fmtFecha(new Date());
    const msg = `Quiero canjear mi cupón del día ${ctx.dia}: «${b.nombre}» ${b.emoji ?? '🎟️'}`;
    ctx.estado.canjeados[clave] = fecha;
    ctx.guardar();
    marcar(fecha);
    ctx.sonido('exito');
    ctx.confeti();
    if (ctx.config.aviso) {
      // Aviso automático al móvil de quien regala (app ntfy): ella no tiene que hacer nada más
      try {
        fetch(`https://ntfy.sh/${encodeURIComponent(ctx.config.aviso)}`, { method: 'POST', body: msg, headers: { Title: 'Cupon canjeado', Tags: 'tickets' } }).catch(() => {});
      } catch { /* ignorar */ }
      ctx.aviso(`Cupón canjeado: ${ctx.config.de} ya ha recibido el aviso.`);
    } else if (ctx.config.whatsapp) {
      window.open(`https://wa.me/${ctx.config.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    } else {
      try { await navigator.clipboard.writeText(msg); ctx.aviso('Mensaje copiado: pégaselo a tu persona favorita 💌'); } catch { ctx.aviso('¡Cupón canjeado! Enséñaselo ✨'); }
    }
  });
  const ticket = el('div', { class: 'cupon' },
    el('div', { class: 'cupon-izq' }, el('span', {}, b.emoji ?? icono('entrada'))),
    el('div', { class: 'cupon-cen' },
      el('small', {}, 'CUPÓN · VÁLIDO PARA SIEMPRE'),
      el('h3', {}, tpl(b.nombre, ctx.config)),
      el('p', {}, tpl(b.texto ?? '', ctx.config)),
      sello));
  if (canje) marcar(canje);
  return el('div', { class: 'cupon-caja' }, ticket, boton);
}

// ───────────── Gran final (día 24) ─────────────
export function final(b, ctx) {
  const raiz = el('div', { class: 'final' });
  raiz.append(el('div', { class: 'final-titulo' }, el('span', {}, '✦'), el('h3', {}, 'Feliz Navidad'), el('span', {}, '✦')));
  const regalo = b.regalo
    ? el('div', { class: 'final-regalo oculto' },
      el('h4', {}, tpl(b.regalo.titulo ?? 'Tu regalo', ctx.config)),
      el('p', {}, tpl(b.regalo.texto ?? '', ctx.config)))
    : null;
  const boton = el('button', { class: 'btn grande oculto', type: 'button' }, 'Abrir mi regalo');
  boton.addEventListener('click', () => {
    boton.classList.add('oculto');
    regalo.classList.remove('oculto');
    ctx.sonido('exito');
    ctx.confeti();
    ctx.fuegos(5);
    ctx.seguir(regalo);
  });
  const cartaEl = carta({ texto: b.texto, firma: b.firma }, ctx, {
    clase: 'carta-final',
    retraso: 1400,
    alTerminar: () => {
      if (b.foto) fotoFinal.classList.remove('oculto');
      if (regalo) boton.classList.remove('oculto');
      ctx.seguir(boton);
    },
  });
  const fotoFinal = b.foto ? el('div', { class: 'oculto final-foto' }, foto({ fotos: [{ src: b.foto, pie: '', encuadre: b.encuadre }] }, ctx)) : null;
  raiz.append(cartaEl);
  if (fotoFinal) raiz.append(fotoFinal);
  if (regalo) raiz.append(boton, regalo);
  ctx.alMontar(() => { ctx.fuegos(7); ctx.musicaFinal(); });
  return raiz;
}
