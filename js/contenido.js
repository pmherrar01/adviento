// ─────────────────────────────────────────────────────────────
//  CONTENIDO DE LAS 24 PUERTAS  ·  aquí está todo lo que ella va a ver
// ─────────────────────────────────────────────────────────────
//
//  Cada día es un objeto con un "titulo" y un "tipo". Tipos disponibles:
//
//   carta       texto: '...'  (\n\n separa párrafos)  firma?  ps?
//   foto        fotos: [{src, pie, encuadre?}]   (una o varias; se desliza)
//               encuadre: las fotos se ven en cuadrado; si se cortan las caras, pon 'arriba',
//               'abajo' o un % (0% = parte de arriba, 50% = centro, 100% = parte de abajo)
//   cancion     titulo2, artista, dedicatoria, url   (url: YouTube, Spotify o .mp3 en assets/audio/)
//   video       url (YouTube o .mp4 en assets/audio/), pie
//   cupon       emoji, nombre, texto            (se canjea y te llega un WhatsApp)
//   adivinanza  pregunta + (opciones+correcta) o (respuesta), pista, mensaje   (correcta cuenta desde 0)
//   rascar      revelado (lo que hay bajo la capa plateada), mensaje
//   atrapa      objetivo, mensaje               (minijuego de corazones)
//   memoria     pares: ['🎄', ...] o rutas de foto, mensaje
//   puzzle      foto, mensaje                   (puzzle de 9 piezas)
//   regalo      toques, mensaje                 (un regalo que se desenvuelve)
//   final       texto, foto?, encuadre?, regalo:{titulo, texto}   (día 24)
//
//  Cualquier día puede llevar varios bloques a la vez:
//      { titulo: '...', bloques: [ {tipo:'carta',...}, {tipo:'foto',...} ] }
//
//  En los textos puedes usar {nombre} y {de}.
//  Las fotos van en assets/fotos/ (ej. 'assets/fotos/02.jpg').
//  Los marcados con ✏️ son los que más conviene personalizar.
// ─────────────────────────────────────────────────────────────

