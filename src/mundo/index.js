// Orquestador del mundo 3D: renderizador, cámara que recorre el camino, postproceso (brillo, viñeta, grano) y API para la interfaz.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { Z0, ZFIN, LARGO, xr, yCamino, suave, clamp, mezcla } from './base.js';
import { crearCielo, DIR_LUNA } from './cielo.js';
import { crearPueblo3d, uCasa } from './pueblo3d.js';
import { crearParticulas } from './particulas.js';

const V = THREE.Vector3;
const suavizar = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export function soportaWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

/** u de la cámara cuando está "frente" a la casa de ese día. */
export const uCamara = (d) => uCasa(d);
export const U_MIN = uCamara(1) - 0.012;
export const U_MAX = 0.985;

export function crearMundo(canvas) {
  const movil = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const calidad = movil ? 0.62 : 1;
  let pausado = false;
  // Presupuesto de píxeles: en pantallas enormes (ultrapanorámicas, 4K, móviles con DPR 3) no se pintan más
  // píxeles de los que una gráfica integrada aguanta; el navegador estira el lienzo y el grano disimula el cambio.
  const PRESUPUESTO = movil ? 1.15e6 : 3.0e6;
  let escala = 1; // la baja la calidad adaptable si aun así va lento
  const calcularPx = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, movil ? 1.75 : 2);
    const tope = Math.sqrt(PRESUPUESTO / Math.max(1, window.innerWidth * window.innerHeight));
    return Math.max(0.45, Math.min(dpr, tope) * escala);
  };
  let px = calcularPx();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(px);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.setClearColor(0x050816, 1);

  const escena = new THREE.Scene();
  escena.fog = new THREE.FogExp2(0x0b1238, 0.0082);

  const camara = new THREE.PerspectiveCamera(56, 1, 0.3, 2600);

  // Luz de luna (desde delante-izquierda) + relleno frío + hemisférica
  escena.add(new THREE.HemisphereLight(0x6f86dc, 0x1a2252, 0.85));
  const luzLuna = new THREE.DirectionalLight(0xa9bfff, 1.9);
  luzLuna.position.copy(DIR_LUNA).multiplyScalar(300);
  escena.add(luzLuna);
  const relleno = new THREE.DirectionalLight(0x7a8fe0, 0.5);
  relleno.position.set(30, 40, 80);
  escena.add(relleno);

  const cielo = crearCielo(escena);
  const pueblo = crearPueblo3d(escena, calidad);
  const particulas = crearParticulas(escena, calidad);

  // Postproceso. Sin MSAA: en gráficas Intel (Mesa) el MSAA sobre búfer HalfFloat + bloom pintaba
  // bloques negros en escalera y bajaba a 7 fps. Los bordes los suaviza FXAA al final, que cuesta mucho menos.
  const compositor = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }));
  compositor.addPass(new RenderPass(escena, camara));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.7, 0.95);
  // Si algún píxel llega como NaN/Inf, el desenfoque del bloom lo extiende en bloques: se anula en la entrada.
  const hp = bloom.materialHighPassFilter;
  hp.fragmentShader = hp.fragmentShader.replace(
    'vec4 texel = texture2D( tDiffuse, vUv );',
    'vec4 texel = texture2D( tDiffuse, vUv ); if (any(isnan(texel)) || any(isinf(texel))) texel = vec4(0.); texel = clamp(texel, 0., 32.);',
  );
  hp.needsUpdate = true;
  // El bloom es un halo difuso: calcularlo a la mitad de resolución no se nota y cuesta 4 veces menos.
  const ajustarBloom = bloom.setSize.bind(bloom);
  bloom.setSize = (w, h) => ajustarBloom(Math.max(2, Math.round(w * 0.5)), Math.max(2, Math.round(h * 0.5)));
  compositor.addPass(bloom);
  const grado = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){
        vec2 c = vUv - .5; float r = dot(c, c);
        vec2 off = c * r * 0.012;
        vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
        if (any(isnan(col)) || any(isinf(col))) col = vec3(0.);
        col = clamp(col, 0., 64.);
        col *= 1. - smoothstep(.12, .62, r) * .62;
        float l = dot(col, vec3(.2126,.7152,.0722));
        col = mix(col, col * vec3(.9,.98,1.16), 1. - smoothstep(0., .6, l));
        col = mix(col, col * vec3(1.1,1.0,.86), smoothstep(.6, 2.5, l) * .5);
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  compositor.addPass(grado);
  compositor.addPass(new OutputPass());
  // Último paso, ya en sRGB: FXAA (bordes suaves sin MSAA) + grano de película
  const fxaa = new ShaderPass({
    uniforms: { ...THREE.UniformsUtils.clone(FXAAShader.uniforms), uTime: { value: 0 }, uGrano: { value: 0.022 } },
    vertexShader: FXAAShader.vertexShader,
    fragmentShader: FXAAShader.fragmentShader
      .replace('uniform vec2 resolution;', 'uniform vec2 resolution; uniform float uTime; uniform float uGrano;\n\t\tfloat hashG(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }')
      .replace('gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );',
        'gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv ); gl_FragColor.rgb += (hashG(vUv / resolution + fract(uTime)) - .5) * uGrano; gl_FragColor.a = 1.;'),
  });
  compositor.addPass(fxaa);

  let W = 1, H = 1, calentando = 2; // segundos de margen antes de medir (compilación de shaders, etc.)
  function ajustar() {
    W = window.innerWidth; H = window.innerHeight;
    px = calcularPx();
    renderer.setPixelRatio(px);
    renderer.setSize(W, H, false);
    compositor.setPixelRatio(px);
    compositor.setSize(W, H);
    fxaa.uniforms.resolution.value.set(1 / Math.round(W * px), 1 / Math.round(H * px));
    calentando = 1; // tras un cambio de tamaño, un segundo de margen antes de medir
    camara.aspect = W / H;
    camara.updateProjectionMatrix();
    if (pausado) compositor.render(); // al girar el móvil con la tarjeta abierta, el fondo no se queda en blanco
  }
  window.addEventListener('resize', ajustar);
  ajustar();

  // ── Cámara ──
  const asp = () => W / H;
  let HFOV_MAX = (110 * Math.PI) / 180; // solo frena pantallas extremas (32:9); en 21:9 queda ~103°
  const fovPara = (fv) => Math.min(fv, (2 * Math.atan(Math.tan(HFOV_MAX / 2) / asp()) * 180) / Math.PI);
  // Hacia qué lado (y cuánto) queda la casa más cercana: la cámara gira para encuadrarla
  const casasOrd = pueblo.casas;
  function lateral(u) {
    const f = clamp((u - 0.05) / (0.85 / 22), 0, 22);
    const i = Math.min(21, Math.floor(f)), t = f - i;
    return mezcla(casasOrd[i].lat, casasOrd[i + 1].lat, suave(0.3, 0.7, t));
  }
  function pose(u) {
    u = clamp(u, 0, 1);
    const vert = asp() < 0.9;
    const z = Z0 - u * LARGO;                       // punto de interés en el camino (la casa)
    const zc = z + (vert ? 21 : 30);                // la cámara se queda atrás, en el camino
    const lat = lateral(u) * (1 - suave(0.9, 0.96, u));
    const pos = new V(xr(zc) - lat * 0.06 + (vert ? 0 : 1.6), yCamino(zc) + (vert ? 7.2 : 10.2), zc);
    const zA = z - 1;
    const mira = new V(xr(zA) + lat * (vert ? 0.88 : 0.42), yCamino(zA) + (vert ? 3.6 : 2.4), zA);
    const k = suave(0.93, 0.992, u);
    if (k > 0) {
      const zt = ZFIN + 8, xt = xr(zt), yt = yCamino(zt);
      pos.z += k * (vert ? 22 : 14);
      pos.y += k * (vert ? 3 : 1);
      pos.x = mezcla(pos.x, xt + 2, k);
      mira.lerp(new V(xt, yt + (vert ? 13.5 : 11.5), zt), k);
    }
    return { pos, mira, fov: vert ? 66 : 52 };
  }
  function aereo(t) {
    const vert = asp() < 0.9;
    const z0 = Z0 + 26, zl = Z0 - 150;
    return {
      pos: new V(xr(z0) + (vert ? 4 : 9) + Math.sin(t * 0.09) * 4, (vert ? 42 : 36) + Math.sin(t * 0.07) * 2, z0 + Math.cos(t * 0.06) * 3),
      mira: new V(xr(zl) + 4, vert ? 12 : 9, zl),
      fov: vert ? 70 : 58,
    };
  }

  let modo = 'aereo';
  let u = uCamara(1), uObj = u;
  let vuelo = null;
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => { ptr.x = (e.clientX / W - 0.5) * 2; ptr.y = (e.clientY / H - 0.5) * 2; }, { passive: true });

  const cur = { pos: new V(), mira: new V(), fov: 56 };
  const reloj = new THREE.Clock();
  let t = 0;
  let alFrame = null;
  let frames = 0, acumulado = 0, ultimo = performance.now();

  function frame() {
    const dt = Math.min(0.06, reloj.getDelta());
    const ahora = performance.now(), real = (ahora - ultimo) / 1000;
    ultimo = ahora;
    if (pausado) return;
    t += dt;

    let p;
    if (modo === 'aereo') p = aereo(reducido ? 0 : t);
    else if (modo === 'vuelo') {
      vuelo.t += dt;
      const k = suavizar(clamp(vuelo.t / vuelo.dur, 0, 1));
      const a = vuelo.desde, b = pose(vuelo.u);
      p = { pos: a.pos.clone().lerp(b.pos, k), mira: a.mira.clone().lerp(b.mira, k), fov: mezcla(a.fov, b.fov, k) };
      p.pos.y += Math.sin(k * Math.PI) * 14;
      if (vuelo.t >= vuelo.dur) { u = uObj = vuelo.u; modo = 'libre'; vuelo.fin?.(); vuelo = null; }
    } else {
      u += (uObj - u) * (1 - Math.exp(-dt * 3.4));
      p = pose(u);
    }

    ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 2.5);
    ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 2.5);
    cur.pos.copy(p.pos); cur.mira.copy(p.mira); cur.fov = fovPara(p.fov);
    if (!reducido) {
      cur.pos.x += ptr.sx * 0.9 + Math.sin(t * 0.31) * 0.25;
      cur.pos.y += -ptr.sy * 0.35 + Math.sin(t * 0.43) * 0.12;
      cur.mira.x += ptr.sx * 1.6;
    }
    camara.position.copy(cur.pos);
    camara.lookAt(cur.mira);
    if (Math.abs(camara.fov - cur.fov) > 0.01) { camara.fov = cur.fov; camara.updateProjectionMatrix(); }
    camara.updateMatrixWorld();

    cielo.actualizar(camara, t, dt);
    pueblo.actualizar(t, dt);
    particulas.actualizar(t, camara, px);
    pueblo.humo.material.uniforms.uPx.value = px;
    cielo.estrellas.material.uniforms.uPx.value = px;
    fxaa.uniforms.uTime.value = t;
    compositor.render();
    alFrame?.(dt);

    // Calidad adaptable: se mide el tiempo real de cada fotograma (sin contar pestañas en segundo plano).
    // Si va por debajo de ~42 fps se baja la resolución poco a poco; si ni así, fuera el bloom.
    if (document.hidden) return;
    const r = Math.min(real, 0.5);
    if (calentando > 0) { calentando -= r; return; }
    acumulado += r; frames++;
    if (frames >= 45 || acumulado > 1.5) {
      const media = acumulado / frames;
      frames = 0; acumulado = 0;
      if (media > 0.024) {
        if (escala > 0.62) { escala = Math.max(0.62, escala * 0.86); ajustar(); }
        else if (bloom.enabled) { bloom.enabled = false; calentando = 1; }
      }
    }
  }
  renderer.setAnimationLoop(frame);

  // ── API para la interfaz ──
  const tmp = new V();
  const marcas = [];
  for (const c of pueblo.casas) marcas.push({ dia: c.dia, pos: c.marca });
  marcas.push({ dia: 24, pos: pueblo.arbol.posEstrella.clone().add(new V(0, 3.4, 0)) });
  const salida = marcas.map((m) => ({ dia: m.dia, x: 0, y: 0, dist: 0, visible: false }));

  return {
    aplicarEstados: (dia, abiertos) => pueblo.aplicarEstados(dia, abiertos, dia > 0 ? uCasa(Math.min(dia, 24)) : 0),
    modo: () => modo,
    fijarU(v) { uObj = clamp(v, U_MIN, U_MAX); },
    uActual: () => u,
    saltarA(v) { u = uObj = clamp(v, U_MIN, U_MAX); modo = 'libre'; },
    aereo() { modo = 'aereo'; },
    volarA(v, dur = 4.2) {
      return new Promise((res) => {
        const desde = modo === 'aereo' ? aereo(t) : pose(u);
        if (reducido || dur === 0) { u = uObj = clamp(v, U_MIN, U_MAX); modo = 'libre'; res(); return; }
        uObj = clamp(v, U_MIN, U_MAX);
        vuelo = { t: 0, dur, desde: { pos: desde.pos.clone(), mira: desde.mira.clone(), fov: desde.fov }, u: uObj, fin: res };
        modo = 'vuelo';
      });
    },
    proyectar() {
      marcas.forEach((m, i) => {
        tmp.copy(m.pos).project(camara);
        const o = salida[i];
        o.x = (tmp.x * 0.5 + 0.5) * W;
        o.y = (-tmp.y * 0.5 + 0.5) * H;
        o.dist = camara.position.distanceTo(m.pos);
        o.visible = tmp.z < 1 && Math.abs(tmp.x) < 1.2 && tmp.y > -1.2 && tmp.y < 1.25 && o.dist < 110;
      });
      return salida;
    },
    lunaPantalla() {
      tmp.copy(camara.position).addScaledVector(DIR_LUNA, 850).project(camara);
      const r = (40 / 850) / Math.tan((camara.fov * Math.PI) / 360) * (H / 2);
      return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H, r, delante: tmp.z < 1 };
    },
    estrellaPantalla() {
      const e = pueblo.arbol.posEstrella;
      tmp.copy(e).project(camara);
      const d = camara.position.distanceTo(e);
      const r = (2.4 / d) / Math.tan((camara.fov * Math.PI) / 360) * (H / 2);
      return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H, r, delante: tmp.z < 1 && d < 120 };
    },
    alFrame(fn) { alFrame = fn; },
    pausar(v) { if (pausado && !v) calentando = 0.5; pausado = !!v; },
    _interno: { escena, bloom, compositor, renderer, pueblo, cielo, particulas, grado, calidad: () => ({ px, escala, bloom: bloom.enabled }), hfov: (g) => { HFOV_MAX = (g * Math.PI) / 180; } },
    uCamara, U_MIN, U_MAX,
    destruir() { renderer.setAnimationLoop(null); renderer.dispose(); },
  };
}
