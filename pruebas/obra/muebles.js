/* Los muebles, plantas, coches y puertas del recorrido, llegando a la obra en sus semanas. Es la misma casa amueblada que se camina en index.html:
   sale de ahí con tools/exporta_obra.js y vive en obra/muebles/ (muebles.bin + las imágenes de los materiales con dibujo).
   · Vértice: 12 bytes (posición en 16 bits, normal en 2 bytes, número de pieza); con dibujo, 8 más de uv. Va tal cual a la tarjeta: la malla lleva la escala.
   · Todo lo de una pieza (semana, caída, pie desde el que crece) está en una textura chica; el sombreador lo busca por su número. Así no se repite por vértice.
   · Una pieza que aún no llega se colapsa en el vértice: no cuesta pixeles ni necesita descarte. */
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { V, stamp, addMesh, DM, U } from './world.js';
import { CX, CZ } from './casa.js';

const BASE = 'obra/muebles/', EST = 'ligera/';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const azar = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

/* cuándo se amuebla cada cuarto: [nivel, x0, x1, y0, y1, empieza, termina]. Va al paso de la cámara (GUION de main.js): primero la planta alta, luego la baja */
export const CUARTOS = [
  [1, 5.79, 8.05, 11.8, 16.7, 33.0, 33.7], [1, 8.05, 12.6, 11.8, 13.0, 33.3, 33.9], [1, 8.05, 12.6, 13.0, 16.7, 33.5, 34.2], [1, 5.79, 12.6, 16.7, 20.8, 33.75, 34.5], [1, 1.43, 5.79, 15.6, 18.3, 33.1, 34.0],
  [1, 7.56, 12.6, 0, 3.9, 33.4, 34.6], [1, 7.56, 12.6, 3.9, 5.23, 33.2, 34.2], [1, 8.8, 12.6, 5.23, 8.23, 32.7, 33.4], [1, 9.1, 12.6, 8.23, 9.5, 33.0, 33.9], [1, 7.4, 8.8, 5.23, 8.26, 33.2, 33.9],
  [1, 1.43, 5.79, 11.8, 15.6, 33.4, 34.4], [1, 1.43, 6.6, 8.26, 11.8, 34.3, 35.0], [1, 6.6, 12.6, 8.26, 11.8, 32.5, 33.2],
  [0, 9.03, 12.6, 0, 2.55, 34.2, 34.9], [0, 10.85, 12.6, 7.9, 9.5, 35.0, 35.6], [0, 7.4, 12.6, 2.55, 9.5, 34.9, 35.75], [0, 1.43, 7.4, 4.25, 8.26, 37.6, 39.0], [0, 1.43, 5.82, 8.26, 10.92, 36.9, 37.7],
  [0, 9.03, 10.82, 11.82, 13.86, 34.2, 34.9], [0, 10.82, 12.6, 11.82, 13.86, 36.0, 36.9], [0, 1.43, 5.82, 15.71, 17.31, 34.2, 35.0], [0, 1.43, 5.82, 10.92, 15.71, 35.8, 36.5],
  [0, 5.82, 12.6, 13.86, 19.93, 39.0, 39.4], [0, 5.82, 12.6, 8.26, 13.86, 36.4, 37.2],
  [0, -1, 9.03, -1, 4.25, 38.2, 39.2], [0, -1, 1.43, 4.25, 17.31, 34.0, 35.4], [0, -1, 5.82, 17.31, 21, 34.4, 35.6],
];
const ESCALERA = [9.03, 12.6, 9.4, 11.9];   // su barandal llega con la cancelería, antes que los muebles
const VERDE = /hoja|agave|strel|olive|corteza|pampa|eucalipto|verde$/i;

