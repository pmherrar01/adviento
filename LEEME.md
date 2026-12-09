# El pueblo de adviento

Un calendario de adviento web: un pueblo nevado en 3D, de noche, con 24 casitas. La cámara recorre el camino al deslizar y cada día se enciende una puerta nueva (según la fecha real). Cada puerta esconde algo distinto: cartas, fotos, cupones canjeables, canciones, vídeos y minijuegos. El día 24 llegas a un gran abeto iluminado, con un final de fuegos artificiales.

- Funciona en móvil, tablet y ordenador, y se puede instalar como app (icono en la pantalla de inicio).
- Una vez cargado, también se abre sin conexión.
- Son archivos estáticos: no hay servidor ni base de datos.
- Si un dispositivo muy antiguo no puede dibujar en 3D, ve automáticamente una rejilla con las 24 puertas (todo lo demás funciona igual).

## 1. Probarlo en tu ordenador

```bash
node probar.mjs
```

Abre `http://localhost:8080`. También te escribe la dirección para abrirlo desde el móvil (misma wifi).

Trucos para probar sin esperar a diciembre:

| Dirección | Qué hace |
|---|---|
| `/?dia=15` | Lo ve como si hoy fuera el 15/12/2026 (aparece «Modo prueba» y **no** toca lo guardado de verdad) |
| `/?dia=24` | Todo abierto, para ver el final |
| `/?dia=15&reset=1` | Borra lo guardado en modo prueba y empieza de cero |
| `/?sin3d=1` | Fuerza la rejilla en vez del pueblo 3D (para ver cómo queda en un móvil antiguo) |

## 2. Personalizarlo (lo único que tienes que tocar)

1. **`js/config.js`**: su nombre, tu firma, tu WhatsApp, el aviso automático (ver el punto 4) y una pregunta secreta de entrada opcional.
2. **`js/contenido.js`**: las 24 sorpresas. Los días marcados con ✏️ son los que más conviene reescribir con vuestra historia. Al principio del archivo hay un resumen de todos los tipos disponibles.
3. **Fotos**: copia las imágenes a `assets/fotos/` con los nombres que aparecen en `contenido.js` (`02.jpg`, `10.jpg`, `13.jpg`, `21a.jpg`, `21b.jpg`, `21c.jpg`, `24.jpg`). Si falta una, se ve un recuadro con el nombre del archivo que falta.
4. **Canciones y vídeos**: pega el enlace de YouTube o Spotify en `url`, o pon un `.mp3`/`.mp4` en `assets/audio/` y su ruta.
5. **Canción de fondo**: copia el MP3 de «Nana del miedo» (DELLAFUENTE) a `assets/audio/nana-del-miedo.mp3` (el nombre está en `musica`, en `config.js`). Empieza al pulsar «Entrar», suena en bucle y se para sola mientras suena una canción o un vídeo de un día. Ella la silencia con el altavoz de arriba a la derecha. Si el archivo no está, suena una cajita de música con «Noche de paz». Ojo: con el repo público, el MP3 también queda descargable desde GitHub.
6. **`manifest.webmanifest`**: cambia `name` y `short_name` por el nombre que quieras que lleve la app en su móvil.

Consejo: reduce las fotos antes de subirlas (unos 1200 px de lado y menos de 400 KB cada una); así cargan rápido con datos móviles.

## 3. Publicarlo en GitHub Pages (gratis)

Esta carpeta (`g`) tiene que ser **su propio repositorio**, no una parte de otro más grande.

1. En GitHub: **New repository** → nombre (p. ej. `adviento`) → **Public** (en la cuenta gratuita, Pages solo funciona con repos públicos) → sin README.
2. En esta carpeta:
   ```bash
   cd ~/Escritorio/g
   git init -b main
   git add .
   git commit -m "Calendario de adviento"
   git remote add origin https://github.com/TU_USUARIO/adviento.git
   git push -u origin main
   ```
   Haz estos comandos **dentro de la carpeta `g`**: al hacer `git init` ahí se crea un repositorio nuevo e independiente (la carpeta `Escritorio` tiene otro repositorio distinto y no se toca). Comprueba con `git remote -v` que apunta a tu repo nuevo antes de hacer `push`.
3. En el repo: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**.
4. En 1-2 minutos te da la dirección: `https://TU_USUARIO.github.io/adviento/`. Esa es la que le envías.
5. En el móvil, que la abra y pulse *Añadir a pantalla de inicio* (iPhone: Compartir → Añadir a pantalla de inicio).

Para cambiar algo más adelante: edita, `git add . && git commit -m "cambios" && git push`, y a los pocos minutos lo ve actualizado.

**Privacidad (importante):** al ser un repositorio público, **cualquiera que encuentre el repo puede leer todos los textos y ver tu número de WhatsApp** (están en `js/contenido.js` y `js/config.js`). La página no sale en buscadores, pero el repo sí es visible en tu perfil de GitHub. Si no quieres eso:
- No pongas en el contenido nada que no te importe que lea otra persona, y deja `whatsapp: ''` usando el aviso automático (punto 4).
- O usa Cloudflare Pages / Netlify, que publican sin hacer público el repositorio.

## 4. ¿Me llegan los cupones al móvil?

- **WhatsApp (`whatsapp` en `config.js`)**: al canjear un cupón se abre WhatsApp **en el móvil de ella** con el mensaje ya escrito hacia tu número, y **ella tiene que pulsar «enviar»**. WhatsApp no permite enviar mensajes solo desde una web. Si no lo envía, no te llega nada.
- **Aviso automático (`aviso` en `config.js`)**: gratis y sin cuentas. Instala en tu móvil la app **ntfy**, suscríbete a un nombre largo e inventado (p. ej. `guada-adviento-7k2q9x`) y escribe ese mismo nombre en `aviso`. Cuando ella canjee un cupón, te llega una notificación al instante **sin que ella haga nada**. Si rellenas `aviso`, ya no se abre WhatsApp. El mensaje pasa por el servicio público ntfy.sh y el nombre hace de contraseña, así que no uses uno fácil de adivinar.

## 5. El motor 3D (solo si quieres retocar el pueblo)

El pueblo está en `src/mundo/` (three.js) y se compila a un único archivo, `vendor/mundo.js`, que **ya está compilado y subido**. Solo tienes que volver a compilar si cambias algo dentro de `src/mundo/`:

```bash
npm install     # la primera vez
node construir.mjs
```

## 6. Cómo funciona por dentro

- Las puertas se desbloquean con la **fecha del dispositivo** (día N de diciembre de `anio`). Del 25/12 en adelante, todo queda abierto.
- Lo que ella abre, resuelve y canjea se guarda **en su dispositivo** (no hay servidor). Si borra los datos del navegador, vuelve a empezar.
- Las farolas del camino se encienden hasta la casa del día de hoy.
- Secretos: la luna y la estrella del árbol del final son pulsables (sus frases están en `config.js`, en `secretos`).
- Sonido: cajita de música generada en el momento (no hay archivos de audio). Se activa con el botón de la esquina.
