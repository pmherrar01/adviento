// ─────────────────────────────────────────────────────────────
//  AJUSTES GENERALES  ·  edita solo este archivo y contenido.js
// ─────────────────────────────────────────────────────────────

const AJUSTES = {
  // ✏️ Cómo la llamas (sale en el título y en los textos con {nombre})
  nombre: 'Guada',

  // ✏️ Quién firma las cartas ({de} en los textos)
  de: 'Tu peortero fav',

  // Año del calendario. La puerta N se abre el día N de diciembre de este año.
  anio: 2026,

  // Título de la portada. Si lo dejas en null: "El pueblo de {nombre}"
  titulo: null,

  // ✏️ TU número de WhatsApp con prefijo y sin "+" (ej. '34600111222').
  // OJO: WhatsApp NO envía nada solo. Al canjear un cupón se le abre WhatsApp a ELLA
  // con el mensaje ya escrito y tiene que darle a «enviar» ella misma.
  // Si quieres que te avise de verdad sin que ella haga nada, usa «aviso» (más abajo).
  whatsapp: '34605102544',

  // AVISO AUTOMÁTICO AL CANJEAR UN CUPÓN (opcional, gratis, sin cuentas):
  //   1. Instala en TU móvil la app «ntfy» (Android / iPhone).
  //   2. En la app, pulsa «+» y suscríbete a un nombre largo e inventado, p. ej. 'guada-adviento-7k2q9x'.
  //   3. Escribe aquí ese mismo nombre. Cuando ella canjee un cupón te llega una notificación al instante.
  // Si lo dejas en '', no se envía nada. (El nombre funciona como contraseña: que no sea adivinable.)
  aviso: '',

  // Pregunta secreta opcional a la entrada (solo la primera vez).
  // Ejemplo: { pregunta: '¿Dónde nos dimos el primer beso?', respuesta: ['en la playa', 'playa'] }
  // Si lo dejas en null, entra directamente.
  entrada: null,

  // ✏️ Canción de fondo: empieza al pulsar «Entrar» y suena en bucle mientras recorre el pueblo.
  // Copia el MP3 en assets/audio/ con este nombre exacto (o cambia aquí el nombre).
  // Si el archivo no está, suena una cajita de música con «Noche de paz».
  // Ella puede silenciarla con el altavoz de arriba a la derecha (se recuerda).
  musica: 'assets/audio/nana-del-miedo.mp3',

  // Texto de la pantalla de bienvenida (una línea cada vez; {nombre} se sustituye)
  intro: [
    'Hay un pueblo escondido entre la nieve…',
    'Tiene 24 casitas, y en cada una hay algo guardado para ti, {nombre}.',
    'Cada día se abrirá una puerta nueva.',
  ],

  // Mensajes cuando toca una puerta que aún no se puede abrir
  // {fecha} = DD/MM/AAAA, {falta} = "mañana" / "dentro de 3 días"
  mensajesCerrada: [
    'Ey, curiosa. Esta puerta se abre el {fecha}.',
    'Todavía no… pero merece la pena la espera. ({falta})',
    'Shhh, aún lo estoy preparando. Se abre {falta}.',
    'Paciencia, mi vida. Vuelve el {fecha}.',
    'Está cerrada con siete llaves. Se abre {falta}.',
  ],

  // Secretos escondidos en el pueblo: la luna y las estrellas fugaces (también la estrella del árbol)
  secretos: {
    luna: ['Te amo de aqui a la luna y de vuelta y a pasas de tortuga🌙'],
    estrella: ['¡Hola! Me han dicho que hoy estás especialmente guapa ☃️'],
  },
};

// ── No hace falta tocar nada de aquí hacia abajo ──
const POR_DEFECTO = {
  pie: 'Hecho con cariño, solo para {nombre}.',
  secretos: {
    luna: ['Te quiero hasta la luna y de vuelta.'],
    estrella: ['Pide un deseo. Ya sabes cuál va a ser el mío.'],
  },
};

const sec = AJUSTES.secretos ?? {};
// «muneco» era el nombre antiguo de estos secretos: se sigue aceptando por si lo habías rellenado
const estrellas = [...(sec.estrella ?? []), ...(sec.muneco ?? [])];
export const CONFIG = {
  ...POR_DEFECTO,
  ...AJUSTES,
  // La pregunta de entrada solo vale si es un objeto { pregunta, respuesta }
  entrada: AJUSTES.entrada && typeof AJUSTES.entrada === 'object' && AJUSTES.entrada.pregunta ? AJUSTES.entrada : null,
  secretos: {
    luna: sec.luna?.length ? sec.luna : POR_DEFECTO.secretos.luna,
    estrella: estrellas.length ? estrellas : POR_DEFECTO.secretos.estrella,
  },
};