function semana(p, i, verde) {
  const [cx, , cz, w, nv, r, y0, y1] = p, x = cx + CX, y = cz + CZ, piso = nv ? 3.25 : 0;
  if (w === 9) return nv ? 32.5 + 0.5 * azar(i) : 33.6 + 0.9 * clamp(y / 20, 0, 1);
  if (x > ESCALERA[0] && x < ESCALERA[1] && y > ESCALERA[2] && y < ESCALERA[3] && w !== 3 && r > 0.3) return nv ? 30.7 : 30.2;
  const q = CUARTOS.find((c) => c[0] === nv && x >= c[1] && x <= c[2] && y >= c[3] && y <= c[4]) || [nv, 0, 0, 0, 0, 34, 35], d = q[6] - q[5], alto = clamp((y0 - piso - 0.02) / 1.4, 0, 1);
  if (y1 - y0 < 0.05 && r > 0.6 && y0 - piso < 0.08) return q[5];   // tapetes: antes que lo que va encima
  if (w === 3 || verde) return q[6] + 0.05 + 0.3 * azar(i);
  return q[5] + d * (0.05 + 0.45 * alto + 0.45 * azar(i));
}

const COD_VS = `uniform float uNow; uniform highp sampler2D uPz; attribute float aPza; attribute float aNo; varying vec3 vSwP;
vec3 octo(float k) { vec2 e = vec2(mod(k, 256.), floor(k / 256.)); e = (e - 256. * step(127.5, e)) / 127.; vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.); n.xy += mix(vec2(t), vec2(-t), step(0., n.xy)); return normalize(n); }
void main() {
  int pzI = int(aPza + .5); vec4 pzA = texelFetch(uPz, ivec2(0, pzI), 0), pzB = texelFetch(uPz, ivec2(1, pzI), 0);`;
// igual que FALL_GLSL de world.js, pero en metros de mundo (la malla está en unidades de 16 bits)
const COD_CAE = `vec3 pzW = (modelMatrix * vec4(position, 1.)).xyz;
  { float ar = 1. - clamp((uNow - pzA.x) / max(pzA.z, 1e-3), 0., 1.);
    if (ar > 0.) { if (pzA.y > 0.) pzW.y += pzA.y * ar * ar * ar; else if (pzA.y < 0.) pzW = pzB.xyz + (pzW - pzB.xyz) * max(1. - ar * ar * ar, .02); }
    if (pzA.x > uNow + 1e-4) pzW = vec3(0., -900., 0.); }
  vSwP = pzW; vec3 transformed = (inverse(modelMatrix) * vec4(pzW, 1.)).xyz;`;
const COD_ES = `
  vec3 esN = abs((vec4(vNormal, 0.0) * viewMatrix).xyz), esX = dFdx(vSwP), esY = dFdy(vSwP); vec3 esC;
  if (esN.y >= esN.x && esN.y >= esN.z) esC = textureGrad(uEsH, vSwP.xz * uEsM, esX.xz * uEsM, esY.xz * uEsM).rgb;
  else if (esN.x >= esN.z) esC = textureGrad(uEsV, vSwP.zy * uEsM, esX.zy * uEsM, esY.zy * uEsM).rgb;
  else esC = textureGrad(uEsV, vSwP.xy * uEsM, esX.xy * uEsM, esY.xy * uEsM).rgb;
  diffuseColor.rgb *= mix(uEsP.rgb, mix(vec3(dot(esC, vec3(0.333))), esC, uEsT.w) * uEsT.rgb, uEsP.w);`;

let PZ = null;   // textura de piezas: fila = pieza; [semana, caída, tarda, 0] [pie x, y, z, 0]
/* cualquier material para mallas de este archivo; es = {h, v, m, t, p} pinta con la estampa del recorrido */
export function deMueble(m, es) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uNow = U.real; s.uniforms.uPz = PZ;
    s.vertexShader = s.vertexShader.replace('void main() {', COD_VS).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = octo(aNo);').replace('#include <begin_vertex>', COD_CAE);
    if (es) { Object.assign(s.uniforms, es); s.fragmentShader = 'uniform sampler2D uEsH, uEsV; uniform float uEsM; uniform vec4 uEsT, uEsP; varying vec3 vSwP;\n' + s.fragmentShader.replace('#include <map_fragment>', COD_ES); }
  };
  m.customProgramCacheKey = () => (es ? 'mueble-es' : 'mueble'); return m;
}

