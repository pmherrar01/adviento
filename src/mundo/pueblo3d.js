// El pueblo en 3D: terreno nevado, 23 casas con ventanas que se encienden, pinos, farolas y el gran abeto del día 24.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Z0, ZFIN, LARGO, xr, altura, semilla, suave, clamp, texLuz, texTablones, texPunto, texHaz } from './base.js';

const C = (r, g, b) => new THREE.Color(r, g, b);
const CUERPOS = [0x4a3527, 0x3a3f4f, 0x5a2a33, 0x2d4636, 0x6b5030, 0x3b3a5c, 0x57463a];
const TEJADOS = [0x1c2233, 0x2a2230, 0x1d2a2e, 0x2b2a2a];

// u (0..1) de cada día a lo largo del camino
export const uCasa = (d) => (d >= 24 ? 0.985 : 0.05 + ((d - 1) / 22) * 0.85);
export const zDeU = (u) => Z0 - u * LARGO;

// ───────────── Geometría auxiliar ─────────────
function parte(geo, color, pos = [0, 0, 0], rotY = 0, rotX = 0) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (rotX) g.rotateX(rotX);
  if (rotY) g.rotateY(rotY);
  g.translate(pos[0], pos[1], pos[2]);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}

function prisma(w, d, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

const BOX = new THREE.BoxGeometry(1, 1, 1);
const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ───────────── Casas ─────────────
function construirCasa(dia, r, matEstructura) {
  const w = 5.2 + r() * 1.6, d = 5.4 + r() * 1.8, hb = 3.3 + r() * 0.9, hr = 2.3 + r() * 0.9;
  const cuerpo = new THREE.Color(CUERPOS[Math.floor(r() * CUERPOS.length)]);
  const tejado = new THREE.Color(TEJADOS[Math.floor(r() * TEJADOS.length)]);
  const marco = new THREE.Color(0xd9cfbf);
  const nieve = C(0.92, 0.95, 1.0);
  const madera = new THREE.Color(0x24170f);
  const partes = [];
  const cristales = [];

  // cuerpo y tejado
  partes.push(parte(caja(w, hb, d), cuerpo, [0, hb / 2, 0]));
  partes.push(parte(caja(w + 0.3, 0.35, d + 0.3), new THREE.Color(0x151515), [0, 0.1, 0]));
  const vuelo = 0.55;
  partes.push(parte(prisma(w + vuelo * 2, d + vuelo * 2, hr), tejado, [0, hb, 0]));
  partes.push(parte(prisma(w + vuelo * 2 - 0.5, d + vuelo * 2 + 0.05, hr * 0.97), nieve, [0, hb + 0.2, 0]));
  // frontón decorado
  partes.push(parte(caja(0.18, 0.18, d + vuelo * 2 + 0.2), nieve, [0, hb + hr + 0.12, 0]));

  // chimenea
  const cx = (r() < 0.5 ? -1 : 1) * w * 0.22, cz = -d * 0.18;
  const cyBase = hb + hr * 0.5;
  partes.push(parte(caja(0.95, 2.4, 0.95), new THREE.Color(0x3a2f2a), [cx, cyBase + 0.9, cz]));
  partes.push(parte(caja(1.15, 0.28, 1.15), nieve, [cx, cyBase + 2.2, cz]));
  const chimenea = new THREE.Vector3(cx, cyBase + 2.5, cz);

  // puerta
  partes.push(parte(caja(1.7, 2.6, 0.2), marco, [0, 1.3, d / 2 + 0.02]));
  partes.push(parte(caja(1.35, 2.35, 0.2), madera, [0, 1.18, d / 2 + 0.1]));
  partes.push(parte(caja(0.1, 0.1, 0.1), new THREE.Color(0xc99a4a), [0.45, 1.15, d / 2 + 0.22]));
  partes.push(parte(caja(2.6, 0.18, 1.5), nieve, [0, 2.95, d / 2 + 0.7]));          // marquesina con nieve
  partes.push(parte(caja(2.4, 0.16, 1.4), madera, [0, 2.8, d / 2 + 0.7]));
  cristales.push(parte(new THREE.PlaneGeometry(1.0, 0.34), new THREE.Color(1, 1, 1), [0, 2.6, d / 2 + 0.215]));      // montante sobre la puerta

  // ventanas
  const ventana = (x, y, cara) => {
    let px = x, pz = d / 2, rot = 0;
    if (cara === 'd') { px = w / 2; pz = x; rot = Math.PI / 2; }
    if (cara === 'i') { px = -w / 2; pz = x; rot = -Math.PI / 2; }
    const off = (g, lz) => {
      const c = Math.cos(rot), s = Math.sin(rot);
      return [px + s * lz, y, pz + c * lz, g];
    };
    const [fx, fy, fz] = off(0, 0.04);
    partes.push(parte(caja(1.25, 1.4, 0.14), marco, [fx, fy, fz], rot));
    const [gx, gy, gz] = off(0, 0.115);
    cristales.push(parte(new THREE.PlaneGeometry(0.98, 1.12), new THREE.Color(1, 1, 1), [gx, gy, gz], rot));
    const [bx, by, bz] = off(0, 0.125);
    partes.push(parte(caja(0.07, 1.12, 0.05), marco, [bx, by, bz], rot));
    partes.push(parte(caja(0.98, 0.07, 0.05), marco, [bx, by, bz], rot));
    const [sx, sy, sz] = off(0, 0.35);
    partes.push(parte(caja(1.45, 0.14, 0.5), nieve, [sx, sy - 0.78, sz], rot));
  };
  ventana(-w * 0.3, 2.0, 'f');
  ventana(w * 0.3, 2.0, 'f');
  ventana(-d * 0.15, 2.0, 'd');
  ventana(d * 0.15, 2.0, 'i');
  if (r() < 0.6) ventana(-d * 0.15, 2.0, 'i');

  // buhardilla
  if (r() < 0.55) {
    partes.push(parte(caja(1.3, 1.1, 0.9), cuerpo, [0, hb + hr * 0.38, d / 2 - 0.5]));
    partes.push(parte(prisma(1.7, 1.1, 0.8), tejado, [0, hb + hr * 0.38 + 0.55, d / 2 - 0.5]));
    cristales.push(parte(new THREE.PlaneGeometry(0.6, 0.62), new THREE.Color(1, 1, 1), [0, hb + hr * 0.38 + 0.05, d / 2 - 0.04]));
  }

  const estructura = new THREE.Mesh(mergeGeometries(partes, false), matEstructura);
  const cristal = new THREE.Mesh(mergeGeometries(cristales, false), new THREE.MeshBasicMaterial({ color: C(0.01, 0.015, 0.05), toneMapped: false }));
  return { w, d, hb, hr, estructura, cristal, chimenea };
}

// Haz de luz: se desvanece hacia arriba y se apaga si la cámara se acerca (para no tapar la vista)
function matHaz() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uOp: { value: 0.2 }, uColor: { value: new THREE.Color(1.0, 0.8, 0.46) } },
    vertexShader: /* glsl */`varying vec2 vUv; varying float vD; varying float vF;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vD = length(mv.xyz);
        vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`uniform float uOp; uniform vec3 uColor; varying vec2 vUv; varying float vD; varying float vF;
      void main(){ float h = vUv.y; float a = pow(clamp(1. - h, 0., 1.), 1.4) * smoothstep(0., .05, h) * smoothstep(14., 60., vD) * pow(clamp(vF, 0., 1.), 2.2);
        gl_FragColor = vec4(uColor, a * uOp); }`,
  });
}

// ───────────── Pinos ─────────────
function geoPino(escala = 1, niveles = 3) {
  const partes = [];
  const oscuro = C(0.02, 0.085, 0.085), nevado = C(0.7, 0.8, 0.97);
  for (let i = 0; i < niveles; i++) {
    const t = i / (niveles - 1 || 1);
    const rad = (2.3 - t * 1.0) * escala, alto = (3.5 - t * 0.7) * escala, y0 = (1.1 + i * 2.1) * escala;
    const g = new THREE.ConeGeometry(rad, alto, 8, 1, false);
    g.translate(0, y0 + alto / 2, 0);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
    for (let k = 0; k < pos.count; k++) {
      const tt = clamp((pos.getY(k) - y0) / alto, 0, 1);
      const c = oscuro.clone().lerp(nevado, Math.pow(tt, 1.4) * 0.92 + (k % 3 === 0 ? 0.04 : 0));
      col.set([c.r, c.g, c.b], k * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    partes.push(g.toNonIndexed());
  }
  const tr = new THREE.CylinderGeometry(0.28 * escala, 0.38 * escala, 1.5 * escala, 6);
  tr.translate(0, 0.7 * escala, 0);
  const tc = new Float32Array(tr.attributes.position.count * 3).fill(0.06);
  tr.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  partes.push(tr.toNonIndexed());
  for (const g of partes) { if (!g.attributes.uv) continue; g.deleteAttribute('uv'); }
  return mergeGeometries(partes, false);
}

// ───────────── Mundo ─────────────
export function crearPueblo3d(escena, calidad = 1) {
  const r = semilla(1224);
  const grupo = new THREE.Group();
  escena.add(grupo);
  const tex = { luz: texLuz(), tablones: texTablones(), punto: texPunto(), haz: texHaz() };

  // Terreno
  const AN = 300, LG = 540, SX = Math.round(150 * calidad), SZ = Math.round(270 * calidad);
  const zc = (Z0 + ZFIN) / 2 - 10;
  const geoSuelo = new THREE.PlaneGeometry(AN, LG, SX, SZ);
  geoSuelo.rotateX(-Math.PI / 2);
  const p = geoSuelo.attributes.position, colS = new Float32Array(p.count * 3);
  const rr = semilla(3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) + zc;
    const y = altura(x, z);
    p.setXYZ(i, x, y, z);
    const d = Math.abs(x - xr(z));
    const camino = 1 - suave(2.4, 4.6, d);
    const lejos = suave(30, 140, d);
    const ruido = 0.94 + 0.06 * Math.sin(x * 0.7 + z * 0.4) * Math.sin(z * 0.5 - x * 0.2);
    const c = C(0.8, 0.86, 1.0).lerp(C(0.5, 0.6, 0.9), lejos * 0.55).lerp(C(0.5, 0.56, 0.78), camino * 0.8);
    colS.set([c.r * ruido, c.g * ruido, c.b * ruido], i * 3);
  }
  geoSuelo.setAttribute('color', new THREE.BufferAttribute(colS, 3));
  geoSuelo.computeVertexNormals();
  const suelo = new THREE.Mesh(geoSuelo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }));
  grupo.add(suelo);

  // Destellos sobre la nieve (purpurina)
  {
    const N = Math.round(1400 * calidad), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const z = Z0 + 10 - r() * (LARGO + 40), d = (r() - 0.5) * 70;
      const x = xr(z) + d;
      pos.set([x, altura(x, z) + 0.06, z], i * 3);
      const k = 0.4 + r() * 1.4; col.set([k, k, k * 1.1], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    grupo.add(new THREE.Points(g, new THREE.PointsMaterial({ map: tex.punto, size: 0.28, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })));
  }

  // Casas
  const matEst = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.tablones, roughness: 0.9, metalness: 0 });
  const casas = [];
  const lad = [];
  for (let d = 1; d <= 23; d++) {
    const u = uCasa(d), z = zDeU(u);
    const lado = (d % 2 === 0 ? 1 : -1) * (r() < 0.12 ? -1 : 1);
    const dist = 7.6 + r() * 2.2;
    const x = xr(z) + lado * dist;
    const c = construirCasa(d, r, matEst);
    const g = new THREE.Group();
    g.position.set(x, altura(x, z) - 0.15, z);
    g.rotation.y = (lado > 0 ? -Math.PI / 2 : Math.PI / 2) + (r() - 0.5) * 0.22;
    g.add(c.estructura, c.cristal);

    // charco de luz sobre la nieve
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: tex.luz, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: C(1, 0.8, 0.5) }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.3, c.d / 2 + 6.9);
    pool.visible = false;
    g.add(pool);
    // haz de luz que señala las sorpresas sin abrir
    const haz = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.6, 44, 24, 1, true), matHaz());
    haz.position.set(0, c.hb + c.hr + 22, 0);
    haz.visible = false;
    g.add(haz);
    grupo.add(g);

    lad.push({ x, z });
    g.updateMatrixWorld(true);
    const fuente = c.chimenea.clone().applyMatrix4(g.matrixWorld);
    const marca = new THREE.Vector3(0, c.hb + c.hr + 1.6, 0).applyMatrix4(g.matrixWorld);
    casas.push({ dia: d, lat: lado * dist, grupo: g, cristal: c.cristal, pool, haz, estado: 'bloqueada', fuente, marca, altoTotal: c.hb + c.hr });
  }

  // Pinos (instanciados)
  const pinoGeo = geoPino(1, 3);
  const pinoMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const lugares = [];
  const rp = semilla(444);
  const xArbol = xr(ZFIN + 8), zArbol = ZFIN + 8;
  for (let intento = 0; intento < 7000 && lugares.length < Math.round(820 * calidad); intento++) {
    const z = Z0 + 50 - rp() * (LARGO + 140);
    const d = 7 + Math.pow(rp(), 1.25) * 125;
    const x = xr(z) + (rp() < 0.5 ? -1 : 1) * d;
    if (d < 13 && rp() < 0.62) continue;
    if (z > Z0 - 8 && d < 22) continue;
    if (lad.some((h) => Math.hypot(h.x - x, h.z - z) < 7)) continue;
    if (Math.hypot(x - xArbol, z - zArbol) < 24 && z < zArbol + 30) continue;
    const e = 0.8 + rp() * 1.3 + (d > 40 ? rp() * 0.9 : 0);
    lugares.push([x, altura(x, z) - 0.1, z, e, rp() * 6.28]);
  }
  const pinos = new THREE.InstancedMesh(pinoGeo, pinoMat, lugares.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), s3 = new THREE.Vector3();
  lugares.forEach(([x, y, z, e, a], i) => {
    e3.set((rp() - 0.5) * 0.08, a, (rp() - 0.5) * 0.08);
    q.setFromEuler(e3);
    s3.set(e, e * (0.9 + rp() * 0.3), e);
    m4.compose(new THREE.Vector3(x, y, z), q, s3);
    pinos.setMatrixAt(i, m4);
  });
  grupo.add(pinos);

  // Farolas a lo largo del camino
  const NF = 32;
  const farolas = [];
  const posF = new Float32Array(NF * 3);
  const mastil = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.6, metalness: 0.5 }), NF);
  for (let i = 0; i < NF; i++) {
    const u = 0.018 + (i / (NF - 1)) * 0.95, z = zDeU(u);
    const lado = i % 2 ? 1 : -1;
    const x = xr(z) + lado * 3.6, y = altura(x, z);
    farolas.push({ u, x, y, z });
    m4.compose(new THREE.Vector3(x, y + 1.6, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    mastil.setMatrixAt(i, m4);
    posF.set([x, y + 3.35, z], i * 3);
  }
  grupo.add(mastil);
  const gF = new THREE.BufferGeometry();
  gF.setAttribute('position', new THREE.BufferAttribute(posF, 3));
  const colHalo = new Float32Array(NF * 3), colNucleo = new Float32Array(NF * 3);
  gF.setAttribute('color', new THREE.BufferAttribute(colHalo, 3));
  const gN = gF.clone(); gN.setAttribute('color', new THREE.BufferAttribute(colNucleo, 3));
  const halo = new THREE.Points(gF, new THREE.PointsMaterial({ map: tex.punto, size: 7, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  const nucleo = new THREE.Points(gN, new THREE.PointsMaterial({ map: tex.punto, size: 1.1, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  grupo.add(halo, nucleo);
  const poolsFarola = farolas.map((f) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: tex.luz, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: C(1, 0.78, 0.45) }));
    m.rotation.x = -Math.PI / 2; m.position.set(f.x, f.y + 0.28, f.z); grupo.add(m);
    return m;
  });

  // Gran abeto del día 24
  const arbol = crearAbeto(grupo, tex, xArbol, zArbol);

  // Humo de las chimeneas
  const PUFF = 7;
  const nHumo = casas.length * PUFF;
  const posH = new Float32Array(nHumo * 3), edadH = new Float32Array(nHumo), actH = new Float32Array(nHumo);
  const gH = new THREE.BufferGeometry();
  gH.setAttribute('position', new THREE.BufferAttribute(posH, 3));
  gH.setAttribute('aEdad', new THREE.BufferAttribute(edadH, 1));
  gH.setAttribute('aAct', new THREE.BufferAttribute(actH, 1));
  const humo = new THREE.Points(gH, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uPx: { value: 1 }, uTex: { value: tex.punto } },
    vertexShader: /* glsl */`attribute float aEdad; attribute float aAct; uniform float uPx; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
        float d = max(-mv.z, 1.); gl_PointSize = (14. + aEdad * 46.) * uPx * (22. / d); vA = sin(clamp(aEdad,0.,1.) * 3.1416) * 0.42 * aAct; }`,
    fragmentShader: /* glsl */`uniform sampler2D uTex; varying float vA; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vec3(.62,.68,.82), t.a * vA); }`,
  }));
  humo.frustumCulled = false;
  grupo.add(humo);
  const semH = Array.from({ length: nHumo }, () => ({ v: 0.8 + Math.random() * 0.6, dx: (Math.random() - 0.3) * 1.5, off: Math.random() }));
  casas.forEach((c, ci) => { for (let k = 0; k < PUFF; k++) edadH[ci * PUFF + k] = k / PUFF; });

  // ── Estados ──
  const warm = C(2.6, 1.5, 0.55);
  function aplicarEstados(diaActual, abiertos, uHoy) {
    casas.forEach((c) => {
      const d = c.dia;
      const est = d > diaActual ? 'bloqueada' : abiertos[d] ? 'abierta' : d === diaActual ? 'hoy' : 'pendiente';
      c.estado = est;
      c.pool.visible = est !== 'bloqueada';
      c.haz.visible = est === 'hoy' || est === 'pendiente';
      c.haz.material.uniforms.uOp.value = est === 'hoy' ? 0.42 : 0.2;
      c.grupo.userData.est = est;
      c.cristal.material.color.copy(est === 'bloqueada' ? C(0.018, 0.026, 0.07) : warm);
      c.pool.material.opacity = est === 'hoy' ? 1 : est === 'pendiente' ? 0.85 : 0.65;
    });
    arbol.encender(diaActual >= 24 ? (abiertos[24] ? 1 : 0.85) : 0.04);
    // farolas encendidas hasta el pueblo de hoy
    farolas.forEach((f, i) => {
      const on = f.u <= uHoy + 0.03;
      f.on = on;
      const [a, b, c2] = on ? [0.55, 0.4, 0.2] : [0, 0, 0];
      colHalo.set([a, b, c2], i * 3);
      colNucleo.set(on ? [3, 2.4, 1.5] : [0.08, 0.08, 0.12], i * 3);
      poolsFarola[i].material.opacity = on ? 0.5 : 0;
    });
    gF.attributes.color.needsUpdate = true;
    gN.attributes.color.needsUpdate = true;
    casas.forEach((c, ci) => { for (let k = 0; k < PUFF; k++) actH[ci * PUFF + k] = c.estado === 'bloqueada' ? 0 : 1; });
    gH.attributes.aAct.needsUpdate = true;
  }

  function actualizar(t, dt) {
    casas.forEach((c, ci) => {
      if (c.estado === 'hoy') c.cristal.material.color.setRGB(2.6 + Math.sin(t * 2.1 + ci) * 0.5, 1.55 + Math.sin(t * 2.1 + ci) * 0.3, 0.55);
      else if (c.estado === 'pendiente') { const k = 0.8 + Math.sin(t * 1.6 + ci) * 0.18; c.cristal.material.color.setRGB(2.6 * k, 1.5 * k, 0.55 * k); }
      if (c.haz.visible) c.haz.material.uniforms.uOp.value = (c.estado === 'hoy' ? 0.42 : 0.2) * (0.8 + 0.2 * Math.sin(t * 1.4 + ci));
      for (let k = 0; k < PUFF; k++) {
        const i = ci * PUFF + k;
        edadH[i] += dt / 5.5;
        if (edadH[i] >= 1) edadH[i] -= 1;
        const e = edadH[i], s = semH[i];
        posH[i * 3] = c.fuente.x + s.dx * e * 3.2 + Math.sin(t * 0.7 + i) * 0.4 * e;
        posH[i * 3 + 1] = c.fuente.y + e * 7.5 * s.v;
        posH[i * 3 + 2] = c.fuente.z + e * 1.2;
      }
    });
    gH.attributes.position.needsUpdate = true;
    gH.attributes.aEdad.needsUpdate = true;
    arbol.actualizar(t);
  }

  return { grupo, casas, arbol, aplicarEstados, actualizar, humo, suelo, xArbol, zArbol };
}

// ───────────── El gran abeto ─────────────
function crearAbeto(grupo, tex, x, z) {
  const g = new THREE.Group();
  const y0 = altura(x, z);
  g.position.set(x, y0 - 0.2, z);
  // limpiar un claro bajo el árbol: plaza de nieve pisada
  const placa = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshBasicMaterial({ map: tex.luz, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: C(1, 0.8, 0.5) }));
  placa.rotation.x = -Math.PI / 2; placa.position.y = 0.4;
  g.add(placa);

  const partes = [];
  const niveles = [[8.4, 7, 1.6], [7.3, 6.6, 5], [6.2, 6.2, 8.4], [5.0, 5.8, 11.8], [3.9, 5.4, 15.2], [2.7, 5.0, 18.5]];
  const oscuro = C(0.02, 0.095, 0.085), nevado = C(0.72, 0.82, 0.98);
  niveles.forEach(([rad, alto, yb]) => {
    const gc = new THREE.ConeGeometry(rad, alto, 14, 1, false);
    gc.translate(0, yb + alto / 2, 0);
    const pos = gc.attributes.position, col = new Float32Array(pos.count * 3);
    for (let k = 0; k < pos.count; k++) {
      const tt = clamp((pos.getY(k) - yb) / alto, 0, 1);
      const c = oscuro.clone().lerp(nevado, Math.pow(tt, 1.7) * 0.8);
      col.set([c.r, c.g, c.b], k * 3);
    }
    gc.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const ng = gc.toNonIndexed(); ng.deleteAttribute('uv');
    partes.push(ng);
  });
  const tr = new THREE.CylinderGeometry(0.9, 1.3, 3, 10); tr.translate(0, 1.4, 0);
  tr.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tr.attributes.position.count * 3).fill(0.06), 3));
  const ntr = tr.toNonIndexed(); ntr.deleteAttribute('uv'); partes.push(ntr);
  const cuerpo = new THREE.Mesh(mergeGeometries(partes, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }));
  g.add(cuerpo);

  // luces
  const N = 520;
  const luces = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  const rl = semilla(808);
  const base = [], fase = [];
  const m4 = new THREE.Matrix4();
  const paleta = [C(3.2, 2.5, 1.4), C(3.4, 2.9, 2.2), C(3.0, 1.8, 0.7), C(3.3, 1.3, 0.9), C(2.6, 2.6, 3.2)];
  for (let i = 0; i < N; i++) {
    const nv = niveles[Math.floor(Math.pow(rl(), 0.8) * niveles.length)];
    const [rad, alto, yb] = nv;
    const f = 0.12 + rl() * 0.8, a = rl() * 6.283;
    const rr = rad * (1 - f) * 1.02 + 0.15;
    m4.makeTranslation(Math.cos(a) * rr, yb + alto * f * 0.96, Math.sin(a) * rr);
    luces.setMatrixAt(i, m4);
    base.push(paleta[Math.floor(rl() * paleta.length)].clone());
    fase.push([rl() * 6.28, 0.8 + rl() * 2.4]);
    luces.setColorAt(i, base[i]);
  }
  g.add(luces);

  // estrella
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const an = -Math.PI / 2 + (k * Math.PI) / 5, rd = k % 2 ? 0.7 : 1.7;
    k ? s.lineTo(Math.cos(an) * rd, Math.sin(an) * rd) : s.moveTo(Math.cos(an) * rd, Math.sin(an) * rd);
  }
  s.closePath();
  const estrella = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: C(4, 3.1, 1.4), toneMapped: false }));
  estrella.position.set(0, 24.7, -0.2);
  g.add(estrella);
  const brilloEst = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.punto, color: C(1.4, 1.0, 0.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  brilloEst.scale.set(9, 9, 1); brilloEst.position.set(0, 24.7, 0);
  g.add(brilloEst);
  // regalos al pie
  const reg = [];
  const col = [C(0.35, 0.05, 0.1), C(0.05, 0.2, 0.14), C(0.12, 0.12, 0.3), C(0.4, 0.28, 0.08)];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + 0.4, rr = 9.5 + rl() * 3.5, w = 1.3 + rl() * 1.4, h = 1 + rl() * 1.2;
    const px = Math.cos(a) * rr, pz = Math.sin(a) * rr;
    reg.push(parte(caja(w, h, w), col[i % 4], [px, h / 2, pz], a));
    reg.push(parte(caja(w + 0.04, h + 0.04, 0.22), C(0.9, 0.7, 0.3), [px, h / 2, pz], a));
    reg.push(parte(caja(0.22, h + 0.04, w + 0.04), C(0.9, 0.7, 0.3), [px, h / 2, pz], a));
  }
  const regalos = new THREE.Mesh(mergeGeometries(reg.map((r) => { r.deleteAttribute('uv'); return r; }), false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 }));
  g.add(regalos);
  grupo.add(g);

  let nivel = 0.04;
  const tmp = new THREE.Color();
  return {
    grupo: g,
    posEstrella: new THREE.Vector3(x, y0 + 24.7, z),
    encender(n) { nivel = n; placa.material.opacity = 0.85 * (n > 0.5 ? 1 : 0); estrella.material.color.setRGB(4 * Math.max(n, 0.03), 3.1 * Math.max(n, 0.03), 1.4 * Math.max(n, 0.03)); brilloEst.material.opacity = n > 0.5 ? 1 : 0; },
    actualizar(t) {
      for (let i = 0; i < N; i++) {
        const k = nivel * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * fase[i][1] + fase[i][0])));
        tmp.copy(base[i]).multiplyScalar(Math.max(k, 0.012));
        luces.setColorAt(i, tmp);
      }
      luces.instanceColor.needsUpdate = true;
    },
  };
}