export const CONTENIDO = [
  // 1 ──────────────────────────────────────────────
  {
    titulo: 'Se abre el pueblo',
    tipo: 'carta',
    texto:
      'Hola, {nombre}.\n\n' +
      'He construido un pueblecito escondido entre la nieve, solo para ti. Tiene 24 casitas y en cada una hay algo guardado: recuerdos, risas, juegos, planes… y alguna sorpresa más.\n\n' +
      'Cada día se abrirá una puerta nueva. Sin prisa y sin trampas (vale, un poquito de curiosidad sí se permite).\n\n' +
      'Que empiece la cuenta atrás hacia la Navidad más bonita.',
  },
  // 2 ──────────────────────────────────────────────  ✏️ pon tu foto en assets/fotos/02.jpg
  {
    titulo: 'Un recuerdo nuestro',
    tipo: 'foto',
    fotos: [{ src: 'assets/fotos/02.jpg', pie: 'Este día lo guardo en un cajón del corazón.' }],
  },
  // 3 ──────────────────────────────────────────────
  {
    titulo: 'Pregunta importante',
    tipo: 'adivinanza',
    pregunta: '¿Cuánto te quiero?',
    opciones: ['Un poquito', 'Bastante', 'Mucho', 'A cachos y a ratos'],
    correcta: 3, // se cuenta desde 0: 0 = la primera opción, 3 = la cuarta
    fallos: ['Mmm, ¡no! Eso se me queda cortísimo 🙈', 'Casi… pero te quiero más que eso 😏'],
    mensaje: '¡Respuesta correcta! Y no hay premio mayor que ese: lo tienes de por vida. 💛',
  },
  // 4 ──────────────────────────────────────────────  ✏️
  {
    titulo: 'Un cupón para ti',
    tipo: 'cupon',
    emoji: '🍽️',
    nombre: 'Cenita',
    texto: 'Vale por una cena a elgir, estás invitada, no valido en el atrio...',
  },
  // 5 ──────────────────────────────────────────────  ✏️
  {
    titulo: 'Rasca y gana',
    tipo: 'rascar',
    revelado: 'PREMIO: una escapada de desconexion',
    mensaje: 'Eres la persona con la que más me río y con la que mejor me siento. Reclama tu premio cuando quieras.',
  },
  // 6 ──────────────────────────────────────────────  ✏️ añade el enlace de vuestra canción
  {
    titulo: 'Nuestra canción',
    tipo: 'cancion',
    titulo2: 'Esta canción es nuestra',
    artista: 'Dellafuente',
    dedicatoria: 'Cada vez que suena me acuerdo de ti. Ponte los auriculares y dale al play.',
    url: 'https://www.youtube.com/watch?v=2Eqylw9QEbI',
  },
  // 7 ──────────────────────────────────────────────
  {
    titulo: 'Lluvia de corazones',
    tipo: 'atrapa',
    objetivo: 12,
    mensaje: '¡Lo has conseguido!',
  },
  // 8 ──────────────────────────────────────────────  ✏️
  {
    titulo: 'Cosas pequeñas',
    tipo: 'carta',
    texto:
      'Hay cosas pequeñas de ti que me encantan:\n\n' +
      '• Como haces todo lo posible para que este todo perfecto y controlado.\n' +
      '• El empeño que pones en algo que preparas para los demas.\n' +
      '• Lo familiar que eres.\n' +
      'Con esas cosas pequeñas se construye todo lo grande.',
  },
  // 9 ──────────────────────────────────────────────
  {
    titulo: 'Memoria navideña',
    tipo: 'memoria',
    pares: ['🌹', '🥂', '🕯️', '🌙', '🎶', '💍'],
    mensaje: '¡Todas las parejas encontradas! Como nosotros: hechos para encontrarnos. 🎄',
  },
  // 10 ─────────────────────────────────────────────  ✏️ assets/fotos/10.jpg
  {
    titulo: 'Un día cualquiera contigo',
    tipo: 'foto',
    fotos: [{ src: 'assets/fotos/10.jpg', pie: 'Los días cualquiera contigo son mis favoritos.' }],
  },
  // 11 ─────────────────────────────────────────────
  {
    titulo: 'Desenvuelve esto',
    tipo: 'regalo',
    toques: 5,
    mensaje: 'Dentro había… desayuno juntos a elegir. 🎁',
  },
  // 12 ─────────────────────────────────────────────  ✏️
  {
    titulo: 'Otro cupón',
    tipo: 'cupon',
    emoji: '🎬',
    nombre: 'Noche de peli y manta',
    texto: 'Tú eliges la peli, yo pongo las palomitas, la manta… y los abrazos.',
  },
  // 13 ─────────────────────────────────────────────  ✏️ assets/fotos/13.jpg (si no existe, se genera un dibujo)
  {
    titulo: 'El puzzle',
    tipo: 'puzzle',
    foto: 'assets/fotos/13.jpg',
    mensaje: 'Pieza a pieza, así se construye lo nuestro. 🧩',
  },
  // 14 ─────────────────────────────────────────────  ✏️
  {
    titulo: 'Razones para quererte',
    tipo: 'carta',
    texto:
      'Si me pidieran tres razones para quererte, no podría. Se me quedarían cortas. Pero te dejo tres:\n\n' +
      '1. Porque has estado cuando nadie lo ha hecho.\n\n' +
      '2. Porque me das razones para querer dia a dia.\n\n' +
      '3. Porque cuando llego a casa, casa eres tú.',
  },
  // 15 ─────────────────────────────────────────────  ✏️
  {
    titulo: 'Otro regalito',
    tipo: 'regalo',
    toques: 7,
    mensaje: 'Dentro había… un masaje, canjeable hoy mismo. 🎁',
  },
  // 16 ─────────────────────────────────────────────
  {
    titulo: 'Acertijo de invierno',
    tipo: 'adivinanza',
    pregunta: 'Tengo ciudades, pero no casas. Tengo montañas, pero no árboles. Tengo agua, pero no peces. ¿Qué soy?',
    respuesta: ['mapa', 'un mapa', 'el mapa'],
    pista: 'Si te pierdes, me abres.',
    fallos: ['Frío, frío… ❄️', 'Mmm, casi, piénsalo un poquito más 🤔', 'Uy, que se te enfría el cacao ☕'],
    mensaje: '¡Un mapa! Y como tú: contigo siempre sé por dónde ir. 🧭',
  },
  // 17 ─────────────────────────────────────────────  ✏️
  {
    titulo: 'Rasca otra vez',
    tipo: 'rascar',
    revelado: 'PREMIO: elegir el plan del sábado 🗓️',
    mensaje: 'Hoy mandas tú. Lo que decidas, ahí estaré.',
  },
  // 18 ─────────────────────────────────────────────  ✏️
  {
    titulo: 'Cena donde tú quieras',
    tipo: 'cupon',
    emoji: '🍝',
    nombre: 'Cena donde tú elijas',
    texto: 'Cualquier sitio, cualquier cocina, cualquier día. Invito yo.',
  },
  // 19 ─────────────────────────────────────────────
  {
    titulo: 'Más corazones',
    tipo: 'atrapa',
    objetivo: 18,
    mensaje: '¡Eres rapidísima! Con tanta puntería, el único corazón que no puedes esquivar es el mío. 💘',
  },
  // 20 ─────────────────────────────────────────────  ✏️
  {
    titulo: 'Otra canción',
    tipo: 'cancion',
    titulo2: 'Para bailar en el salón',
    artista: 'Mia kila',
    dedicatoria: 'Pon esta canción, apaga la luz principal y baila como si nadie te viera. (Yo te veo y me encanta).',
    url: 'https://www.youtube.com/watch?v=fkXWN0FgipU',
  },
  // 21 ─────────────────────────────────────────────  ✏️ assets/fotos/21a.jpg, 21b.jpg, 21c.jpg
  {
    titulo: 'Tres momentos',
    tipo: 'foto',
    fotos: [
      { src: 'assets/fotos/21a.jpg', pie: 'Uno.' },
      { src: 'assets/fotos/21b.jpg', pie: 'Dos.' },
      { src: 'assets/fotos/21c.jpg', pie: 'Tres. Y los que nos quedan.' },
    ],
  },
  // 22 ─────────────────────────────────────────────
  {
    titulo: 'Memoria de invierno',
    tipo: 'memoria',
    pares: ['🍫', '🧦', '🛷', '🔔', '🕯️', '🍊'],
    mensaje: '¡Perfecto! Para el invierno solo hacen falta chocolate caliente, calcetines… y tú. 🍫',
  },
  // 23 ─────────────────────────────────────────────  ✏️
  {
    titulo: 'Ya casi',
    tipo: 'carta',
    texto:
      'Mañana es Nochebuena, {nombre}.\n\n' +
      'Estos días he disfrutado imaginando tu cara cada vez que abrías una puerta. Ojalá te hayan hecho sonreír aunque sea la mitad de lo que me haces sonreír tú a mí.\n\n' +
      'Mañana se abre la última casa: la más grande del pueblo. Ve preparando el corazón.',
  },
  // 24 ─────────────────────────────────────────────  ✏️ el gran final
  {
    titulo: 'Nochebuena',
    tipo: 'final',
    texto:
      'Querida {nombre}:\n\n' +
      'Este pueblo es pequeño, pero lo he hecho con todo lo que tengo. Cada casita era una excusa para decirte lo mismo de 24 maneras distintas: que contigo, todo es mejor.\n\n' +
      'Gracias por cada risa, por cada abrazo y por quedarte, sobre todo por eso, por quedarte.\n\n' +
      'Te amo. Feliz Navidad.',
    foto: 'assets/fotos/24.jpg',
    encuadre: '25%', // la foto es vertical: así se ven vuestras caras y no solo el ramo
    regalo: {
      titulo: 'Y ahora… tu regalo',
      texto: 'Ven a buscarme: tu regalo de verdad te está esperando en persona. 🎁',
    },
  },
];
