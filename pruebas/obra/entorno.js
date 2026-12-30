// El lugar de verdad alrededor de la obra: la colonia medida (entorno/barrio.js), sus calles de tierra, los cerros de cada rumbo (sol/sitio.js), matas y árboles.
// Es lo mismo que rodea al recorrido (index.html); aquí se monta sobre los sombreadores de la obra. Solo existe en la obra real: el dibujo no lo lleva.
import * as THREE from 'three';
import * as COLONIA from '../entorno/barrio.js';
import { SITIO, horizonte } from '../sol/sitio.js';
import { CX, CZ } from './casa.js';
import { merge, stamp, weekly, canopy } from './world.js';

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t);
// la bruma: mismo color que el horizonte del cielo; uD0 descuenta lo lejos que se para la cámara con el teleobjetivo de la hoja
export const AIRE = { uAirL: { value: new THREE.Color() }, uAirS: { value: new THREE.Color() }, uAirD: { value: new THREE.Vector2(1, 0) }, uAirK: { value: 1 }, uAf: { value: 1 }, uMq: { value: 0 }, uCi: { value: 1 }, uSolV: { value: new THREE.Vector3(0, 1, 0) }, uD0: { value: 0 } };
const AIRE_GLSL = `
uniform vec3 uAirL, uAirS, uSolV; uniform vec2 uAirD; uniform float uAirK, uAf, uMq, uCi, uD0;
vec3 aireEn(vec3 d) { float s = max(dot(normalize(d.xz + 1e-5), uAirD), 0.0); return mix(uAirL, uAirS, 0.18 * s + 0.62 * s * s * s * s); }
`;
const RUIDO = `
float gH(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(gH(i), gH(i + vec2(1., 0.)), f.x), mix(gH(i + vec2(0., 1.)), gH(i + vec2(1.)), f.x), f.y); }`;
const LEJOS = (s) => s.replace('length(vA) / 1250.', 'max(0., length(vA) - uD0) / 1250.');

const ruido2 = (() => { const H = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  return (x, z) => { const ix = Math.floor(x), iz = Math.floor(z); let fx = x - ix, fz = z - iz; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz); const a = H(ix, iz), b = H(ix + 1, iz), c = H(ix, iz + 1), d = H(ix + 1, iz + 1); return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz; }; })();
// plano alrededor de la casa y, más allá de la colonia, los cerros con la altura real de cada rumbo
export const cerro = (x, z) => { const r = Math.hypot(x, z), e = (a, b) => ease(clamp((r - a) / (b - a))), wx = x + 60 * (ruido2(x / 210 + 3, z / 210) - .5), wz = z + 60 * (ruido2(x / 210 + 40, z / 210 + 9) - .5);
  let c = 0, a = 1, f = 1 / 520, w = 1; for (let i = 0; i < 5; i++) { let n = 1 - Math.abs(2 * ruido2(wx * f + 11.3 * i + 5, wz * f - 7.7 * i + 2) - 1); n = n * n * w; w = clamp(n * 1.8); c += n * a; a *= .48; f *= 2.13; }
  /* la colonia está en lo plano; más allá, cada rumbo sube hasta la altura real de sus cerros (sol/sitio.js): altos al nororiente, nada hacia el mar */
  const hz = Math.tan(horizonte(SITIO.azJardin + 90 + Math.atan2(z, x) * 180 / PI) * PI / 180), q = clamp((r - 270) / 760);
  return -.45 + .55 * e(214, 250) + hz * 1000 * q * q * (3 - 2 * q) * (.52 + .5 * c) + e(230, 420) * 3 * ruido2(x / 74 + 9, z / 74 + 4); };

