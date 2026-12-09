// El cielo: degradado, aurora boreal, estrellas, luna, montañas lejanas, trineo y estrellas fugaces.
import * as THREE from 'three';
import { semilla, texLuna, texTrineo, texPunto, clamp } from './base.js';

export const DIR_LUNA = new THREE.Vector3(-0.5, 0.27, -0.79).normalize();

const GLSL_RUIDO = /* glsl */`
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }
`;

export function crearCielo(escena) {
  const grupo = new THREE.Group();
  const uniformes = { uTime: { value: 0 }, uMoon: { value: DIR_LUNA.clone() }, uAurora: { value: 1 } };

  // Bóveda con degradado y aurora
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1000, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uniformes,
      vertexShader: /* glsl */`varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: /* glsl */`
        uniform float uTime; uniform vec3 uMoon; uniform float uAurora; varying vec3 vDir;
        ${GLSL_RUIDO}
        void main(){
          vec3 d = normalize(vDir);
          float y = d.y;
          vec3 zen = vec3(0.004,0.008,0.034);
          vec3 mid = vec3(0.016,0.034,0.115);
          vec3 hor = vec3(0.075,0.1,0.26);
          vec3 col = mix(hor, mid, smoothstep(0.0, 0.32, y));
          col = mix(col, zen, smoothstep(0.28, 0.95, y));
          float m = max(dot(d, uMoon), 0.);
          col += vec3(0.5,0.42,0.5) * pow(m, 14.) * 0.22 + vec3(0.18,0.16,0.28) * pow(m, 3.) * 0.18;
          // aurora: cortinas verticales que ondulan (solo se calcula en su franja del cielo)
          float banda = smoothstep(0.06, 0.26, y) * (1. - smoothstep(0.42, 0.9, y));
          if (banda > 0.001 && uAurora > 0.001) {
            float az = atan(d.x, -d.z);
            float cur = fbm(vec2(az * 2.6 + uTime * 0.025, uTime * 0.04));
            float cur2 = fbm(vec2(az * 6.0 - uTime * 0.05, 3.7));
            float rayos = pow(max(noise(vec2(az * 28.0 + cur * 6., uTime * 0.12)), 0.), 1.8);
            float inten = banda * smoothstep(0.32, 0.78, cur) * (0.35 + 0.65 * rayos);
            vec3 ac = mix(vec3(0.05,0.95,0.55), vec3(0.4,0.25,1.0), smoothstep(0.2, 0.62, y + cur2 * 0.25));
            col += ac * inten * 0.5 * uAurora;
          }
          gl_FragColor = vec4(col, 1.);
        }`,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  grupo.add(dome);

  // Estrellas
  const r = semilla(77);
  const N = 2200;
  const pos = new Float32Array(N * 3), tam = new Float32Array(N), fase = new Float32Array(N), tono = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = r() * 6.283, y = Math.pow(r(), 0.7) * 1.0 - 0.04;
    const rr = Math.sqrt(1 - Math.min(0.999, y * y));
    pos.set([Math.cos(a) * rr * 950, y * 950, Math.sin(a) * rr * 950], i * 3);
    tam[i] = 0.7 + Math.pow(r(), 5) * 3.2; fase[i] = r() * 6.28; tono[i] = r();
  }
  const gEst = new THREE.BufferGeometry();
  gEst.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  gEst.setAttribute('aTam', new THREE.BufferAttribute(tam, 1));
  gEst.setAttribute('aFase', new THREE.BufferAttribute(fase, 1));
  gEst.setAttribute('aTono', new THREE.BufferAttribute(tono, 1));
  const estrellas = new THREE.Points(gEst, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: uniformes.uTime, uPx: { value: 1 } },
    vertexShader: /* glsl */`
      attribute float aTam; attribute float aFase; attribute float aTono; uniform float uTime; uniform float uPx;
      varying float vB; varying float vT;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = aTam * uPx; vB = 0.55 + 0.45 * sin(uTime * (0.7 + aTono * 1.6) + aFase); vT = aTono; }`,
    fragmentShader: /* glsl */`
      varying float vB; varying float vT;
      void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = 1. - smoothstep(0., 1., d); a *= a;
        vec3 c = mix(vec3(.75,.85,1.), vec3(1.,.9,.75), vT); gl_FragColor = vec4(c * (0.7 + vB * 0.6), a * vB); }`,
  }));
  estrellas.frustumCulled = false;
  estrellas.renderOrder = -9;
  grupo.add(estrellas);

  // Luna
  const luna = new THREE.Mesh(
    new THREE.CircleGeometry(40, 48),
    new THREE.MeshBasicMaterial({ map: texLuna(), fog: false, toneMapped: false, color: new THREE.Color(1.5, 1.45, 1.3), transparent: true, depthWrite: false }),
  );
  luna.position.copy(DIR_LUNA).multiplyScalar(850);
  luna.lookAt(0, 0, 0);
  luna.renderOrder = -8;
  grupo.add(luna);
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texPunto(), color: new THREE.Color(0.75, 0.8, 1.3), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.55 }));
  brillo.scale.set(520, 520, 1);
  brillo.position.copy(luna.position).multiplyScalar(0.98);
  brillo.renderOrder = -9;
  grupo.add(brillo);

  // Cordilleras lejanas (siluetas con nieve en la cima)
  function cordillera(radio, alto, semi, c1, c2, fase) {
    const seg = 720, filas = 6;
    const rr = semilla(semi);
    const oct = [[5, 1], [11, 0.55], [23, 0.3], [47, 0.16], [97, 0.08]].map(([f, a]) => [f, a, rr() * 6.28]);
    const cresta = (a) => {
      let s = 0, n = 0;
      for (const [f, am, ph] of oct) { s += am * (1 - Math.abs(Math.sin(a * f * 0.5 + ph + fase))); n += am; }
      return s / n;
    };
    const verts = [], cols = [], idx = [];
    const ca = new THREE.Color(c1), cb = new THREE.Color(c2), cn = new THREE.Color(0.36, 0.45, 0.78);
    const linea = [];
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * 6.283; linea.push(alto * (0.3 + 0.9 * cresta(a))); }
    for (let f = 0; f <= filas; f++) {
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * 6.283;
        const t = f / filas;
        const h = linea[i] * t - 30;
        verts.push(Math.cos(a) * radio, h, Math.sin(a) * radio);
        const c = ca.clone().lerp(cb, t);
        const nieve = suavizar(0.7 + 0.1 * Math.sin(i * 0.37 + fase) + 0.06 * Math.sin(i * 1.3), 0.93, t);
        c.lerp(cn, nieve * (0.7 + 0.3 * Math.sin(i * 0.9 + 1)));
        cols.push(c.r, c.g, c.b);
      }
    }
    for (let f = 0; f < filas; f++) for (let i = 0; i < seg; i++) {
      const a = f * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, depthWrite: true }));
    m.frustumCulled = false;
    m.renderOrder = -7;
    return m;
  }
  const suavizar = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  grupo.add(cordillera(640, 150, 3, new THREE.Color(0.03, 0.045, 0.13), new THREE.Color(0.05, 0.07, 0.19), 0.4));
  grupo.add(cordillera(500, 105, 8, new THREE.Color(0.02, 0.03, 0.09), new THREE.Color(0.035, 0.05, 0.14), 2.1));

  // Trineo de Papá Noel
  const trineo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texTrineo(), transparent: true, depthWrite: false, fog: false, toneMapped: false, color: new THREE.Color(1.3, 1.15, 0.8) }));
  trineo.scale.set(150, 37.5, 1);
  trineo.visible = false;
  trineo.renderOrder = -6;
  grupo.add(trineo);

  // Estrellas fugaces
  const fugaces = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.1, 1.8), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
    m.renderOrder = -5; m.visible = false;
    grupo.add(m);
    fugaces.push({ m, t: 0, dur: 1, activa: false });
  }
  escena.add(grupo);

  const f = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  let proxTrineo = 14 + Math.random() * 10, tTrineo = -1, proxFugaz = 3 + Math.random() * 3;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function actualizar(camara, t, dt) {
    grupo.position.copy(camara.position);
    uniformes.uTime.value = t;
    camara.getWorldDirection(f); f.y = 0; f.normalize();
    rt.crossVectors(f, up).normalize();
    // trineo cruzando de derecha a izquierda
    if (!reducido) {
      proxTrineo -= dt;
      if (tTrineo < 0 && proxTrineo <= 0) { tTrineo = 0; proxTrineo = 60 + Math.random() * 50; }
    }
    if (tTrineo >= 0) {
      tTrineo += dt;
      const p = tTrineo / 22;
      if (p >= 1) { tTrineo = -1; trineo.visible = false; } else {
        const a = 0.95 - p * 1.9;
        tmp.copy(f).multiplyScalar(Math.cos(a)).addScaledVector(rt, Math.sin(a));
        trineo.position.set(tmp.x * 720, 140 + Math.sin(p * 6.283) * 22 + p * 40, tmp.z * 720);
        trineo.material.rotation = Math.sin(p * 12) * 0.03;
        trineo.scale.x = -150; // mira hacia donde vuela
        trineo.visible = true;
      }
    }
    // estrellas fugaces
    if (!reducido) {
      proxFugaz -= dt;
      if (proxFugaz <= 0) {
        proxFugaz = 7 + Math.random() * 12;
        const s = fugaces.find((x) => !x.activa);
        if (s) {
          s.activa = true; s.t = 0; s.dur = 1.3 + Math.random() * 0.6;
          const az = (Math.random() - 0.5) * 1.8, el = 0.28 + Math.random() * 0.4;
          s.az = az; s.el = el; s.dir = Math.random() < 0.5 ? -1 : 1;
        }
      }
    }
    for (const s of fugaces) {
      if (!s.activa) continue;
      s.t += dt;
      const p = s.t / s.dur;
      if (p >= 1) { s.activa = false; s.m.visible = false; continue; }
      const a = s.az + s.dir * p * 0.35;
      tmp.copy(f).multiplyScalar(Math.cos(a)).addScaledVector(rt, Math.sin(a));
      const y = (s.el - p * 0.16) * 800;
      s.m.position.set(tmp.x * 800, y, tmp.z * 800);
      s.m.lookAt(camara.position.x, camara.position.y + y * 0.2, camara.position.z);
      s.m.rotateZ(s.dir * -0.5);
      s.m.scale.set(95, 1.6, 1);
      s.m.material.opacity = Math.sin(p * Math.PI) * 0.95;
      s.m.visible = true;
    }
  }

  return { grupo, actualizar, luna, uniformes, estrellas };
}
