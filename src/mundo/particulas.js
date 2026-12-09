// Nieve que cae con profundidad, motas doradas flotando y bokeh cálido en primer plano.
import * as THREE from 'three';

function capa({ n, caja, caida, tam, color, aditivo, alfa, deriva, cerca = 6, lejos = 60, ancla = null }) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n * 3), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos.set([Math.random(), Math.random(), Math.random()], i * 3);
    seed.set([Math.random(), Math.random(), Math.random()], i * 3);
    size[i] = tam[0] + Math.pow(Math.random(), 2.2) * (tam[1] - tam[0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const uniformes = {
    uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...caja) },
    uPx: { value: 1 }, uCaida: { value: caida }, uColor: { value: new THREE.Color(...color) }, uAlfa: { value: alfa },
    uDeriva: { value: deriva }, uCerca: { value: cerca }, uLejos: { value: lejos },
  };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: uniformes,
    vertexShader: /* glsl */`
      attribute vec3 aSeed; attribute float aSize;
      uniform float uTime; uniform vec3 uCam; uniform vec3 uBox; uniform float uPx; uniform float uCaida; uniform float uDeriva; uniform float uCerca; uniform float uLejos;
      varying float vA; varying float vS;
      void main(){
        vec3 q = position * uBox;
        q.y -= uTime * uCaida * (0.55 + aSeed.x * 0.9);
        q.x += sin(uTime * (0.35 + aSeed.y * 0.5) + aSeed.z * 6.28) * uDeriva;
        q.z += cos(uTime * (0.28 + aSeed.x * 0.5) + aSeed.y * 6.28) * uDeriva * 0.8;
        vec3 w = mod(q - uCam + uBox * 0.5, uBox) + uCam - uBox * 0.5;
        vec4 mv = viewMatrix * vec4(w, 1.);
        gl_Position = projectionMatrix * mv;
        float d = max(-mv.z, 0.5);
        gl_PointSize = clamp(aSize * uPx * (34. / d), 1., 60. * uPx);
        vA = (1. - smoothstep(uCerca * 1.5, uLejos, d)) * smoothstep(0.6, 2.2, d) * (0.45 + 0.55 * aSeed.z);
        vS = aSeed.z;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uAlfa; varying float vA; varying float vS;
      void main(){
        float r = length(gl_PointCoord - .5) * 2.;
        float a = 1. - smoothstep(0.15, 1., r);
        gl_FragColor = vec4(uColor * (0.85 + vS * 0.3), a * vA * uAlfa);
      }`,
  }));
  m.frustumCulled = false;
  return { m, uniformes };
}

export function crearParticulas(escena, calidad = 1) {
  const nieve = capa({ n: Math.round(2600 * calidad), caja: [70, 40, 70], caida: 2.4, tam: [1.1, 3.4], color: [0.9, 0.95, 1.1], aditivo: false, alfa: 0.9, deriva: 1.6 });
  const polvo = capa({ n: Math.round(520 * calidad), caja: [60, 22, 60], caida: -0.28, tam: [1.0, 3.2], color: [1.7, 1.2, 0.6], aditivo: true, alfa: 0.55, deriva: 2.4, lejos: 70 });
  const bokeh = capa({ n: Math.round(26 * calidad), caja: [26, 12, 26], caida: -0.12, tam: [14, 34], color: [1.5, 0.95, 0.45], aditivo: true, alfa: 0.05, deriva: 1.2, cerca: 1, lejos: 30 });
  bokeh.m.renderOrder = 5;
  [nieve, polvo, bokeh].forEach((c) => escena.add(c.m));
  return {
    actualizar(t, camara, px) {
      for (const c of [nieve, polvo, bokeh]) {
        c.uniformes.uTime.value = t;
        c.uniformes.uCam.value.copy(camara.position);
        c.uniformes.uPx.value = px;
      }
    },
    nieve, polvo, bokeh,
  };
}