export async function buildMuebles(R, env, phone) {
  const group = new THREE.Group(), carga = new THREE.TextureLoader();
  const res = await fetch(BASE + 'muebles.bin'); if (!res.ok) throw new Error('muebles.bin ' + res.status);
  const bin = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); await MeshoptDecoder.ready;
  const nCab = new Uint32Array(bin, 0, 1)[0], J = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, nCab))), ini = 4 + nCab + (4 - nCab % 4) % 4;
  const trozo = ([o, n]) => new Uint8Array(bin, ini + o, n);

  // de qué está hecha cada pieza: las plantas crecen en su lugar en vez de caer
  const verde = new Uint8Array(J.piezas.length), listas = J.mallas.map((m) => {
    const vb = new Uint8Array(m.n * m.st); MeshoptDecoder.decodeVertexBuffer(vb, m.n, m.st, trozo(m.v));
    const ib = new Uint8Array(m.c * 4); MeshoptDecoder.decodeIndexBuffer(ib, m.c, 4, trozo(m.i));
    const q = new Uint16Array(vb.buffer), k = m.st / 2, mt = J.mats[m.m]; if (VERDE.test(mt.n) || (mt.a && !mt.luz)) for (let i = 0; i < m.n; i++) verde[q[i * k + 4]] = 1;
    return { q, k, ix: new Uint32Array(ib.buffer), vb };
  });
  const N = J.piezas.length, dat = new Float32Array(N * 8), S = new Float32Array(N);
  J.piezas.forEach((p, i) => {
    const wk = S[i] = semana(p, i, verde[i]), coche = !p[4] && p[3] === 2 && p[5] > 1.9 && p[2] + CZ > 13.8, fijo = p[3] === 9 || p[3] === 1;
    dat.set([wk, coche ? 0 : verde[i] ? -1 : fijo ? 0.18 : 0.42, verde[i] ? 0.35 : 0.14, 0, p[0], p[6], p[2], 0], i * 8);
  });
  PZ = { value: new THREE.DataTexture(dat, 2, N, THREE.RGBAFormat, THREE.FloatType) }; PZ.value.needsUpdate = true;

  // materiales: los mismos del recorrido
  const mapas = new Map(), est = new Map();
  const mapa = (d) => { const k = d.join(); if (!mapas.has(k)) { const t = carga.load(BASE + 'mapa_' + d[0] + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(d[1], d[2]); t.offset.set(d[3], d[4]); t.flipY = !!d[5]; if (d[6]) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; mapas.set(k, t); } return mapas.get(k); };
  const estampa = (f) => { if (!est.has(f)) { const t = carga.load(EST + f + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; est.set(f, t); } return est.get(f); };
  const emisores = [], mats = J.mats.map((d) => {
    const m = new THREE.MeshStandardMaterial({ color: d.c, roughness: d.r, metalness: d.k, envMap: env, envMapIntensity: (d.k > 0.5 ? 0.8 : 0.34) * d.v, side: d.l });
    if (d.t) { m.transparent = true; m.opacity = d.o; m.depthWrite = false; } if (d.a) m.alphaTest = d.a;
    if (d.n === 'oliveLeaf') m.color.set('#cfe3a6');   // la luz de la obra es más fría que la del recorrido
    if (d.mapa) { const t = mapa(d.mapa); if (d.me) m.emissiveMap = t; if (!d.me || d.a) m.map = t; }
    if (d.e !== '#000000' && d.i) { m.emissive.set(d.e); m.emissiveIntensity = 0; emisores.push([m, d.i, d.luz || 'lampara']); }
    return deMueble(m, d.es ? { uEsH: { value: estampa(d.es.h) }, uEsV: { value: estampa(d.es.v) }, uEsM: { value: d.es.m }, uEsT: { value: new THREE.Vector4(...d.es.t) }, uEsP: { value: new THREE.Vector4(...d.es.p) } } : null);
  });
  const sombra = deMueble(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })), normales = deMueble(new THREE.MeshNormalMaterial());

  // las hojas son tarjetas con dibujo: su sombra va recortada igual
  const hojas = new Map(), sombraHoja = (i) => { if (!hojas.has(i)) hojas.set(i, deMueble(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mapa(J.mats[i].mapa), alphaTest: J.mats[i].a }))); return hojas.get(i); };
  const dib = { p: [], w: [] }; let tri = 0;
  J.mallas.forEach((m, j) => {
    const { q, k, vb } = listas[j]; let { ix } = listas[j];
    if (phone) { const L = []; for (let i = 0; i < ix.length; i += 3) { const p = J.piezas[q[ix[i] * k + 4]]; if (p[5] > (p[3] === 3 ? 0.11 : 0.05)) L.push(ix[i], ix[i + 1], ix[i + 2]); } ix = new Uint32Array(L); }   // en celular, sin lo más chico
    if (!ix.length) return; tri += ix.length / 3;
    const g = new THREE.BufferGeometry(), b = new THREE.InterleavedBuffer(q, k);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('aNo', new THREE.InterleavedBufferAttribute(b, 1, 3)); g.setAttribute('aPza', new THREE.InterleavedBufferAttribute(b, 1, 4));
    if (m.st > 12) { const f = new Float32Array(vb.buffer), uv = new Float32Array(m.n * 2), s = m.st / 4; for (let i = 0; i < m.n; i++) { uv[i * 2] = f[i * s + 3]; uv[i * 2 + 1] = f[i * s + 4]; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 1500 * (m.es < 1e-4 ? 4 : 1);   // holgura para lo que viene cayendo
    let w0 = 1e9; for (let i = 0; i < m.n; i++) w0 = Math.min(w0, S[q[i * k + 4]]);
    const me = addMesh(group, g, { main: mats[m.m], paper: null, nd: null }, { shadow: !!m.s && !J.mats[m.m].t, glass: !!J.mats[m.m].t });
    me.position.set(...m.lo); me.scale.setScalar(m.es); me.updateMatrix(); me.matrixAutoUpdate = false; me.customDepthMaterial = J.mats[m.m].a && J.mats[m.m].mapa ? sombraHoja(m.m) : sombra; me.userData.showFrom = w0; me.userData.normales = normales;
    me.userData.semana = (v) => S[q[v * k + 4]];   // para ?rays
    if (J.mats[m.m].t || J.mats[m.m].a) return;
    for (let i = 0; i < ix.length; i += 3) { const id = q[ix[i] * k + 4], p = J.piezas[id]; if (p[3] === 3 || p[5] < 0.3 || verde[id]) continue; for (let h = 0; h < 3; h++) { const o = ix[i + h] * k; dib.p.push(m.lo[0] + q[o] * m.es, m.lo[1] + q[o + 1] * m.es, m.lo[2] + q[o + 2] * m.es); } dib.w.push(S[id]); }
  });
  // para la lámina 06: solo los muebles grandes, con trazo delgado
  { const g = new THREE.BufferGeometry(), w = new Float32Array(dib.w.length * 3); dib.w.forEach((a, i) => w.fill(a, i * 3, i * 3 + 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(dib.p, 3)); g.setAttribute('aWeek', new THREE.BufferAttribute(w, 1)); g.setAttribute('aOut', new THREE.BufferAttribute(new Float32Array(w.length), 1));
    addMesh(group, g, { main: null, paper: DM.paper, nd: DM.ndFurn }); }
  // espejos: aquí reflejan el cielo y no el cuarto
  J.espejos.forEach((e) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3)); g.setIndex(e.i); g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(e.p.length / 3 * 2), 2)); stamp(g, e.p[1] > 3.25 ? 33.8 : 35); addMesh(group, g, { main: R.mirror, paper: null, nd: null }, { shadow: false }); });

  group.userData.emisores = emisores; group.userData.info = { tri, dibujo: dib.w.length, mallas: J.mallas.length, piezas: N };
  // las lámparas que de veras alumbran, en plano [x, alto, y] y su fuerza: arriba mientras se amuebla la planta alta, abajo hasta la entrega
  const L = (l) => l.map(([x, h, y, k]) => ({ p: V(x - CX, h, y - CZ), k }));
  group.userData.arriba = L([[8.9, 4.7, 18.3, 1], [10, 4.7, 14.9, 1], [3.9, 4.7, 10, 0.9], [10.2, 4.7, 6.7, 0.8]]);
  group.userData.lights = L([[9.6, 2.0, 5.4, 1], [3.6, 1.9, 9.6, 1], [4.4, 1.9, 6.3, 0.9], [4.4, 4.65, 6.3, 1.1]]);
  return group;
}