// el suelo de la obra ('dry'): tierra de lote, calles con rodadas y ladera, metro a metro. Se monta sobre weekly() para que las cepas sigan funcionando
export function sueloReal(m) {
  const base = m.onBeforeCompile;
  m.color.setHex(0xffffff);
  m.onBeforeCompile = (s, r) => {
    base(s, r); Object.assign(s.uniforms, AIRE);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vSwP;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSwP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vSwP;\n' + RUIDO + AIRE_GLSL + 'vec3 zN() { return normalize(cross(dFdx(vSwP), dFdy(vSwP)) + 1e-9); }\nvoid main() {').replace('#include <map_fragment>', `
    { vec2 gp = vSwP.xz; float gx = max(length(dFdx(gp)), length(dFdy(gp))), gd = min(length(vSwP - cameraPosition), 700. * gx), lejos = gd;
      float n9 = mix(gN(mat2(.946, .326, -.326, .946) * gp / 9.), .5, smoothstep(250., 700., lejos)), n45 = gN(mat2(.829, .559, -.559, .829) * gp / 45. + 17.3), n220 = gN(mat2(.438, .899, -.899, .438) * gp / 220. + 41.7);
      vec4 g1 = texture2D(map, vMapUv), g2 = texture2D(map, mat2(.799, .602, -.602, .799) * vMapUv * .37 + vec2(.31, .77)), ga = texture2D(map, vMapUv, 15.5);
      vec4 gt = mix(g1, g2, smoothstep(.36, .64, gN(gp / 6.3 + 5.1) * .7 + gN(gp / 2.3) * .3)); gt = mix(gt, ga, smoothstep(60., 250., lejos));
      vec3 gc = vec3(.312, .284, .240); gc = mix(gc, vec3(.418, .390, .340), smoothstep(.44, .74, n45 * .6 + n9 * .4)); gc = mix(gc, vec3(.222, .196, .160), smoothstep(.55, .78, n220 * .5 + (1. - n9) * .5) * .8);
      gc = mix(gc, vec3(.268, .256, .178), smoothstep(.48, .70, n45 * .35 + n9 * .35 + (1. - n220) * .3) * .7); gc *= .90 + .2 * n9;
      gc *= clamp(mix(vec3(1.), gt.rgb / ga.rgb, .8), .5, 1.5);
      float casaD = max(abs(gp.x) - 6.2, abs(gp.y) - 10.), cub = smoothstep(6., 60., casaD) * clamp(.30 + .75 * n45 + .35 * (n220 - .5) + .3 * (n9 - .5), 0., .9);
      ${COLONIA.GLSL_SUELO}
      vec3 vm = vec3(.105, .112, .068) * (.8 + .5 * n9), vs = vec3(0.); float cu = 0.;
      for (int k = 0; k < 2; k++) { float T = k == 0 ? 2.7 : 6.1; vec2 q = (k == 0 ? gp : mat2(.8, .6, -.6, .8) * gp) / T, id = floor(q), f = fract(q); float best = 0.; vec3 cb = vm;
        for (int j = 0; j < 4; j++) { vec2 o = vec2(j & 1, j >> 1) - step(f, vec2(.5)), c = id + o; float h = gH(c + 3.7), h2 = gH(c * 1.7 + 11.); if (h > cub * 1.25) continue;
          vec2 e = f - o - .5 - (vec2(h2, gH(c + 29.)) - .5) * .6; float r = (.2 + .26 * h2) * (1. + .3 * (gN(e * 9. + c * 5.) - .5)), d = length(e) / r, m = 1. - smoothstep(.75, 1.05, d); float sb = dot(normalize(e + 1e-4), -uAirD);
          if (m > best) { best = m; cb = mix(vec3(.150, .158, .090), vec3(.120, .135, .092), h2) * (1.05 - .55 * smoothstep(-.6, .9, sb) * d) * (.75 + .5 * gN(e * 22. + c)); } }
        float w = 1. - smoothstep(.18, .55, gx / T); vs += mix(vm * cub * .62, cb * best, w) * (1. - cu); cu += mix(cub * .62, best, w) * (1. - cu); }
      float cerca = max(smoothstep(26., 75., gd), smoothstep(12., 22., cameraPosition.y) * smoothstep(11., 20., casaD)); gc = mix(gc, gc * (1. - cu) + vs, cerca);
      { vec3 nT = zN(); float pend = 1. - abs(nT.y); gc = mix(gc, vec3(.315, .29, .25) * (.7 + .5 * n9), smoothstep(.16, .42, pend) * .55); }
      diffuseColor.rgb = gc; }`).replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', LEJOS(`{ vec3 vA = vSwP - cameraPosition; gl_FragColor.rgb = mix(gl_FragColor.rgb, aireEn(vA), (1. - exp(-pow(length(vA) / 1250., 1.15))) * uAirK); }
#include <tonemapping_fragment>`));
  };
  m.customProgramCacheKey = () => 'weekly-suelo';
}

export function buildEntorno(R, samples, phone) {
  const grupo = new THREE.Group(), realOnly = (main) => ({ main, paper: null, nd: null }), ob = new THREE.Object3D(), c = new THREE.Color();
  // ---- los cerros, en el mismo material del suelo
  {
    const NR = phone ? 70 : 104, NA = phone ? 300 : 460, pos = [], uv = [], idx = [];
    for (let j = 0; j <= NR; j++) { const r = 200 * Math.pow(7.5, j / NR); for (let i = 0; i < NA; i++) { const a = (i + (j & 1) * 0.5) / NA * PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, cerro(x, z), z); uv.push(x, z); } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const p = j * NA + i, q = j * NA + (i + 1) % NA, P1 = p + NA, Q1 = q + NA; if (j & 1) idx.push(p, q, P1, q, Q1, P1); else idx.push(p, q, Q1, p, Q1, P1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); stamp(g, -2, 0);
    const m = new THREE.Mesh(g, R.dry); m.userData.sets = realOnly(R.dry); m.userData.sinAO = m.userData.sky = true; m.frustumCulled = false; m.receiveShadow = false; grupo.add(m); grupo.userData.cerros = m;
  }
  // ---- la colonia
  const uOutR = { value: new THREE.Vector3(0, 0, 1e4) };
  const B = COLONIA.crearBarrio({ THREE, CX, CZ, MOBILE: phone, cerro: (x, y) => cerro(x - CX, y - CZ), uOutR, AIRE, AIRE_GLSL, RUIDO });
  B.grupo.visible = true;
  for (const m of [B.solido, B.calado]) { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = LEJOS(s.fragmentShader); }; m.customProgramCacheKey = ((k) => () => 'obra-' + k)(m.customProgramCacheKey()); }
  B.grupo.traverse((o) => { if (!o.isMesh && !o.isLineSegments) return; o.userData.sets = realOnly(o.material); o.userData.vecino = true; if (o.userData.lejos || o.isLineSegments) o.userData.sinAO = true; });
  grupo.add(B.grupo); grupo.userData.barrio = B; grupo.userData.ola = uOutR;   // .z = radio de la ola con que se levanta la colonia (main.js)

  // ---- matas a la orilla de la calle, en los baldíos y en la ladera; y los árboles de la colonia
  const rr = ((s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(907);
  const blades = (n, rad, h0, h1, wd) => { const p = []; for (let i = 0; i < n; i++) { const a = rr() * 6.283, d = Math.sqrt(rr()) * rad, x = Math.cos(a) * d, z = Math.sin(a) * d, h = h0 + rr() * (h1 - h0), le = 0.25 + rr() * 0.35, b = rr() * 6.283, bx = Math.cos(b) * wd, bz = Math.sin(b) * wd; p.push(x - bx, 0, z - bz, x + bx, 0, z + bz, x + Math.cos(a) * h * le, h, z + Math.sin(a) * h * le); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g; };
  const bulto = (l, ap = 0.8) => merge(l.map(([x, y, z, s]) => { const g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.72 + 0.56 * ruido2(p.getX(i) / s * 2.3 + p.getY(i) / s * 1.9 + x * 9, p.getZ(i) / s * 2.3 + y * 7); p.setXYZ(i, p.getX(i) * k + x, Math.max(-0.05, p.getY(i) * k * ap + y), p.getZ(i) * k + z); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; }));
  const mataM = weekly(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.12 }));
  const siembra = (geo, lugares, k, cols, sombra) => {
    if (!lugares.length) return; stamp(geo, -2, 0);
    const im = new THREE.InstancedMesh(geo, mataM, lugares.length);
    lugares.forEach(([x, z, s, y = 0], i) => { const h = ruido2(x * 1.7, z * 1.3 + 4), h2 = ruido2(z * 1.9 + 9, x * 1.1); s *= k; ob.position.set(x, y - 0.03, z); ob.rotation.set(0, x * 5.1 + z, 0); ob.scale.set(s * (0.8 + 0.5 * h), s * (0.7 + 0.6 * h2), s * (0.8 + 0.5 * h2)); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); im.setColorAt(i, c.set(cols[i % cols.length]).multiplyScalar(0.85 + 0.3 * h)); });
    im.userData.sets = realOnly(mataM); im.castShadow = !!sombra; im.receiveShadow = true; im.frustumCulled = false; im.userData.vecino = true; if (!sombra) im.userData.sinAO = true; grupo.add(im);
  };
  // la calle de enfrente es patio de maniobras durante la obra: ahí no hay matas
  const obraLibre = (x, y) => !(x > -2.5 && x < 15 && y > 19.5 && y < 27), M = COLONIA.MATAS.filter(([x, y]) => obraLibre(x, y)).map(([x, y, s]) => [x - CX, y - CZ, s]);
  const mata = bulto([[0, 0.24, 0, 0.4], [0.34, 0.17, 0.13, 0.27], [-0.28, 0.18, -0.2, 0.3], [0.02, 0.15, -0.34, 0.22]]), baja = bulto([[0, 0.14, 0, 0.27], [0.44, 0.12, 0.1, 0.24], [-0.4, 0.12, 0.2, 0.22], [0.1, 0.1, -0.46, 0.2]], 0.6);
  siembra(mata, M.filter((_, i) => i % 2 === 0), 1.05, [0x5d6544, 0x535d42, 0x6b7050], true);
  siembra(baja, M.filter((_, i) => i % 2), 1.1, [0x868066, 0x6a6e52, 0x8d8468], true);
  siembra(blades(26, 0.24, 0.14, 0.42, 0.014), M.flatMap(([x, z, s]) => [[x + 0.7, z + 0.3, s], [x - 0.5, z - 0.5, s * 0.8]]).filter(([x, z]) => obraLibre(x + CX, z + CZ)), 1.2, [0xa89c74, 0x97906a, 0xb3a682], false);
  { const L = [], n = phone ? 700 : 2600; for (let t = 0; L.length < n && t < n * 30; t++) { const a = rr() * 6.283, d = 150 + Math.pow(rr(), 1.15) * 470, x = Math.cos(a) * d, z = Math.sin(a) * d; if (ruido2(x * 0.07 + 31, z * 0.07 + 7) < 0.24 + rr() * 0.3 || COLONIA.enCiudad(x + CX, z + CZ)) continue; const s = 0.9 + rr() * rr() * 1.5; L.push([x, z, s, cerro(x, z) - 0.1 * s]); }
    siembra(bulto([[0, 0.22, 0, 0.46], [0.42, 0.16, 0.15, 0.3], [-0.32, 0.18, -0.28, 0.34]]), L, 1, [0x5f6748, 0x6d7152, 0x545f44, 0x77754f, 0x666a4c], false); }
  // encinos (copa ancha y baja) y olivos (copa abierta), los que se ven en las fotos de la colonia
  const tronco = (l) => merge(l.map(([a, b, r0, r1]) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), g = new THREE.CylinderGeometry(r1, r0, len, 7); g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); return g; }));
  const k = phone ? 0.22 : 0.42, copa = (l, s0, s1) => canopy(l.map((q) => [...q.slice(0, 6), Math.round(q[6] * k)]), s0, s1);
  const TIPO = {
    encino: [tronco([[[0, 0, 0], [-0.5, 1.1, 0.08], 0.16, 0.1], [[-0.5, 1.1, 0.08], [-1.05, 1.8, 0.1], 0.1, 0.05], [[0.04, 0, 0], [0.1, 1.3, -0.15], 0.17, 0.11], [[0.1, 1.3, -0.15], [0.15, 2.3, -0.25], 0.11, 0.05], [[0.06, 0.1, 0.02], [1.2, 1.8, 0.35], 0.12, 0.05]]), copa([[-1.1, 1.85, 0.1, 1.05, 0.72, 1.0, 330], [0.1, 2.4, -0.25, 1.25, 0.8, 1.15, 420], [1.3, 1.95, 0.35, 1.05, 0.7, 1.0, 320], [0.3, 1.8, 1.05, 0.85, 0.6, 0.8, 200], [-0.35, 1.85, -1.1, 0.85, 0.6, 0.8, 200]], 0.15, 0.27), R.leafDark, COLONIA.ARBOLES.encino],
    olivo: [tronco([[[0, 0, 0], [-0.05, 1.3, 0], 0.2, 0.13], [[-0.05, 1.3, 0], [-0.4, 2.7, 0.1], 0.13, 0.05], [[-0.02, 1.1, 0], [0.9, 2.9, 0.3], 0.11, 0.04]]), copa([[-0.5, 2.85, 0, 1.25, 0.85, 1.15, 400], [0.95, 3.1, 0.3, 1.0, 0.7, 0.95, 260], [-0.2, 3.5, -0.4, 1.0, 0.65, 0.95, 240]], 0.15, 0.27), R.olive, COLONIA.ARBOLES.olivo],
  };
  for (const [tr, co, hoja, L] of Object.values(TIPO)) for (const [g, mat] of [[tr, R.bark], [co, hoja]]) {
    stamp(g, -2, 0); const im = new THREE.InstancedMesh(g, mat, L.length);
    L.forEach(([x, y, s], i) => { const h = ruido2(x * 1.3 + 5, y * 1.7), h2 = ruido2(y * 1.9 + 2, x * 0.8); ob.position.set(x - CX, -0.05, y - CZ); ob.rotation.set((h - 0.5) * 0.12, x * 3.7 + y, (h2 - 0.5) * 0.12); ob.scale.set(s * (0.8 + 0.5 * h), s * (0.78 + 0.45 * h2), s * (0.9 + 0.4 * h * h2)); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); });
    im.userData.sets = realOnly(mat); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData.vecino = im.userData.sinAO = true; grupo.add(im);
  }
  return grupo;
}
