/* Horno de luz de Casa Ensenada
   ------------------------------------------------------------------------------------------------
   Toma la escena ya construida y unida de la pagina (?horno), la aplana en cartas (UV2), arma un arbol de cajas (BVH)
   y traza caminos en la GPU (WebGPU, computo). Escribe en luz/ (con tools/servidor_luz.py):

     casa.bin        cartas, UV2 por malla con su huella, cuartos y rejillas: comun a todas las horas
     <hora>.bin      mapa de luz + volumen de irradiancia + reflejos de una hora de LOOKS

   Lo guardado NO trae el sol directo (sigue en tiempo real): trae su rebote, el cielo y las lamparas con sus rebotes.

   Uso:  python tools/servidor_luz.py     y abrir  http://localhost:8766/_luz.html?horno=auto
   Opciones de la URL: horas=dorada,noche   horas=capas (estudio solar)   muestras=512   solo=stats                                                    */

const RAPIDO = new URLSearchParams(location.search);

/* ---------- ajustes ---------- */
export const AJ = {
  texel: .025, texelFuera: .06, texelMueble: .03, texelTecho: .16,
  ancho: 4096, margen: 2,
  areaMin: .045, ladoMin: .045, areaMueble: .10, ladoMueble: .09,   // que cara plana merece mapa propio; lo demas usa el volumen
  previas: +(RAPIDO.get('previas') || 512), muestras: +(RAPIDO.get('muestras') || 2048), muestrasVol: 2048, muestrasRef: 512, rebotes: 6,
  NY: 14, PASO: .2, REF: 128, REFN: 6
};

/* La luz del cielo de cada hora (W relativos a la intensidad del sol de LOOKS). cenit/horizonte: radiancia; halo: resplandor
   alrededor del sol; lamp: cuanto rinden las lamparas; blanco: cuanto se neutraliza su color (de noche menos: calida); balance: lo mismo para toda la luz del cuarto. El cielo del horneado es limpio: sin nubes no hay manchas. */
export const CIELOS = {
  manana:   { cenit: [.30, .42, .66], horiz: [.78, .84, .92], halo: [.95, .80, .58], haloN: 7, lamp: .85 },
  mediodia: { cenit: [.36, .50, .76], horiz: [.86, .92, 1.0], halo: [.9, .86, .78], haloN: 9, lamp: .82 },
  dorada:   { cenit: [.27, .36, .56], horiz: [.74, .74, .78], halo: [1.7, 1.08, .62], haloN: 5, lamp: .6 },
  noche:    { cenit: [.018, .032, .078], horiz: [.046, .066, .118], halo: [.05, .05, .06], haloN: 6, lamp: 1.5, blanco: .25, balance: .22, tinte: [1.05, .985, .87] }   // hora azul: el cielo todavía alumbra un poco los muros de afuera
};
/* Las superficies que se ven encendidas estan escritas para verse bien, no para alumbrar: esto las lleva a su flujo real
   (un spot de 7 W, una tira LED, una pantalla de lino). Se multiplica la emision medida solo dentro del horno. */
const FLUJO = { glow: 26, led: 9, edison: 14, 'K:shade': 14, 'K:shade~2': 14, 'K:globeGlow': 9, 'K:glowSoft': 5, head: 0, tail: 0, woodSoffit: 0 };
const flujo = n => FLUJO[n] ?? 1;
/* Lo que no esta en FLUJO y trae userData.emite (tabla EMITE de index.html) alumbra segun sus nits; los faros no alumbran de dia ni estacionados.
   Lo que trae userData.transmite (lino de las cortinas) deja pasar LINO de la luz y no emite nada. */
const NIT = { lampara: .005, fuego: .005, pantalla: .0028, auto: 0 }, LINO = .55;
/* la camara hace balance de blancos bajo luz calida: la luz de las lamparas llega al muro crema, no naranja */
const tibia = (e, k = .62) => { const l = lum(...e); return e.map(v => v * (1 - k) + l * k); };

/* Una foto de interiores se expone para el cuarto y se compensa la ventana. Aqui la compensacion va en la luz guardada: lo que
   esta bajo techo se guarda GANA veces mas claro que afuera, y la ventana no se quema. */
const BAL = E => E.hora.K.balance ?? BALANCE;
const GANA = 2.8, BALANCE = .34, ABIERTO = /patio|pasillo lateral|andador|balc[oó]n|jard[ií]n|exterior|azotea|asador|[aá]rea de/i;
// la cochera ya no es abierta: aquí lleva portón, siempre cerrado; solo le entra luz por el patio frontal
const abierto = q => !q.dentro || ABIERTO.test(q.n);
/* Capas del estudio solar (horas=capas): cada fuente por separado y en su proporción real, sin aclarar lo de adentro. sol/vista.js las suma
   según la fecha, la hora y si las luces están encendidas. */
let CAPA = null; const NADA = [0, 0, 0], NEGRO = { cenit: NADA, horiz: NADA, halo: NADA, haloN: 5, lamp: 0, balance: 0 };
export const CAPAS = {
  sol_cielo: { K: { ...NEGRO, cenit: [.275, .335, .43], horiz: [.41, .43, .455] }, luces: 0 },   // cielo despejado: un piso horizontal al aire libre recibe 1
  sol_luces: { K: { ...NEGRO, lamp: 1.5, blanco: .25, balance: .15, tinte: [1.05, .985, .87] }, luces: 3 }
};
const gana = q => !CAPA && !abierto(q) ? GANA : 1;

const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
const pausa = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

/* ---------- huella de una malla: su geometria local a la decima de milimetro ---------- */
export function huella(geo) {
  const a = geo.attributes.position.array, n = geo.attributes.position.count; let h = 2166136261 ^ n, k = 0;
  for (let i = 0; i < n * 3; i++) { h = Math.imul(h ^ Math.round(a[i] * 1000), 16777619); k = Math.imul(k + (h >>> 15), 2246822519) ^ h; }
  return (h >>> 0).toString(16) + (k >>> 0).toString(16) + '_' + n + '_' + (geo.index ? geo.index.count : 0);
}

/* ====================================================================== 1. la escena */
let C, T, LOG = [];
const di = (...a) => { const s = a.join(' '); LOG.push(s); console.log('[horno]', s); const e = document.getElementById('hornoLog'); if (e) { e.textContent = LOG.slice(-22).join('\n'); } };

function nombres() {
  const m = new Map(); Object.entries(C.mat).forEach(([k, v]) => m.set(v, k)); Object.entries(C.KMAT).forEach(([k, v]) => { if (!m.has(v)) m.set(v, 'K:' + k); }); return m;
}

function recolecta() {
  const { scene, up1, up2 } = C, fuera = new Set(C.fuera), mover = new Set(C.mover), nom = nombres(), mallas = [], mats = [], ix = new Map();
  up1.position.y = up2.position.y = 0; scene.updateMatrixWorld(true);
  const muebles = new Set([C.furn, C.paFurn, C.tFurn]);
  const walk = (o, mue, mov) => {
    if (fuera.has(o)) return; mue = mue || muebles.has(o); mov = mov || mover.has(o);
    const m = o.material;
    if (o.isMesh && !o.isInstancedMesh && m && m.isMeshStandardMaterial && !m.transparent && !mov) {
      if (!ix.has(m)) { ix.set(m, mats.length); mats.push({ m, n: nom.get(m) || 'libre' + mats.length }); }
      mallas.push({ o, mat: ix.get(m), mueble: mue, tri: 0, tris: (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 });
    }
    o.children.forEach(c => walk(c, mue, mov));
  };
  walk(scene, false, false);
  // las casas de junto: tapan el cielo y rebotan luz, pero no llevan cartas (no guardan luz propia). Ver horno() en entorno/barrio.js
  if (C.vecinos) { C.vecinos.updateMatrixWorld(true); const n0 = mallas.length; walk(C.vecinos, false, false); for (let i = n0; i < mallas.length; i++) mallas[i].ajena = true; }
  let n = 0; mallas.forEach(a => { a.tri = n; n += a.tris; });
  const V = new Float32Array(n * 9), M = new Uint16Array(n), v = new T.Vector3();
  mallas.forEach(a => {
    const g = a.o.geometry, p = g.attributes.position, id = g.index; let k = a.tri * 9; const c = id ? id.count : p.count;
    for (let i = 0; i < c; i++) { v.fromBufferAttribute(p, id ? id.getX(i) : i).applyMatrix4(a.o.matrixWorld); V[k++] = v.x; V[k++] = v.y; V[k++] = v.z; }
    M.fill(a.mat, a.tri, a.tri + a.tris);
  });
  return { mallas, mats, V, M, n };
}

/* color y brillo de cada material medidos de su aspecto real: se dibuja un parche con el propio sombreador y se promedia */
function mideMateriales(E) {
  const { renderer, U } = C, S = 64, rt = new T.WebGLRenderTarget(S, S, { type: T.FloatType, colorSpace: T.NoColorSpace }), px = new Float32Array(S * S * 4);
  const cam = new T.OrthographicCamera(-.75, .75, .75, -.75, .1, 10), sc = new T.Scene(), g = new T.PlaneGeometry(1.5, 1.5); { const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 1.5, u.getY(i) * 1.5); }
  const me = new T.Mesh(g); sc.add(me); me.frustumCulled = false;
  const R0 = U.uOutR.value.clone(), clip = renderer.clippingPlanes; U.uOutR.value.set(300, 300, 100); renderer.clippingPlanes = [];
  // que parte de su area mira arriba/abajo y que parte es vertical: la veta y las juntas cambian con la cara
  const hor = new Float64Array(E.mats.length), ver = new Float64Array(E.mats.length);
  for (let i = 0; i < E.n; i++) { const k = i * 9, V = E.V, ax = V[k + 3] - V[k], ay = V[k + 4] - V[k + 1], az = V[k + 5] - V[k + 2], bx = V[k + 6] - V[k], by = V[k + 7] - V[k + 1], bz = V[k + 8] - V[k + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; hor[E.M[i]] += Math.abs(ny); ver[E.M[i]] += Math.hypot(nx, nz); }
  const lee = (m, modo, vert) => {
    const b = m.onBeforeCompile, k = m.customProgramCacheKey, side = m.side, tr = m.transparent;
    m.onBeforeCompile = (sh, r) => { b.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', modo ? 'gl_FragColor = vec4(totalEmissiveRadiance, 1.0);' : 'gl_FragColor = vec4(mix(diffuseColor.rgb, diffuseColor.rgb * 0.9, metalnessFactor), 1.0);').replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '').replace('#include <fog_fragment>', ''); };
    m.customProgramCacheKey = () => (typeof k === 'function' ? k.call(m) : '') + '|mide' + modo; m.needsUpdate = true; m.side = T.DoubleSide;
    me.material = m; me.position.set(300, 0, 300);
    if (vert) { me.rotation.set(0, 0, 0); cam.position.set(300, 0, 303); cam.up.set(0, 1, 0); } else { me.rotation.set(-Math.PI / 2, 0, 0); cam.position.set(300, 3, 300); cam.up.set(0, 0, -1); }
    cam.lookAt(300, 0, 300); renderer.setRenderTarget(rt); const c0 = new T.Color(), a0 = renderer.getClearAlpha(); renderer.getClearColor(c0); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sc, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, S, S, px); renderer.setRenderTarget(null); renderer.setClearColor(c0, a0);
    m.onBeforeCompile = b; m.customProgramCacheKey = k; m.side = side; m.transparent = tr; m.needsUpdate = true;
    let r = 0, gg = 0, bb = 0, a = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > .5) { r += px[i]; gg += px[i + 1]; bb += px[i + 2]; a++; }
    return a ? [r / a, gg / a, bb / a, a / (S * S)] : [.3, .3, .3, 0];
  };
  E.mats.forEach((q, i) => {
    const t = hor[i] + ver[i] || 1, h = hor[i] / t, A = h > .05 ? lee(q.m, 0, false) : null, B = h < .95 ? lee(q.m, 0, true) : null, w = !A ? 0 : !B ? 1 : h, a = A || B, b = B || A;
    q.alb = [0, 1, 2].map(k => Math.min(.86, Math.max(.008, a[k] * w + b[k] * (1 - w)))); q.cub = q.m.alphaTest > 0 ? Math.min(1, Math.max(.15, a[3] * w + b[3] * (1 - w))) : 1;
    const e = q.m.emissive && q.m.emissiveIntensity > 0 && q.m.emissive.getHex() ? lee(q.m, 1, h < .5) : [0, 0, 0]; const em = q.m.userData.emite, f = q.m.userData.transmite ? 0 : em && !(q.n in FLUJO) ? em.nits * (NIT[em.tipo] ?? .005) / Math.max(lum(...e.slice(0, 3)), 1e-3) : flujo(q.n); if (q.m.userData.transmite) q.cub = 1 - LINO; q.emi = [e[0] * f, e[1] * f, e[2] * f];
    q.doble = q.m.side === T.DoubleSide && !(q.m.defines && 'POCHE' in q.m.defines);
    q.lampara = [C.mat.glow, C.mat.led, C.mat.edison].includes(q.m) || /^K:(shade|globeGlow|glowSoft)/.test(q.n) || (em && em.tipo === 'lampara') || false; q.fuego = !!em && em.tipo === 'fuego';
  });
  U.uOutR.value.copy(R0); renderer.clippingPlanes = clip; rt.dispose(); g.dispose();
}

/* ====================================================================== 2. arbol de cajas (SAH por cubetas) */
function arbol(E) {
  const { V, n } = E, idx = new Uint32Array(n), cx = new Float32Array(n * 3), bb = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { idx[i] = i; const k = i * 9; for (let a = 0; a < 3; a++) { const p = V[k + a], q = V[k + 3 + a], r = V[k + 6 + a], lo = Math.min(p, q, r), hi = Math.max(p, q, r); bb[i * 6 + a] = lo; bb[i * 6 + 3 + a] = hi; cx[i * 3 + a] = (lo + hi) / 2; } }
  const nod = new Float32Array(n * 16), nu = new Uint32Array(nod.buffer); let nn = 0; const B = 16;
  const caja = (s, e) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = s; i < e; i++) { const k = idx[i] * 6; for (let a = 0; a < 3; a++) { if (bb[k + a] < b[a]) b[a] = bb[k + a]; if (bb[k + 3 + a] > b[3 + a]) b[3 + a] = bb[k + 3 + a]; } } return b; };
  const area = b => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; return x < 0 ? 0 : x * y + y * z + z * x; };
  const cnt = new Uint32Array(B), bn = Array.from({ length: B }, () => new Float64Array(6)), ra = new Float64Array(B), rc = new Uint32Array(B);
  const corta = (s, e) => {
    let l0 = 1e9, l1 = 1e9, l2 = 1e9, h0 = -1e9, h1 = -1e9, h2 = -1e9;
    for (let i = s; i < e; i++) { const k = idx[i] * 3, x = cx[k], y = cx[k + 1], z = cx[k + 2]; if (x < l0) l0 = x; if (x > h0) h0 = x; if (y < l1) l1 = y; if (y > h1) h1 = y; if (z < l2) l2 = z; if (z > h2) h2 = z; }
    let mejor = 1e30, eje = -1, pos = 0; const L = [l0, l1, l2], H = [h0, h1, h2];
    for (let a = 0; a < 3; a++) {
      const ex = H[a] - L[a]; if (ex < 1e-7) continue; const f = B / ex * .99999;
      cnt.fill(0); bn.forEach(b => { b[0] = b[1] = b[2] = 1e9; b[3] = b[4] = b[5] = -1e9; });
      for (let i = s; i < e; i++) { const t = idx[i], b = (cx[t * 3 + a] - L[a]) * f | 0, q = bn[b], k = t * 6; cnt[b]++; for (let j = 0; j < 3; j++) { if (bb[k + j] < q[j]) q[j] = bb[k + j]; if (bb[k + 3 + j] > q[3 + j]) q[3 + j] = bb[k + 3 + j]; } }
      const une = (x, y) => { for (let j = 0; j < 3; j++) { if (y[j] < x[j]) x[j] = y[j]; if (y[3 + j] > x[3 + j]) x[3 + j] = y[3 + j]; } };
      const acc = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let c = 0; for (let b = B - 1; b > 0; b--) { une(acc, bn[b]); c += cnt[b]; ra[b] = area(acc); rc[b] = c; }
      const ac2 = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; c = 0; for (let b = 0; b < B - 1; b++) { une(ac2, bn[b]); c += cnt[b]; const co = area(ac2) * c + ra[b + 1] * rc[b + 1]; if (c && rc[b + 1] && co < mejor) { mejor = co; eje = a; pos = L[a] + (b + 1) / f; } }
    }
    let i = s, j = e - 1;
    if (eje >= 0) { while (i <= j) { if (cx[idx[i] * 3 + eje] < pos) i++; else { const t = idx[i]; idx[i] = idx[j]; idx[j] = t; j--; } } }
    if (eje < 0 || i === s || i === e) i = (s + e) >> 1;
    return i;
  };
  // cada nodo guarda las cajas de sus dos hijos; referencia: nodo, u hoja = 0x80000000 | inicio << 3 | cuantos
  const pila = [], raiz = nn++; pila.push([0, n, raiz]);
  while (pila.length) {
    const [s, e, me] = pila.pop(), m = corta(s, e);
    [[s, m], [m, e]].forEach(([a, b], h) => {
      const q = caja(a, b), o = me * 16 + h * 8; nod[o] = q[0]; nod[o + 1] = q[1]; nod[o + 2] = q[2]; nod[o + 4] = q[3]; nod[o + 5] = q[4]; nod[o + 6] = q[5];
      if (b - a <= 4) nu[o + 3] = (0x80000000 | a << 3 | (b - a)) >>> 0; else { const c = nn++; nu[o + 3] = c; pila.push([a, b, c]); }
    });
  }
  E.nod = nod.subarray(0, nn * 16); E.nu = nu; E.idx = idx; E.nn = nn;
  const tr = E.tr = new Float32Array(n * 12), tu = new Uint32Array(tr.buffer);
  for (let i = 0; i < n; i++) { const k = idx[i] * 9, o = i * 12; for (let a = 0; a < 3; a++) { tr[o + a] = V[k + a]; tr[o + 4 + a] = V[k + 3 + a] - V[k + a]; tr[o + 8 + a] = V[k + 6 + a] - V[k + a]; } tu[o + 3] = E.M[idx[i]]; tu[o + 7] = idx[i]; }
}
// el mismo rayo en JS, para las pocas preguntas que se hacen antes de encender la GPU: devuelve [distancia, triangulo, cara de frente]
function rayo(E, ox, oy, oz, dx, dy, dz, tm = 1e9) {
  const N = E.nod, U = E.nu, R = E.tr, st = rayo.st || (rayo.st = new Uint32Array(96)); let sp = 0, best = tm, bi = -1, fr = false; st[sp++] = 0; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
  while (sp) {
    const q = st[--sp];
    if (q & 0x80000000) { const s = (q & 0x7fffffff) >>> 3, c = q & 7; for (let i = s; i < s + c; i++) {
      const o = i * 12, e1x = R[o + 4], e1y = R[o + 5], e1z = R[o + 6], e2x = R[o + 8], e2y = R[o + 9], e2z = R[o + 10], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
      const f = 1 / det, tx = ox - R[o], ty = oy - R[o + 1], tz = oz - R[o + 2], u = (tx * px + ty * py + tz * pz) * f; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * f; if (t > 1e-5 && t < best) { best = t; bi = i; fr = det > 0; } } continue; }
    for (let h = 0; h < 2; h++) { const o = q * 16 + h * 8, a = (N[o] - ox) * ix, b = (N[o + 4] - ox) * ix, c = (N[o + 1] - oy) * iy, d = (N[o + 5] - oy) * iy, e = (N[o + 2] - oz) * iz, g = (N[o + 6] - oz) * iz;
      const t0 = Math.max(Math.min(a, b), Math.min(c, d), Math.min(e, g), 0), t1 = Math.min(Math.max(a, b), Math.max(c, d), Math.max(e, g), best); if (t0 <= t1) st[sp++] = U[o + 3]; }
  }
  return [best, bi, fr];
}
const DIRS = (() => { const a = [], n = 24; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), f = i * 2.39996323; a.push([r * Math.cos(f) + 1e-6, y + 1e-6, r * Math.sin(f) + 1e-6]); } return a; })();

/* ====================================================================== 3. cuartos: un volumen y un reflejo por rectangulo de zona */
function cuartos(E) {
  const { ZONES, CX, CZ } = C, L = [];
  ZONES.forEach((z, zi) => z.rects.forEach(r => {
    const y0 = z.y0 || 0, y1 = r[4] === undefined ? y0 + 3.05 : r[4] < 0 ? y0 + 3.21 : r[4];
    const q = { z: zi, n: z.name.split(' · ')[0], a: [r[0] - CX, y0, r[1] - CZ], b: [r[2] - CX, y1, r[3] - CZ] };
    if (/^cochera/i.test(z.name)) q.b[2] = Math.min(q.b[2], 19.76 - CZ);   // termina en la cara de adentro del portón: la de la calle lee la luz de afuera
    let up = 0, t = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = q.a[0] + (i + .5) / 6 * (q.b[0] - q.a[0]), zz = q.a[2] + (j + .5) / 6 * (q.b[2] - q.a[2]); t++; const h = rayo(E, x, y0 + 1.9, zz, 1e-5, 1, 1e-5, 9); if (h[1] >= 0) up++; }
    q.dentro = up / t > .7;
    L.push(q);
  }));
  // rincones techados que ninguna zona cubre (un paso, el grueso de un muro corrido): se parten en rectangulos y son cuartos tambien
  const G = .1, nx = Math.ceil(12.8 / G), nz = Math.ceil(20.2 / G);
  for (const y0 of [0, 3.25, 6.5]) { const libre = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) * G - .1 - CX, z = (j + .5) * G - .1 - CZ, y = y0 + 1.35; if (L.some(q => x > q.a[0] && x < q.b[0] && z > q.a[2] && z < q.b[2] && y > q.a[1] && y < q.b[1])) continue;
      const u = rayo(E, x, y, z, 1e-5, 1, 1e-5, 4.6); if (u[1] < 0 || !u[2]) continue; let h = 0, m = 0; for (let k = 0; k < 8; k++) { const a = k * .785 + .1, r = rayo(E, x, y, z, Math.cos(a), 1e-5, Math.sin(a), 9); if (r[1] >= 0) { if (r[2]) h++; else m++; } } if (h > 4 && m < 2) libre[j * nx + i] = 1; }
    for (let v = 0; v < 24; v++) { let mj = 0, me = null; const al = new Int32Array(nx); for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) al[i] = libre[j * nx + i] ? al[i] + 1 : 0; for (let i = 0; i < nx; i++) { let m = al[i]; for (let k = i; k >= 0 && m; k--) { m = Math.min(m, al[k]); const ar = m * (i - k + 1); if (ar > mj && m >= 4 && i - k + 1 >= 4) { mj = ar; me = [k, j - m + 1, i + 1, j + 1]; } } } }
      if (!me || mj * G * G < .3) break; for (let j = me[1]; j < me[3]; j++) libre.fill(0, j * nx + me[0], j * nx + me[2]); L.push({ z: -1, n: 'paso', a: [me[0] * G - .1 - CX, y0, me[1] * G - .1 - CZ], b: [me[2] * G - .1 - CX, y0 + 3.05, me[3] * G - .1 - CZ], dentro: true }); } }
  if (L.length > 126) throw Error('demasiados cuartos: ' + L.length);
  // el aire de afuera: una sola rejilla gruesa que envuelve la casa
  L.push({ z: -1, n: 'exterior', a: [-3.2 - CX, 0, -3.2 - CZ], b: [15.7 - CX, 11.2, 23.7 - CZ], dentro: false, ext: true });
  L.forEach(q => { const p = q.ext ? .6 : AJ.PASO; q.nx = Math.max(2, Math.ceil((q.b[0] - q.a[0]) / p) + (q.ext ? 0 : 2)); q.nz = Math.max(2, Math.ceil((q.b[2] - q.a[2]) / p) + (q.ext ? 0 : 2)); });
  // la rejilla sale una celda por lado: donde no hay muro, dos cuartos vecinos leen los mismos puntos y no hay costura
  L.forEach(q => { const m = .11, sx = q.b[0] - q.a[0], sz = q.b[2] - q.a[2]; if (q.ext) { q.px = q.a[0]; q.pz = q.a[2]; q.dx = sx / (q.nx - 1); q.dz = sz / (q.nz - 1); q.py = .15; q.dy = (q.b[1] - .15) / (AJ.NY - 1); return; }
    const ix = q.nx - 2, iz = q.nz - 2; q.dx = (sx - 2 * m) / (ix - 1 || 1); q.dz = (sz - 2 * m) / (iz - 1 || 1); q.px = q.a[0] + m - q.dx; q.pz = q.a[2] + m - q.dz; q.py = q.a[1] + .06; q.dy = (q.b[1] - q.a[1] - .14) / (AJ.NY - 1); });
  // empaque 2D de las rejillas (todas con NY capas)
  const W = 128; let x = 0, y = 0, h = 0; [...L].sort((p, q) => q.nz - p.nz).forEach(q => { if (x + q.nx > W) { x = 0; y += h; h = 0; } q.ox = x; q.oz = y; x += q.nx; h = Math.max(h, q.nz); });
  E.volW = W; E.volH = y + h; E.cuartos = L;
  plano(E); di('  cuartos sin zona:', L.filter(q => q.n === 'paso').map(q => q.a.concat(q.b).map((v, i) => (v + [C.CX, 0, C.CZ][i % 3]).toFixed(1)).join(' ')).join(' | '));
  // donde se para la esfera que ve el cuarto: al centro, a 1.5 m, lejos de todo
  L.forEach(q => { let bd = -1; const c = [(q.a[0] + q.b[0]) / 2, 0, (q.a[2] + q.b[2]) / 2]; if (q.ext) { q.ojo = [6.2 - CX, 10.4, 10 - CZ]; return; }
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const hy of [1.5, 1.8, 1.25]) { const X = c[0] + i / 8 * (q.b[0] - q.a[0]), Z = c[2] + j / 8 * (q.b[2] - q.a[2]), Y = q.a[1] + hy; let mn = 9, bf = 0; for (const d of DIRS) { const r = rayo(E, X, Y, Z, ...d, 9); if (r[1] >= 0) { mn = Math.min(mn, r[0]); if (!r[2] && !E.mats[E.M[E.idx[r[1]]]].doble) bf++; } }
      const s = bf > 2 ? -.5 : Math.min(mn, 1) - .06 * Math.hypot(i, j); if (s > bd) { bd = s; q.ojo = [X, Y, Z]; } } });
}
const cuartoEn = (E, x, y, z) => { const n = y < 3.12 ? 0 : y < 6.37 ? 1 : 2, i = Math.floor((x + C.CX - PL.x) / PL.c), j = Math.floor((z + C.CZ - PL.z) / PL.c), ext = E.cuartos[E.cuartos.length - 1]; if (i < 0 || j < 0 || i >= PL.nx || j >= PL.nz) return ext; const q = E.cuartos[E.plano[(n * PL.nz + j) * PL.nx + i] % 128]; return y > q.b[1] + .1 ? ext : q; };
const ganaEn = (E, x, y, z) => gana(cuartoEn(E, x, y, z));
/* plano de cuartos a 5 cm: en que cuarto esta cada punto y, cerca de un paso sin muro, cual es el vecino y cuanto pesa: los
   reflejos pasan de un cuarto al otro sin linea. valor = cuarto + vecino * 128 + peso * 16384 */
const PL = { x: -.45, z: -.45, c: .05, nx: 268, nz: 420, y: [1.4, 4.2, 7] };
function plano(E) {
  const Q = E.cuartos, ext = Q.length - 1, o = E.plano = new Float32Array(PL.nx * PL.nz * 3), en = (x, y, z) => { for (let c = 0; c < ext; c++) { const q = Q[c]; if (x >= q.a[0] && x <= q.b[0] && z >= q.a[2] && z <= q.b[2] && y >= q.a[1] && y <= q.b[1]) return c; } return ext; }, D = .55;
  // un montante o un pliegue de cortina no cierra el paso: si a los dos lados se pasa, la columna de en medio tambien (si no, salian franjas verticales en el muro)
  const ray = (x, y, z, dx, dz, l) => rayo(E, x, y, z, dx + 1e-6, 1e-6, dz + 1e-6, l)[1] < 0, pasa = (x, y, z, dx, dz, l) => ray(x, y, z, dx, dz, l) || [.05, .1, .15].some(s => ray(x + dz * s, y, z + dx * s, dx, dz, l) && ray(x - dz * s, y, z - dx * s, dx, dz, l));
  for (let n = 0; n < 3; n++) for (let j = 0; j < PL.nz; j++) for (let i = 0; i < PL.nx; i++) { const x = PL.x + (i + .5) * PL.c - C.CX, z = PL.z + (j + .5) * PL.c - C.CZ, y = PL.y[n]; let c = en(x, y, z);
    if (c === ext) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = en(x + dx * .2, y, z + dz * .2); if (k !== ext && Q[k].dentro && rayo(E, x, y, z, dx + 1e-6, 1e-6, dz + 1e-6, .2)[1] < 0) { c = k; break; } }   // el canto de un cuarto que su rectangulo no alcanza
    let v = c, w = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let d = .05; d < D; d += .05) { const k = en(x + dx * d, y, z + dz * d); if (k === c) continue; const t = .5 * (1 - (d - .025) / D); if (t > w && pasa(x, Q[c].a[1] + .35, z, dx, dz, d + .12)) { w = t; v = k; } break; }
    o[(n * PL.nz + j) * PL.nx + i] = c + v * 128 + Math.round(w * 255) * 16384; }
}
const dentroDe = (E, x, y, z) => cuartoEn(E, x, y, z).dentro;

/* ====================================================================== 4. cartas: caras planas con su lugar en el atlas */
function cartas(E) {
  const { V } = E, L = [];
  E.mallas.forEach((a, mi) => {
    const mat = E.mats[a.mat]; if (a.ajena || mat.doble || mat.cub < 1) return;
    const g = new Map();
    for (let i = a.tri; i < a.tri + a.tris; i++) {
      const k = i * 9, ax = V[k + 3] - V[k], ay = V[k + 4] - V[k + 1], az = V[k + 5] - V[k + 2], bx = V[k + 6] - V[k], by = V[k + 7] - V[k + 1], bz = V[k + 8] - V[k + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz); if (l < 2e-6) continue; nx /= l; ny /= l; nz /= l;
      const d = nx * V[k] + ny * V[k + 1] + nz * V[k + 2], key = Math.round(nx * 300 + .13) + ',' + Math.round(ny * 300 + .13) + ',' + Math.round(nz * 300 + .13) + ',' + Math.round(d * 700 + .137);
      let q = g.get(key); if (!q) g.set(key, q = { n: [nx, ny, nz], d, t: [], ar: 0 }); q.t.push(i); q.ar += l / 2;
    }
    const aMin = a.mueble ? AJ.areaMueble : AJ.areaMin, lMin = a.mueble ? AJ.ladoMueble : AJ.ladoMin;
    g.forEach(q => {
      if (q.ar < aMin) return;
      // ejes de la carta: muros con la vertical hacia arriba; horizontales, a lo largo de su canto mas largo
      let U, W; const n = q.n;
      if (Math.abs(n[1]) < .9) { const l = Math.hypot(n[0], n[2]); U = [n[2] / l, 0, -n[0] / l]; W = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]]; }
      else { let bl = 0; U = [1, 0, 0]; for (const i of q.t) for (let e = 0; e < 3; e++) { const p = i * 9 + e * 3, r = i * 9 + (e + 1) % 3 * 3, x = V[r] - V[p], z = V[r + 2] - V[p + 2], l = Math.hypot(x, z); if (l > bl + 1e-4) { bl = l; U = [x / l, 0, z / l]; } } W = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]]; }
      const uv = q.t.map(i => { const r = [0, 0, 0, 0, 0, 0]; for (let e = 0; e < 3; e++) { const p = i * 9 + e * 3; r[e * 2] = V[p] * U[0] + V[p + 1] * U[1] + V[p + 2] * U[2]; r[e * 2 + 1] = V[p] * W[0] + V[p + 1] * W[1] + V[p + 2] * W[2]; } return r; });
      const bx = uv.map(r => [Math.min(r[0], r[2], r[4]), Math.min(r[1], r[3], r[5]), Math.max(r[0], r[2], r[4]), Math.max(r[1], r[3], r[5])]);
      // se juntan los triangulos que se tocan; barrido por u
      const pa = q.t.map((_, i) => i), f = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }, or = pa.slice().sort((i, j) => bx[i][0] - bx[j][0]); let act = [];
      for (const i of or) { const b = bx[i]; act = act.filter(j => bx[j][2] >= b[0] - .002); for (const j of act) if (bx[j][1] <= b[3] + .002 && bx[j][3] >= b[1] - .002) pa[f(i)] = f(j); act.push(i); }
      const gr = new Map(); q.t.forEach((t, i) => { const r = f(i); let c = gr.get(r); if (!c) gr.set(r, c = { m: mi, n, U, W, d: 0, t: [], uv: [], ar: 0, u0: 1e9, v0: 1e9, u1: -1e9, v1: -1e9, mueble: a.mueble });
        c.t.push(t); c.uv.push(uv[i]); const b = bx[i], w = uv[i]; c.u0 = Math.min(c.u0, b[0]); c.v0 = Math.min(c.v0, b[1]); c.u1 = Math.max(c.u1, b[2]); c.v1 = Math.max(c.v1, b[3]); c.ar += Math.abs((w[2] - w[0]) * (w[5] - w[1]) - (w[4] - w[0]) * (w[3] - w[1])) / 2; });
      gr.forEach(c => { if (c.ar < aMin || Math.min(c.u1 - c.u0, c.v1 - c.v0) < lMin || c.u1 - c.u0 > 60 || c.v1 - c.v0 > 60) return; const p = c.t[0] * 9; c.d = n[0] * V[p] + n[1] * V[p + 1] + n[2] * V[p + 2]; L.push(c); });
    });
  });
  // fuera lo que nadie puede ver (losa contra piso, muro contra muro) y su densidad segun este adentro o afuera
  let tapadas = 0;
  E.cartas = L.filter(c => {
    let abierto = 0, din = 0, N = 0; const paso = Math.max(1, c.t.length / 40);
    for (let s = 0; s < 40; s++) { const w = c.uv[Math.min(c.t.length - 1, s * paso % c.t.length | 0)]; let a = (s * .7548 + .11) % 1, b = (s * .5698 + .37) % 1; if (a + b > 1) { a = 1 - a; b = 1 - b; } const u = w[0] + (w[2] - w[0]) * a + (w[4] - w[0]) * b, v = w[1] + (w[3] - w[1]) * a + (w[5] - w[1]) * b;
      const p = [0, 1, 2].map(k => c.U[k] * u + c.W[k] * v + c.n[k] * (c.d + .0015)); N++; if (dentroDe(E, p[0] + c.n[0] * .06, p[1] + c.n[1] * .06, p[2] + c.n[2] * .06)) din++;
      let ok = 0, bf = 0; for (let j = 0; j < 6; j++) { let d = DIRS[(s * 7 + j * 5) % 24]; if (d[0] * c.n[0] + d[1] * c.n[1] + d[2] * c.n[2] < 0) d = d.map(k => -k); const r = rayo(E, ...p, ...d, 1); if (r[1] >= 0 && !r[2] && !E.mats[E.M[E.idx[r[1]]]].doble) bf++; else if (r[0] > .12) ok++; }
      if (bf < 3 && ok > 1) abierto++; }
    if (!abierto || abierto * c.ar / N < .02) { tapadas++; return false; }
    c.dentro = din / N > .25; const techo = c.n[1] > .5 && Math.max(...[0, 5].map(k => c.d)) > 8; c.tx = techo && !c.mueble ? AJ.texelTecho : c.mueble ? (c.dentro ? AJ.texelMueble : AJ.texelFuera) : c.dentro ? AJ.texel : AJ.texelFuera;
    if (c.t.length > 0 && c.ar < .35) c.tx = Math.max(c.tx, .03);
    c.w = Math.ceil((c.u1 - c.u0) / c.tx) + 2 * AJ.margen; c.h = Math.ceil((c.v1 - c.v0) / c.tx) + 2 * AJ.margen; return true;
  });
  // empaque por repisas; la carta alta y angosta se acuesta
  E.cartas.forEach(c => { if (c.h > c.w) { const U = c.U; c.U = c.W; c.W = U.map(k => -k); const [u0, u1, v0, v1] = [c.u0, c.u1, c.v0, c.v1]; c.u0 = v0; c.u1 = v1; c.v0 = -u1; c.v1 = -u0; c.uv = c.uv.map(w => [w[1], -w[0], w[3], -w[2], w[5], -w[4]]); [c.w, c.h] = [c.h, c.w]; } });
  const W = AJ.ancho, or = E.cartas.slice().sort((a, b) => b.h - a.h || b.w - a.w), sky = new Int32Array(W); let H = 0;
  for (const c of or) {   // linea de cielo: el lugar mas bajo donde quepa
    let by = 1e9, bx = 0; for (let x = 0; x + c.w <= W; x += 1) { let m = 0; for (let i = x; i < x + c.w; i++) if (sky[i] > m) { m = sky[i]; if (m >= by) break; } if (m < by) { by = m; bx = x; if (!m) break; } else { while (x + 1 + c.w <= W && sky[x] >= by) x++; } }
    c.x = bx; c.y = by; for (let i = bx; i < bx + c.w; i++) sky[i] = by + c.h; H = Math.max(H, by + c.h);
  }
  E.W = W; E.H = Math.ceil(H / 16) * 16;
  // que texeles tocan triangulo (con margen)
  const id = E.id = new Uint32Array(E.W * E.H).fill(0xffffffff); let nt = 0; E.cartas.forEach((c, ci) => {
    const m = AJ.margen, tx = c.tx, q = 1.6;
    for (const w of c.uv) {
      const p = []; for (let e = 0; e < 3; e++) p.push((w[e * 2] - c.u0) / tx + m - .5, (w[e * 2 + 1] - c.v0) / tx + m - .5);
      const s = Math.sign((p[2] - p[0]) * (p[5] - p[1]) - (p[4] - p[0]) * (p[3] - p[1])) || 1, ed = [0, 1, 2].map(e => { const a = e * 2, b = (e + 1) % 3 * 2, x = p[b] - p[a], y = p[b + 1] - p[a + 1], l = Math.hypot(x, y) || 1; return [-y / l * s, x / l * s, p[a], p[a + 1]]; });
      const x0 = Math.max(0, Math.floor(Math.min(p[0], p[2], p[4]) - q)), x1 = Math.min(c.w - 1, Math.ceil(Math.max(p[0], p[2], p[4]) + q)), y0 = Math.max(0, Math.floor(Math.min(p[1], p[3], p[5]) - q)), y1 = Math.min(c.h - 1, Math.ceil(Math.max(p[1], p[3], p[5]) + q));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let ok = true; for (const e of ed) if ((x - e[2]) * e[0] + (y - e[3]) * e[1] < -q) { ok = false; break; } if (ok) { const k = (c.y + y) * E.W + c.x + x; if (id[k] === 0xffffffff) { id[k] = ci; nt++; } } }
    }
  });
  E.nt = nt; E.tapadas = tapadas;
}

/* UV2 por vertice. Un vertice que comparten una carta y otra cosa se duplica (la pagina repite los mismos duplicados) */
function uv2(E) {
  const { V } = E, por = E.mallas.map(() => []); E.cartas.forEach((c, i) => por[c.m].push(i));
  E.uv2 = [];
  E.mallas.forEach((a, mi) => {
    if (!por[mi].length) return;
    const g = a.o.geometry, nv = g.attributes.position.count, id = g.index.array, du = new Int32Array(a.tris).fill(-1), tuv = new Map();
    por[mi].forEach(ci => { const c = E.cartas[ci]; c.t.forEach((t, j) => { du[t - a.tri] = ci; tuv.set(t - a.tri, c.uv[j]); }); });
    const dueno = new Int32Array(nv).fill(-9), uv = new Map(), dup = [], cam = []; const copia = new Map();
    for (let t = 0; t < a.tris; t++) if (du[t] < 0) for (let e = 0; e < 3; e++) dueno[id[t * 3 + e]] = -1;
    for (let t = 0; t < a.tris; t++) { const ci = du[t]; if (ci < 0) continue; const c = E.cartas[ci], w = tuv.get(t);
      for (let e = 0; e < 3; e++) { let v = id[t * 3 + e]; if (dueno[v] === -9) dueno[v] = ci; else if (dueno[v] !== ci) { const k = v * 65536 + ci; let n = copia.get(k); if (n === undefined) { n = nv + dup.length; dup.push(v); copia.set(k, n); } cam.push(t * 3 + e, n); v = n; }
        if (!uv.has(v)) uv.set(v, [Math.round(((w[e * 2] - c.u0) / c.tx + AJ.margen + c.x) / E.W * 65535), Math.round(((w[e * 2 + 1] - c.v0) / c.tx + AJ.margen + c.y) / E.H * 65535)]); } }
    const vs = [...uv.keys()].sort((x, y) => x - y), I = new Uint32Array(vs.length), Q = new Uint16Array(vs.length * 2); vs.forEach((v, i) => { I[i] = i ? v - vs[i - 1] : v; const q = uv.get(v); Q[i * 2] = q[0]; Q[i * 2 + 1] = q[1]; });
    E.uv2.push({ h: huella(g), I, Q, dup: new Uint32Array(dup), cam: new Uint32Array(cam) });
  });
}

/* ====================================================================== 5. el trazador (WGSL) */
const WGSL = /* wgsl */`
struct Par { n: u32, base: u32, s0: u32, ns: u32,  modo: u32, nluz: u32, reb: u32, x: u32,  nR: u32, nC: u32, oR: u32, oL: u32,  oT: u32, y0: u32, y1: u32, y2: u32,
  sol: vec4f, solc: vec4f, cen: vec4f, hor: vec4f, halo: vec4f };
@group(0) @binding(0) var<uniform> P: Par;
@group(0) @binding(1) var<storage, read> nodos: array<vec4f>;
@group(0) @binding(2) var<storage, read> tris: array<vec4f>;
@group(0) @binding(3) var<storage, read> mats: array<vec4f>;
@group(0) @binding(4) var<storage, read> luces: array<vec4f>;
@group(0) @binding(5) var<storage, read> puntos: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> acum: array<vec4f>;
@group(0) @binding(7) var<storage, read> tuv: array<vec4u>;      // lugar en el mapa de cada triangulo (x = 0xffffffff: no tiene)
@group(0) @binding(8) var<storage, read> previo: array<vec4f>;   // mapa de la primera pasada: de ahi se leen los rebotes siguientes
const PI = 3.14159265;
var<private> rs: u32;
fn pcg() -> u32 { let s = rs; rs = s * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn rnd() -> f32 { return f32(pcg() >> 8u) / 16777216.0; }
fn hash(a: u32) -> u32 { var x = a; x = (x ^ (x >> 16u)) * 0x7feb352du; x = (x ^ (x >> 15u)) * 0x846ca68bu; return x ^ (x >> 16u); }
struct Hit { t: f32, i: u32, u: f32, v: f32, fr: bool };
var<private> st: array<u32, 48>;
fn traza(ro: vec3f, rd0: vec3f, tm: f32, cualquiera: bool) -> Hit {
  var h: Hit; h.t = tm; h.i = 0xffffffffu;
  let rd = select(rd0, vec3f(1e-9), abs(rd0) < vec3f(1e-9)); let inv = 1.0 / rd; var sp = 0; var q = 0u;
  loop {
    if ((q & 0x80000000u) != 0u) {
      let s = (q & 0x7fffffffu) >> 3u; let c = q & 7u;
      for (var i = s; i < s + c; i++) {
        let a = tris[i * 3u]; let e1 = tris[i * 3u + 1u].xyz; let e2 = tris[i * 3u + 2u].xyz;
        let p = cross(rd, e2); let det = dot(e1, p); if (abs(det) < 1e-12) { continue; }
        let f = 1.0 / det; let tv = ro - a.xyz; let u = dot(tv, p) * f; if (u < 0.0 || u > 1.0) { continue; }
        let qv = cross(tv, e1); let v = dot(rd, qv) * f; if (v < 0.0 || u + v > 1.0) { continue; }
        let t = dot(e2, qv) * f; if (t <= 1e-5 || t >= h.t) { continue; }
        let cub = mats[bitcast<u32>(a.w) * 2u + 1u].w; if (cub < 1.0 && rnd() > cub) { continue; }
        h.t = t; h.i = i; h.u = u; h.v = v; h.fr = det > 0.0; if (cualquiera) { return h; }
      }
    } else {
      let k = q * 4u; let a0 = nodos[k]; let a1 = nodos[k + 1u]; let b0 = nodos[k + 2u]; let b1 = nodos[k + 3u];
      let x0 = (a0.xyz - ro) * inv; let x1 = (a1.xyz - ro) * inv; let mn = min(x0, x1); let mx = max(x0, x1);
      let ta = max(max(mn.x, mn.y), max(mn.z, 0.0)); let tb = min(min(mx.x, mx.y), min(mx.z, h.t));
      let y0 = (b0.xyz - ro) * inv; let y1 = (b1.xyz - ro) * inv; let nn = min(y0, y1); let nx = max(y0, y1);
      let tc = max(max(nn.x, nn.y), max(nn.z, 0.0)); let td = min(min(nx.x, nx.y), min(nx.z, h.t));
      let ha = ta <= tb; let hb = tc <= td; let ra = bitcast<u32>(a0.w); let rb = bitcast<u32>(b0.w);
      if (ha && hb) { if (ta < tc) { st[sp] = rb; q = ra; } else { st[sp] = ra; q = rb; } sp++; continue; }
      if (ha) { q = ra; continue; } if (hb) { q = rb; continue; }
    }
    if (sp == 0) { break; } sp--; q = st[sp];
  }
  return h;
}
fn libre(ro: vec3f, rd: vec3f, tm: f32) -> bool { return traza(ro, rd, tm, true).i == 0xffffffffu; }
fn base(n: vec3f) -> mat3x3f { let s = select(-1.0, 1.0, n.z >= 0.0); let a = -1.0 / (s + n.z); let b = n.x * n.y * a; return mat3x3f(vec3f(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3f(b, s + n.y * n.y * a, -n.y), n); }
fn coseno(n: vec3f, a: f32, b: f32) -> vec3f { let r = sqrt(a); let f = 2.0 * PI * b; return normalize(base(n) * vec3f(r * cos(f), r * sin(f), sqrt(max(0.0, 1.0 - a)))); }
fn cielo(d: vec3f) -> vec3f {
  let y = max(d.y, 0.0); var c = mix(P.hor.rgb, P.cen.rgb, pow(y, 0.5)); let k = max(dot(d, P.sol.xyz), 0.0);
  c += P.halo.rgb * (pow(k, P.halo.w) * 0.35 + pow(k, P.halo.w * 8.0) * 0.9); return c * smoothstep(-0.08, 0.02, d.y);
}
fn sol(p: vec3f, n: vec3f) -> vec3f {
  if (P.solc.w <= 0.0) { return vec3f(0.0); }
  let d = normalize(P.sol.xyz + (vec3f(rnd(), rnd(), rnd()) - 0.5) * 0.018); let c = dot(n, d); if (c <= 0.0) { return vec3f(0.0); }
  if (libre(p, d, 1e6)) { return P.solc.rgb * c; } return vec3f(0.0);
}
// una lampara elegida entre M candidatas segun lo que alumbraria aqui (remuestreo), y un rayo de sombra
struct Lz { e: vec3f, d: vec3f };
fn cuarto(p: vec3f) -> u32 { for (var r = 0u; r + 1u < P.nR; r++) { if (all(p >= luces[r * 2u].xyz - vec3f(0.0, 0.1, 0.0)) && all(p <= luces[r * 2u + 1u].xyz)) { return r; } } return P.nR - 1u; }
fn lamparas(p: vec3f, n: vec3f, M: u32, esfera: bool) -> Lz {
  var o: Lz; o.e = vec3f(0.0); if (P.nluz == 0u) { return o; }
  var ws = 0.0; var bp = vec3f(0.0); var be = vec3f(0.0); var bh = 0.0; let R = P.oR + cuarto(p + n * 0.05) * P.nC;
  for (var m = 0u; m < M; m++) {
    var c = min(u32(rnd() * f32(P.nC)), P.nC - 1u); let ca = luces[R + c]; if (rnd() > ca.x) { c = bitcast<u32>(ca.y); } let pc = luces[R + c].z;
    let lc = luces[P.oL + c]; let i0 = bitcast<u32>(lc.x); let nn = bitcast<u32>(lc.y); var i = min(u32(rnd() * f32(nn)), nn - 1u); let al = luces[P.oT + (i0 + i) * 5u]; if (rnd() > al.x) { i = bitcast<u32>(al.y); } let o5 = P.oT + (i0 + i) * 5u;
    let a = luces[o5 + 1u]; let e1 = luces[o5 + 2u]; let e2 = luces[o5 + 3u]; let L = luces[o5 + 4u];
    var u = rnd(); var v = rnd(); if (u + v > 1.0) { u = 1.0 - u; v = 1.0 - v; }
    let q = a.xyz + e1.xyz * u + e2.xyz * v; let w = q - p; let d2 = max(dot(w, w), 1e-4); let d = w / sqrt(d2);
    let ln = vec3f(e1.w, e2.w, a.w); var cl = -dot(d, ln); if (L.w > 0.5) { cl = abs(cl); }
    var cs = dot(n, d); if (esfera) { cs = 1.0; } if (cl <= 0.0 || cs <= 0.0) { continue; }
    let g = cs * cl / d2; let lu = dot(L.rgb, vec3f(0.2126, 0.7152, 0.0722)); let pw = g * pc; ws += pw;
    if (rnd() * ws < pw) { bp = q; be = L.rgb * g; bh = lu * g; }
  }
  if (bh <= 0.0) { return o; }
  let w = bp - p; let D = length(w); o.d = w / D; if (!libre(p, o.d, D - 0.004)) { return o; }
  o.e = be * (ws / f32(M)) / bh; return o;
}
struct Cam { L: vec3f, d0: f32, dorso: bool };
fn camino(ro0: vec3f, rd0: vec3f, ve: bool) -> Cam {
  var r: Cam; r.L = vec3f(0.0); r.d0 = 1e6; r.dorso = false; var ro = ro0; var rd = rd0; var th = vec3f(1.0);
  for (var b = 0u; b < P.reb; b++) {
    let h = traza(ro, rd, 1e6, false);
    if (h.i == 0xffffffffu) { r.L += th * cielo(rd); break; }
    if (b == 0u) { r.d0 = h.t; }
    let a = tris[h.i * 3u]; let mi = bitcast<u32>(a.w); let m0 = mats[mi * 2u]; let m1 = mats[mi * 2u + 1u];
    var n = normalize(cross(tris[h.i * 3u + 1u].xyz, tris[h.i * 3u + 2u].xyz)); let fl = bitcast<u32>(m0.w);
    if (!h.fr) { if ((fl & 1u) == 0u) { if (b == 0u) { r.dorso = true; } break; } n = -n; }
    if (((fl & 2u) == 0u) || (ve && b == 0u)) { r.L += th * m1.rgb * select(1.0, 0.0, (fl & 2u) != 0u && !h.fr && (fl & 1u) == 0u); }   // las que no estan en la lista de lamparas brillan al encontrarlas
    let p = ro + rd * h.t + n * 0.0012; th *= m0.rgb;
    if (P.modo == 1u && h.fr) { let q = tuv[h.i]; if (q.x != 0xffffffffu) {
      let a0 = vec2f(f32(q.x & 0xffffu), f32(q.x >> 16u)); let b0 = vec2f(f32(q.y & 0xffffu), f32(q.y >> 16u)); let c0 = vec2f(f32(q.z & 0xffffu), f32(q.z >> 16u)); let t = (a0 + (b0 - a0) * h.u + (c0 - a0) * h.v) / 8.0;
      let e = previo[u32(t.y) * P.y0 + u32(t.x)]; if (e.w >= 0.0) { r.L += th * (e.rgb + sol(p, n)) / PI; break; } } }
    var E = sol(p, n); let lz = lamparas(p, n, select(3u, 6u, b == 0u), false); E += lz.e; var c = th * E / PI; let cm = max(c.r, max(c.g, c.b)); if (cm > 12.0) { c *= 12.0 / cm; } r.L += c;
    if (b > 1u) { let q = clamp(max(th.r, max(th.g, th.b)) * 1.15, 0.05, 1.0); if (rnd() > q) { break; } th /= q; }
    ro = p; rd = coseno(n, rnd(), rnd());
  }
  return r;
}
fn lu(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }
@compute @workgroup_size(64) fn mapa(@builtin(global_invocation_id) g: vec3u) {
  let k = P.base + g.x; if (g.x >= P.n) { return; }
  let a = puntos[k * 2u]; let b = puntos[k * 2u + 1u]; let ix = bitcast<u32>(a.w); let sem = hash(ix * 2u + 1u); let r0 = f32(sem & 0xffffu) / 65536.0; let r1 = f32(sem >> 16u) / 65536.0;
  var E = vec3f(0.0); var l2 = 0.0; var dor = 0.0; let p = a.xyz + b.xyz * 0.0012;
  for (var s = P.s0; s < P.s0 + P.ns; s++) {
    rs = hash(ix ^ hash(s * 7919u + 13u)); let c = camino(p, coseno(b.xyz, fract(r0 + f32(s) * 0.7548776662), fract(r1 + f32(s) * 0.5698402910)), false);
    var e = c.L * PI; let q = lu(e); if (q > 60.0) { e *= 60.0 / q; } e += lamparas(p, b.xyz, 10u, false).e; let l = lu(e); E += e; l2 += l * l; if (c.dorso) { dor += 1.0; }
  }
  acum[k * 2u] += vec4f(E, l2); acum[k * 2u + 1u] += vec4f(dor, f32(P.ns), 0.0, 0.0);
}
fn esf(a: f32, b: f32) -> vec3f { let z = 1.0 - 2.0 * a; let r = sqrt(max(0.0, 1.0 - z * z)); let f = 2.0 * PI * b; return vec3f(r * cos(f), z, r * sin(f)); }
// volumen: E(n) = c0 + dot(c1, n) por canal, ya convolucionado con el coseno
@compute @workgroup_size(64) fn volumen(@builtin(global_invocation_id) g: vec3u) {
  let k = P.base + g.x; if (g.x >= P.n) { return; }
  let a = puntos[k * 2u]; let ix = bitcast<u32>(a.w); let sem = hash(ix * 2u + 77u); let r0 = f32(sem & 0xffffu) / 65536.0; let r1 = f32(sem >> 16u) / 65536.0;
  var c0 = vec3f(0.0); var X = vec3f(0.0); var Y = vec3f(0.0); var Z = vec3f(0.0); var dor = 0.0; var cerca = 1e6;
  for (var s = P.s0; s < P.s0 + P.ns; s++) {
    rs = hash(ix ^ hash(s * 7919u + 29u)); let d = esf(fract(r0 + f32(s) * 0.7548776662), fract(r1 + f32(s) * 0.5698402910)); let c = camino(a.xyz, d, false);
    var L = c.L * 4.0 * PI; let q = lu(L); if (q > 150.0) { L *= 150.0 / q; } c0 += L * 0.25; let v = L * 0.5; X += v * d.x; Y += v * d.y; Z += v * d.z; if (c.dorso) { dor += 1.0; } cerca = min(cerca, c.d0);
    let z = lamparas(a.xyz, vec3f(0.0), 10u, true); c0 += z.e * 0.25; X += z.e * 0.5 * z.d.x; Y += z.e * 0.5 * z.d.y; Z += z.e * 0.5 * z.d.z;
  }
  let o = k * 4u; acum[o] += vec4f(c0, dor); acum[o + 1u] += vec4f(X, f32(P.ns)); acum[o + 2u] += vec4f(Y, 0.0); acum[o + 3u] += vec4f(Z, 0.0);
}
// lo que ve cada cuarto: puntos trae origen y direccion
@compute @workgroup_size(64) fn vista(@builtin(global_invocation_id) g: vec3u) {
  let k = P.base + g.x; if (g.x >= P.n) { return; }
  let a = puntos[k * 2u]; let b = puntos[k * 2u + 1u]; var L = vec3f(0.0); let B = base(b.xyz);
  for (var s = P.s0; s < P.s0 + P.ns; s++) { rs = hash(k ^ hash(s * 7919u + 43u)); let d = normalize(b.xyz + (B[0] * (rnd() - 0.5) + B[1] * (rnd() - 0.5)) * b.w); var c = camino(a.xyz, d, true).L; let q = max(c.r, max(c.g, c.b)); if (q > 40.0) { c *= 40.0 / q; } L += c; }
  acum[k * 2u] += vec4f(L, f32(P.ns));
}`;

/* filtro: promedia vecinos de la MISMA carta que digan casi lo mismo, segun el ruido medido en cada texel; dos pasadas mas de relleno */
const FILTRO = /* wgsl */`
struct Q { W: u32, H: u32, paso: i32, modo: u32, k: f32, a: f32, b: f32, c: f32 };
@group(0) @binding(0) var<uniform> P: Q;
@group(0) @binding(1) var<storage, read> id: array<u32>;
@group(0) @binding(2) var<storage, read> A: array<vec4f>;   // rgb, varianza de la media (o < 0: sin dato)
@group(0) @binding(3) var<storage, read_write> B: array<vec4f>;
fn lu(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= P.W || g.y >= P.H) { return; } let i = g.y * P.W + g.x; let me = id[i]; let a = A[i];
  if (me == 0xffffffffu) { B[i] = a; return; }
  if (P.modo == 1u) {   // relleno: el texel tapado toma el promedio de sus vecinos con dato
    if (a.w >= 0.0) { B[i] = a; return; } var s = vec3f(0.0); var w = 0.0;
    for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let q = vec2i(g.xy) + vec2i(x, y); if (q.x < 0 || q.y < 0 || q.x >= i32(P.W) || q.y >= i32(P.H)) { continue; } let j = u32(q.y) * P.W + u32(q.x); if (id[j] != me) { continue; } let b = A[j]; if (b.w < 0.0) { continue; } s += b.rgb; w += 1.0; } }
    if (w > 0.0) { B[i] = vec4f(s / w, 0.0); } else { B[i] = a; } return; }
  if (a.w < 0.0) { B[i] = a; return; }
  if (P.modo == 2u) {   // chispas: un texel muy por encima (o debajo) de lo que dicen sus vecinos se recorta
    var m = 0.0; var m2 = 0.0; var c = 0.0; for (var y = -2; y <= 2; y++) { for (var x = -2; x <= 2; x++) { if (x == 0 && y == 0) { continue; } let q = vec2i(g.xy) + vec2i(x, y); if (q.x < 0 || q.y < 0 || q.x >= i32(P.W) || q.y >= i32(P.H)) { continue; } let j = u32(q.y) * P.W + u32(q.x); if (id[j] != me || A[j].w < 0.0) { continue; } let l = lu(A[j].rgb); m += l; m2 += l * l; c += 1.0; } }
    if (c < 6.0) { B[i] = a; return; } m /= c; let sd = sqrt(max(m2 / c - m * m, 0.0)); let l = lu(a.rgb); let t = clamp(l, m - 1.7 * sd, m + 1.7 * sd); B[i] = vec4f(a.rgb * (t / max(l, 1e-6)), select(a.w, min(a.w, sd * sd), l != t)); return; }
  // la varianza se suaviza antes de usarla
  var va = 0.0; var vw = 0.0; for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let q = vec2i(g.xy) + vec2i(x, y); if (q.x < 0 || q.y < 0 || q.x >= i32(P.W) || q.y >= i32(P.H)) { continue; } let j = u32(q.y) * P.W + u32(q.x); if (id[j] != me || A[j].w < 0.0) { continue; } va += A[j].w; vw += 1.0; } } va /= max(vw, 1.0);
  let la = lu(a.rgb); var s = vec3f(0.0); var w = 0.0; var v2 = 0.0; let K = array<f32, 3>(0.375, 0.25, 0.0625);
  for (var y = -2; y <= 2; y++) { for (var x = -2; x <= 2; x++) {
    let q = vec2i(g.xy) + vec2i(x, y) * P.paso; if (q.x < 0 || q.y < 0 || q.x >= i32(P.W) || q.y >= i32(P.H)) { continue; }
    let j = u32(q.y) * P.W + u32(q.x); if (id[j] != me) { continue; } let b = A[j]; if (b.w < 0.0) { continue; }
    let d = lu(b.rgb) - la; let f = K[abs(x)] * K[abs(y)] * exp(-d * d / (P.k * (va + b.w) + 1e-7 + la * la * 2e-5)); s += b.rgb * f; w += f; v2 += b.w * f * f; } }
  B[i] = vec4f(s / w, v2 / (w * w));
}`;

/* prefiltro de los reflejos: cada nivel es una rugosidad (nivel / (niveles - 1)) */
const PREF = /* wgsl */`
struct Q { N: u32, M: u32, capas: u32, off: u32, rug: f32, a: f32, b: f32, c: f32 };
@group(0) @binding(0) var<uniform> P: Q;
@group(0) @binding(1) var<storage, read> A: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> B: array<vec4f>;
const PI = 3.14159265;
fn oct(e0: vec2f) -> vec3f { let e = e0 * 2.0 - 1.0; var v = vec3f(e.x, 1.0 - abs(e.x) - abs(e.y), e.y); if (v.y < 0.0) { let s = select(vec2f(-1.0), vec2f(1.0), v.xz >= vec2f(0.0)); let k = (1.0 - abs(v.zx)) * s; v = vec3f(k.x, v.y, k.y); } return normalize(v); }
fn iocta(d: vec3f) -> vec2f { let n = d / (abs(d.x) + abs(d.y) + abs(d.z)); var e = n.xz; if (n.y < 0.0) { let s = select(vec2f(-1.0), vec2f(1.0), n.xz >= vec2f(0.0)); e = (1.0 - abs(n.zx)) * s; } return e * 0.5 + 0.5; }
fn lee(c: u32, d: vec3f) -> vec3f { let q = iocta(d) * f32(P.N) - 0.5; let m = i32(P.N) - 1; let a = vec2i(floor(q)); let f = q - floor(q); var s = vec3f(0.0);
  for (var y = 0; y < 2; y++) { for (var x = 0; x < 2; x++) { let t = clamp(a + vec2i(x, y), vec2i(0), vec2i(m)); s += A[c * P.N * P.N + u32(t.y) * P.N + u32(t.x)].rgb * abs(1.0 - f32(x) - f.x) * abs(1.0 - f32(y) - f.y); } } return s; }
fn rad(i: u32) -> f32 { return f32(reverseBits(i)) * 2.3283064365386963e-10; }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= P.M || g.y >= P.M || g.z >= P.capas) { return; }
  // borde de un texel: el centro del primero y el ultimo caen en la orilla del octaedro
  let e = (vec2f(g.xy) - 0.5) / (f32(P.M) - 2.0); var q = e; if (q.x < 0.0) { q = vec2f(-q.x, 1.0 - q.y); } if (q.x > 1.0) { q = vec2f(2.0 - q.x, 1.0 - q.y); } if (q.y < 0.0) { q = vec2f(1.0 - q.x, -q.y); } if (q.y > 1.0) { q = vec2f(1.0 - q.x, 2.0 - q.y); }
  let n = oct(clamp(q, vec2f(0.0), vec2f(1.0))); var s = vec3f(0.0); var w = 0.0; let a = P.rug * P.rug; let S = select(384u, 1u, P.rug < 0.01);
  let sg = select(-1.0, 1.0, n.z >= 0.0); let aa = -1.0 / (sg + n.z); let bb = n.x * n.y * aa; let T = vec3f(1.0 + sg * n.x * n.x * aa, sg * bb, -sg * n.x); let U = vec3f(bb, sg + n.y * n.y * aa, -n.y);
  for (var i = 0u; i < S; i++) { let u = (f32(i) + 0.5) / f32(S); let v = rad(i); let ct = sqrt((1.0 - u) / (1.0 + (a * a - 1.0) * u)); let st = sqrt(max(0.0, 1.0 - ct * ct)); let h = T * (st * cos(2.0 * PI * v)) + U * (st * sin(2.0 * PI * v)) + n * ct; let l = 2.0 * dot(n, h) * h - n; let c = dot(n, l); if (c > 0.0) { s += lee(g.z, l) * c; w += c; } }
  B[P.off + g.z * P.M * P.M + g.y * P.M + g.x] = vec4f(s / max(w, 1e-4), 1.0);
}`;

let dev = null;
async function gpu(E) {
  if (!dev) { const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); const L = ad.limits; dev = await ad.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: L.maxStorageBufferBindingSize, maxBufferSize: L.maxBufferSize, maxStorageBuffersPerShaderStage: 10 } }); dev.lost.then(i => di('GPU PERDIDA', i.message)); dev.onuncapturederror = e => di('error GPU:', e.error.message.slice(0, 300)); }
  const buf = (d, u = GPUBufferUsage.STORAGE) => { const b = dev.createBuffer({ size: Math.max(16, Math.ceil(d.byteLength / 4) * 4), usage: u | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC }); dev.queue.writeBuffer(b, 0, d.buffer, d.byteOffset, d.byteLength); return b; };
  E.buf = buf; E.vacio = (n, u = GPUBufferUsage.STORAGE) => dev.createBuffer({ size: n, usage: u | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
  const mod = dev.createShaderModule({ code: WGSL }); const inf = await mod.getCompilationInfo(); inf.messages.filter(m => m.type === 'error').forEach(m => di('WGSL', m.lineNum, m.message));
  E.bgl = dev.createBindGroupLayout({ entries: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ binding: i, visibility: GPUShaderStage.COMPUTE, buffer: { type: i === 0 ? 'uniform' : i === 6 ? 'storage' : 'read-only-storage' } })) });
  const lay = dev.createPipelineLayout({ bindGroupLayouts: [E.bgl] }); E.tub = {}; for (const e of ['mapa', 'volumen', 'vista']) E.tub[e] = await dev.createComputePipelineAsync({ layout: lay, compute: { module: mod, entryPoint: e } });
  E.pf = await dev.createComputePipelineAsync({ layout: 'auto', compute: { module: dev.createShaderModule({ code: FILTRO }), entryPoint: 'main' } });
  E.pp = await dev.createComputePipelineAsync({ layout: 'auto', compute: { module: dev.createShaderModule({ code: PREF }), entryPoint: 'main' } });
  E.bNod = buf(E.nod);
  { const inv = new Uint32Array(E.n), q = new Uint32Array(E.n * 4).fill(0xffffffff); E.idx.forEach((t, i) => { inv[t] = i; }); E.cartas.forEach(c => c.t.forEach((t, j) => { const w = c.uv[j], o = inv[t] * 4; for (let e = 0; e < 3; e++) { const x = ((w[e * 2] - c.u0) / c.tx + AJ.margen + c.x) * 8, y = ((w[e * 2 + 1] - c.v0) / c.tx + AJ.margen + c.y) * 8; q[o + e] = (Math.round(x) | Math.round(y) << 16) >>> 0; } })); E.bUV = buf(q); E.bPre = E.vacio(16); } E.bTri = buf(E.tr); E.par = E.vacio(256, GPUBufferUsage.UNIFORM);
}
async function lee(b, n) { const r = dev.createBuffer({ size: n, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }), c = dev.createCommandEncoder(); c.copyBufferToBuffer(b, 0, r, 0, n); dev.queue.submit([c.finish()]); await r.mapAsync(GPUMapMode.READ); const o = new Float32Array(r.getMappedRange().slice(0)); r.destroy(); return o; }

/* materiales y lamparas de una hora */
function luces(E, hora) {
  const L = CAPA ? { lamps: CAPA.luces, sun: 0, sunCol: 0xffffff, az: 0, el: 60 } : C.LOOKS[hora], K = CAPA ? CAPA.K : CIELOS[hora], m = new Float32Array(E.mats.length * 8), mu = new Uint32Array(m.buffer);
  const LK = [C.mat.glow, C.mat.led, C.mat.edison], esc = q => q.lampara ? (LK.includes(q.m) ? L.lamps : Math.max(.35, L.lamps) ) * K.lamp : CAPA && !CAPA.luces ? 0 : q.fuego ? .5 : 1;
  E.mats.forEach((q, i) => { const e = q.emi.map(v => v * esc(q)), en = q.lampara || lum(...e) > .3; q.enLista = en; m.set(q.alb, i * 8); mu[i * 8 + 3] = (q.doble ? 1 : 0) | (en ? 2 : 0); m.set(e, i * 8 + 4); m[i * 8 + 7] = q.cub; });
  const T0 = [], V = E.V; let pot = 0;
  for (let i = 0; i < E.n; i++) { const q = E.mats[E.M[i]]; if (!q.enLista) continue; const k = i * 9, a = [V[k + 3] - V[k], V[k + 4] - V[k + 1], V[k + 5] - V[k + 2]], b = [V[k + 6] - V[k], V[k + 7] - V[k + 1], V[k + 8] - V[k + 2]], n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); if (l < 1e-9) continue;
    const e = tibia(q.emi.map((v, j) => v * esc(q) * (K.tinte ? K.tinte[j] : 1)), K.blanco), p = lum(...e) * l / 2; if (p <= 0) continue; pot += p; T0.push({ v: [V[k], V[k + 1], V[k + 2]], a, b, n: n.map(x => x / l), e, p, d: q.doble, c: [V[k] + (a[0] + b[0]) / 3, V[k + 1] + (a[1] + b[1]) / 3, V[k + 2] + (a[2] + b[2]) / 3] }); }
  // las caras encendidas se juntan en lamparas (cubos de 30 cm) y cada cuarto elige sobre todo entre las que de verdad lo alumbran
  const cel = new Map(); T0.forEach(t => { const k = t.c.map(v => Math.floor(v / .3)).join(); if (!cel.has(k)) cel.set(k, []); cel.get(k).push(t); }); const LA = [...cel.values()].map(t => ({ t, p: t.reduce((a, x) => a + x.p, 0) }));
  const alias = pr => { const N = pr.length, m = pr.reduce((a, v) => a + v, 0), q = pr.map(v => v * N / m), ch = [], gr = [], pb = new Float32Array(N).fill(1), al = new Uint32Array(N).map((_, i) => i); q.forEach((p, i) => (p < 1 ? ch : gr).push(i)); while (ch.length && gr.length) { const s = ch.pop(), g = gr.pop(); pb[s] = q[s]; al[s] = g; q[g] += q[s] - 1; (q[g] < 1 ? ch : gr).push(g); } return [pb, al, pr.map(v => v / m)]; };
  const nC = Math.max(1, LA.length), nR = E.cuartos.length, oR = nR * 2, oL = oR + nR * nC, oT = oL + nC, o = new Float32Array((oT + T0.length * 5 + 5) * 4), ou = new Uint32Array(o.buffer); let sm = 9; const az1 = () => (sm = Math.imul(sm, 16807) % 2147483647, (sm & 0xffffff) / 16777216);
  E.cuartos.forEach((q, r) => { o.set(q.a, r * 8); o.set(q.b, r * 8 + 4);
    const w = LA.map(l => { let g = 0, h = 0; const N = 40; for (let i = 0; i < N; i++) { const t = l.t[az1() * l.t.length | 0], p = [0, 1, 2].map(k => q.a[k] + (q.ext && k === 1 ? .05 + az1() * 7 : (q.b[k] - q.a[k]) * (.04 + .92 * az1()))), d = [0, 1, 2].map(k => t.c[k] + t.n[k] * .006 - p[k]), D = Math.hypot(...d); if (!t.d && d[0] * t.n[0] + d[1] * t.n[1] + d[2] * t.n[2] > 0) continue; h += 1 / (D * D + .4); if (D < 14 && rayo(E, ...p, ...d.map(x => x / D), D - .004)[1] < 0) g += 1 / (D * D + .4); } return l.p * (g + h * .04 + .004) / N; });
    if (!LA.length) return; const [pb, al, pr] = alias(w); for (let c = 0; c < nC; c++) { const k = (oR + r * nC + c) * 4; o[k] = pb[c]; ou[k + 1] = al[c]; o[k + 2] = LA[c].p / pr[c]; } });
  let nt = 0; LA.forEach((l, c) => { const k = (oL + c) * 4; ou[k] = nt; ou[k + 1] = l.t.length; const [pb, al] = alias(l.t.map(t => t.p)); l.t.forEach((t, i) => { const k = (oT + nt * 5) * 4; o[k] = pb[i]; ou[k + 1] = al[i]; o.set(t.v, k + 4); o[k + 7] = t.n[2]; o.set(t.a, k + 8); o[k + 11] = t.n[0]; o.set(t.b, k + 12); o[k + 15] = t.n[1]; o.set(t.e, k + 16); o[k + 19] = t.d ? 1 : 0; nt++; }); });
  const N = T0.length;
  const col = new T.Color(L.sunCol), az = L.az * Math.PI / 180, el = L.el * Math.PI / 180;
  E.hora = { bMat: E.buf(m), bLuz: E.buf(o), nluz: N, tb: [nR, nC, oR, oL, oT], pot, sol: [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)], solc: [col.r * L.sun, col.g * L.sun, col.b * L.sun, CAPA ? 0 : 1], K };
}
/* corre un trazado sobre n puntos en lotes cortos: cada envio se mide y se ajusta a 30-90 ms para no trabar la pantalla */
async function corre(E, tubo, pts, n, porP, muestras, lote, modo = 1) {
  const h = E.hora, bp = E.buf(pts), ac = E.vacio(n * porP * 16), bg = dev.createBindGroup({ layout: E.bgl, entries: [E.par, E.bNod, E.bTri, h.bMat, h.bLuz, bp, ac, E.bUV, E.bPre].map((b, i) => ({ binding: i, resource: { buffer: b } })) });
  const p = new ArrayBuffer(144), u = new Uint32Array(p), f = new Float32Array(p); let tam = Math.min(n, lote), ns = 1, hechas = 0;
  const env = async (base, m, s0, s) => { u.set([m, base, s0, s, 0, h.nluz, AJ.rebotes, 0, ...h.tb, E.W, 0, 0]); u[4] = modo; f.set([...h.sol, 0], 16); f.set(h.solc, 20); f.set([...h.K.cenit, 0], 24); f.set([...h.K.horiz, 0], 28); f.set([...h.K.halo, h.K.haloN], 32); dev.queue.writeBuffer(E.par, 0, p);
    const c = dev.createCommandEncoder(), q = c.beginComputePass(); q.setPipeline(E.tub[tubo]); q.setBindGroup(0, bg); q.dispatchWorkgroups(Math.ceil(m / 64)); q.end(); dev.queue.submit([c.finish()]); await dev.queue.onSubmittedWorkDone(); };
  const MAXL = 65535 * 64; let t0 = performance.now(), b = 0;
  // por puntos: cada tramo se termina con todas sus muestras
  while (b < n) { const m = Math.min(tam, n - b, MAXL); let s = 0; while (s < muestras) { const k = Math.min(ns, muestras - s), t = performance.now(); await env(b, m, s, k); const dt = performance.now() - t; s += k; if (dt < 30) ns = Math.min(64, ns * 2); else if (dt > 90) ns = Math.max(1, ns >> 1); if (dt > 160 && ns === 1) tam = Math.max(32768, tam >> 1); } b += m; hechas = b; if (performance.now() - t0 > 2500) { t0 = performance.now(); di('  ', tubo, Math.round(100 * hechas / n) + '%', 'lote', tam, 'x', ns); } }
  const r = await lee(ac, n * porP * 16); bp.destroy(); ac.destroy(); return r;
}

/* ====================================================================== 6. hornear una hora */
async function mapa(E) {
  const { W, H, id } = E, n = E.nt, pt = new Float32Array(n * 8), pu = new Uint32Array(pt.buffer); let k = 0;
  // los puntos van por carta: rayos vecinos, memoria vecina
  E.cartas.forEach((c, ci) => { for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const i = (c.y + y) * W + c.x + x; if (id[i] !== ci) continue; const u = c.u0 + (x - AJ.margen + .5) * c.tx, v = c.v0 + (y - AJ.margen + .5) * c.tx, o = k * 8; for (let a = 0; a < 3; a++) { pt[o + a] = c.U[a] * u + c.W[a] * v + c.n[a] * c.d; pt[o + 4 + a] = c.n[a]; } pu[o + 3] = i; k++; } });
  // filtro y relleno: devuelve el buffer listo (rgb, varianza)
  const bi = E.buf(id), limpia = async (A, pasos) => {
    let a = E.buf(A), b = E.vacio(A.byteLength); const pasa = (modo, paso, kk) => { const p = E.buf(new Uint32Array([W, H, paso, modo, 0, 0, 0, 0]), GPUBufferUsage.UNIFORM); dev.queue.writeBuffer(p, 16, new Float32Array([kk])); const bg = dev.createBindGroup({ layout: E.pf.getBindGroupLayout(0), entries: [p, bi, a, b].map((x, i) => ({ binding: i, resource: { buffer: x } })) }); const c = dev.createCommandEncoder(), q = c.beginComputePass(); q.setPipeline(E.pf); q.setBindGroup(0, bg); q.dispatchWorkgroups(Math.ceil(W / 8), Math.ceil(H / 8)); q.end(); dev.queue.submit([c.finish()]);[a, b] = [b, a]; };
    pasa(2, 1, 0); pasa(2, 1, 0); for (const [p, k] of pasos) pasa(0, p, k); await dev.queue.onSubmittedWorkDone(); for (let i = 0; i < 40; i++) pasa(1, 1, 0); await dev.queue.onSubmittedWorkDone(); b.destroy(); return a; };
  const imagen = (r, pt, pu, n, conG) => { const A = new Float32Array(W * H * 4).fill(-1); let tap = 0; for (let j = 0; j < n; j++) { const o = j * 8, i = pu[o + 3] * 4, N = r[o + 5]; if (r[o + 4] / N > .3) { tap++; continue; } const f = conG ? ganaEn(E, pt[o] + pt[o + 4] * .06, pt[o + 1] + pt[o + 5] * .06, pt[o + 2] + pt[o + 6] * .06) : 1; let R = r[o] / N * f, G = r[o + 1] / N * f, B = r[o + 2] / N * f; const l = lum(R, G, B); if (f > 1) { R += (l - R) * BAL(E); G += (l - G) * BAL(E); B += (l - B) * BAL(E); } A[i] = R; A[i + 1] = G; A[i + 2] = B; A[i + 3] = Math.max(0, (r[o + 3] / N * f * f - l * l) / N); } return [A, tap]; };
  // 1a pasada: caminos completos con pocas muestras; muy filtrada, sirve de libreta para los rebotes
  const r0 = await corre(E, 'mapa', pt, n, 2, AJ.previas, 131072, 0), [A0, tap] = imagen(r0, pt, pu, n, false); di('  texeles tapados', tap, 'de', n);
  E.bPre.destroy(); E.bPre = await limpia(A0, [[1, 12], [2, 12], [4, 10], [8, 9], [2, 8]]);
  // 2a pasada: muchas muestras del primer golpe, y de ahi en adelante lo que ya se sabe. Solo los texeles destapados
  const vis = []; for (let j = 0; j < n; j++) if (r0[j * 8 + 4] / r0[j * 8 + 5] <= .3) vis.push(j); const m = vis.length, p2 = new Float32Array(m * 8), q2 = new Uint32Array(p2.buffer); vis.forEach((j, i) => q2.set(pu.subarray(j * 8, j * 8 + 8), i * 8));
  const r2 = await corre(E, 'mapa', p2, m, 2, AJ.muestras, 131072, 1), [A2] = imagen(r2, p2, q2, m, true), a = await limpia(A2, [[1, 10], [2, 9], [4, 8], [8, 7], [16, 5], [4, 6], [2, 6], [1, 6]]), o = await lee(a, A2.byteLength); a.destroy(); bi.destroy();
  // lo que quedo sin dato (muy adentro de un muro) toma el promedio de su carta
  E.cartas.forEach((c, ci) => { let s = [0, 0, 0], w = 0; for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const i = ((c.y + y) * W + c.x + x) * 4; if (id[i >> 2] === ci && o[i + 3] >= 0) { s[0] += o[i]; s[1] += o[i + 1]; s[2] += o[i + 2]; w++; } } s = s.map(v => w ? v / w : 0); c.media = s; for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const i = ((c.y + y) * W + c.x + x) * 4; if (id[i >> 2] !== ci || o[i + 3] < 0) { o[i] = s[0]; o[i + 1] = s[1]; o[i + 2] = s[2]; o[i + 3] = -2; } } });
  return o;
}
async function volumen(E, muestras = AJ.muestrasVol, modo = 1) {
  const Q = E.cuartos, NY = AJ.NY; let n = 0; Q.forEach(q => { q.of = n; n += q.nx * q.nz * NY; });
  const pt = new Float32Array(n * 8), pu = new Uint32Array(pt.buffer); let k = 0;
  Q.forEach(q => { for (let y = 0; y < NY; y++) for (let z = 0; z < q.nz; z++) for (let x = 0; x < q.nx; x++) { pt[k * 8] = q.px + x * q.dx; pt[k * 8 + 1] = q.py + y * q.dy; pt[k * 8 + 2] = q.pz + z * q.dz; pu[k * 8 + 3] = k; k++; } });
  if (!E.volOK) {   // que puntos valen: no dentro de un muro ni de un mueble; los de la orilla, solo si se ven desde adentro
    const ok = E.volOK = new Uint8Array(n);
    Q.forEach(q => { for (let y = 0; y < NY; y++) for (let z = 0; z < q.nz; z++) for (let x = 0; x < q.nx; x++) { const i = q.of + (y * q.nz + z) * q.nx + x, p = [pt[i * 8], pt[i * 8 + 1], pt[i * 8 + 2]]; let v = 1;
      if (q.ext) { if (dentroDe(E, ...p)) v = 0; }
      else { const bx = x === 0 ? 1 : x === q.nx - 1 ? -1 : 0, bz = z === 0 ? 1 : z === q.nz - 1 ? -1 : 0; if (bx || bz) { const f = [p[0] + bx * q.dx, p[1], p[2] + bz * q.dz], d = [-bx * q.dx + 1e-6, 1e-6, -bz * q.dz + 1e-6], l = Math.hypot(...d); if (rayo(E, ...f, ...d.map(t => t / l), l)[1] >= 0) v = 0; } }
      if (v) { let bf = 0; for (let j = 0; j < 24; j += 2) { const r = rayo(E, ...p, ...DIRS[j], 3); if (r[1] >= 0 && !r[2] && !E.mats[E.M[E.idx[r[1]]]].doble) bf++; } if (bf > 2) v = 0; } ok[i] = v; } });
  }
  const r = await corre(E, 'volumen', pt, n, 4, muestras, 65536, modo), F = new Float32Array(n * 12), ok = E.volOK.slice();
  for (let i = 0; i < n; i++) { const o = i * 16, N = r[o + 7]; for (let a = 0; a < 3; a++) for (let j = 0; j < 4; j++) F[i * 12 + j * 3 + a] = r[o + j * 4 + a] / N; }
  Q.forEach(q => { const f = gana(q); for (let i = q.of * 12, e = i + q.nx * q.nz * NY * 12; i < e; i += 3) { const l = lum(F[i], F[i + 1], F[i + 2]); for (let a = 0; a < 3; a++) F[i + a] = (F[i + a] + (f > 1 ? (l - F[i + a]) * BAL(E) : 0)) * f; } });
  // relleno dentro de cada cuarto: el punto tapado copia a sus vecinos buenos
  Q.forEach(q => { for (let it = 0; it < 30; it++) { const nu = []; for (let y = 0; y < NY; y++) for (let z = 0; z < q.nz; z++) for (let x = 0; x < q.nx; x++) { const i = q.of + (y * q.nz + z) * q.nx + x; if (ok[i]) continue; const s = new Float32Array(12); let w = 0;
    for (const [a, b, c, g] of [[1, 0, 0, 1], [-1, 0, 0, 1], [0, 0, 1, 1], [0, 0, -1, 1], [0, 1, 0, .7], [0, -1, 0, .7]]) { const X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= q.nx || Y >= NY || Z >= q.nz) continue; const j = q.of + (Y * q.nz + Z) * q.nx + X; if (!ok[j]) continue; for (let t = 0; t < 12; t++) s[t] += F[j * 12 + t] * g; w += g; }
    if (w) nu.push([i, s.map(v => v / w)]); } if (!nu.length) break; nu.forEach(([i, s]) => { F.set(s, i * 12); ok[i] = 1; }); } });
  // el color sale con mucho mas ruido que la luz (de ahi las manchas rosas y verdes en telas claras): la luz de cada punto se queda como esta
  // y su color se promedia con los puntos de alrededor; el de los terminos con direccion se acerca ademas a neutro
  Q.forEach(q => { const n = q.nx * q.nz * NY, C = new Float32Array(n * 12);
    for (let i = 0; i < n; i++) { const o = (q.of + i) * 12, l0 = Math.max(lum(F[o], F[o + 1], F[o + 2]), 1e-5); for (let j = 0; j < 12; j += 3) { const l = lum(F[o + j], F[o + j + 1], F[o + j + 2]); for (let a = 0; a < 3; a++) C[i * 12 + j + a] = (F[o + j + a] - l) / l0; } }
    for (let paso = 0; paso < 2; paso++) { const A = C.slice(); for (let y = 0; y < NY; y++) for (let z = 0; z < q.nz; z++) for (let x = 0; x < q.nx; x++) { const s = new Float32Array(12); let w = 0;
      for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= q.nx || Y >= NY || Z >= q.nz) continue; const j = ((Y * q.nz + Z) * q.nx + X) * 12, g = 1 / (1 << (Math.abs(a) + Math.abs(b) + Math.abs(c))); for (let t = 0; t < 12; t++) s[t] += A[j + t] * g; w += g; }
      const i = ((y * q.nz + z) * q.nx + x) * 12; for (let t = 0; t < 12; t++) C[i + t] = s[t] / w; } }
    for (let i = 0; i < n; i++) { const o = (q.of + i) * 12, l0 = Math.max(lum(F[o], F[o + 1], F[o + 2]), 1e-5); for (let j = 0; j < 12; j += 3) { const l = lum(F[o + j], F[o + j + 1], F[o + j + 2]), g = j ? .6 : 1; for (let a = 0; a < 3; a++) F[o + j + a] = l + C[i * 12 + j + a] * l0 * g; if (!j) for (let a = 0; a < 3; a++) F[o + a] = Math.max(F[o + a], l * .02); } } });
  return F;
}
async function reflejos(E) {
  const N = AJ.REF, Q = E.cuartos, n = Q.length * N * N, pt = new Float32Array(n * 8);
  Q.forEach((q, c) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const ex = (x + .5) / N * 2 - 1, ez = (y + .5) / N * 2 - 1; let v = [ex, 1 - Math.abs(ex) - Math.abs(ez), ez]; if (v[1] < 0) v = [(1 - Math.abs(ez)) * (ex >= 0 ? 1 : -1), v[1], (1 - Math.abs(ex)) * (ez >= 0 ? 1 : -1)]; const l = Math.hypot(...v), o = (c * N * N + y * N + x) * 8; pt.set(q.ojo, o); pt[o + 4] = v[0] / l; pt[o + 5] = v[1] / l; pt[o + 6] = v[2] / l; pt[o + 7] = 2.2 / N; } });
  const r = await corre(E, 'vista', pt, n, 2, AJ.muestrasRef, 65536), A = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) A[i * 4 + a] = r[i * 8 + a] / r[i * 8 + 3] * (gana(Q[i / (N * N) | 0]) > 1 ? 1.5 : 1);
  const niv = []; let tot = 0; for (let l = 0; l < AJ.REFN; l++) { const M = N >> l; niv.push({ M, off: tot }); tot += M * M * Q.length; }
  const a = E.buf(A), b = E.vacio(tot * 16);
  for (let l = 0; l < AJ.REFN; l++) { const p = E.buf(new Uint32Array([N, niv[l].M, Q.length, niv[l].off, 0, 0, 0, 0]), GPUBufferUsage.UNIFORM); dev.queue.writeBuffer(p, 16, new Float32Array([l / (AJ.REFN - 1)])); const bg = dev.createBindGroup({ layout: E.pp.getBindGroupLayout(0), entries: [p, a, b].map((x, i) => ({ binding: i, resource: { buffer: x } })) }), c = dev.createCommandEncoder(), q = c.beginComputePass(); q.setPipeline(E.pp); q.setBindGroup(0, bg); q.dispatchWorkgroups(Math.ceil(niv[l].M / 8), Math.ceil(niv[l].M / 8), Q.length); q.end(); dev.queue.submit([c.finish()]); await dev.queue.onSubmittedWorkDone(); }
  const o = await lee(b, tot * 16); a.destroy(); b.destroy(); return { o, niv, tot };
}

/* ====================================================================== 7. guardar */
async function webp(px, w, h, q = 1) {   // sin perdida: el color de cada texel llega intacto
  const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { alpha: false }), im = new ImageData(px, w, h); g.putImageData(im, 0, 0); const b = await c.convertToBlob({ type: 'image/webp', quality: q }); return new Uint8Array(await b.arrayBuffer());
}
async function gz(u8) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); }
/* contenedor: 'LUZ1', largo del indice, indice JSON {meta, partes:[nombre, tipo, inicio, largo]}, partes */
function empaca(meta, partes) { let o = 0; const ix = partes.map(([n, t, d]) => { const r = [n, t, o, d.byteLength]; o += d.byteLength; return r; }), j = new TextEncoder().encode(JSON.stringify({ ...meta, partes: ix })), u = new Uint8Array(8 + j.length + o); u.set([76, 85, 90, 49]); new DataView(u.buffer).setUint32(4, j.length, true); u.set(j, 8); let p = 8 + j.length; partes.forEach(([, , d]) => { u.set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength), p); p += d.byteLength; }); return u; }
async function manda(nombre, u) { const r = await fetch('/guardar?nombre=' + nombre, { method: 'POST', body: u }); if (!r.ok) throw Error('no se pudo guardar ' + nombre + ' (' + r.status + '): abre la pagina desde tools/servidor_luz.py'); di('  guardado', nombre, (u.length / 1024 | 0) + ' KB'); return u.length; }
const u8 = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);

async function guardaCasa(E) {
  const f = [], m = []; E.uv2.forEach(q => { m.push([q.h, q.I.length, q.dup.length, q.cam.length]); f.push(q); });
  const cat = (k, Tp) => { const n = f.reduce((a, q) => a + q[k].length, 0), o = new Tp(n); let p = 0; f.forEach(q => { o.set(q[k], p); p += q[k].length; }); return o; };
  const ca = new Uint16Array(E.cartas.length * 4); E.cartas.forEach((c, i) => ca.set([c.x, c.y, c.w, c.h], i * 4));
  const Q = E.cuartos.map(q => ({ n: q.n, z: q.z, a: q.a, b: q.b, d: q.dentro ? 1 : 0, ab: abierto(q) ? 1 : 0, e: q.ext ? 1 : 0, p: [q.px, q.py, q.pz], s: [q.dx, q.dy, q.dz], g: [q.nx, q.nz], o: [q.ox, q.oz], ojo: q.ojo }));
  // el sello sale del contenido: la misma geometria da el mismo, y asi se puede rehornear una sola hora
  { let h = 2166136261; const mete = b => { for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); }; mete(u8(ca)); mete(u8(E.plano)); mete(new TextEncoder().encode(JSON.stringify([m, E.W, E.H, E.volW, E.volH, AJ.NY, AJ.REF, AJ.REFN]))); E.sello = (h >>> 0).toString(36); }
  const rd = v => typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v;
  const u = empaca(JSON.parse(JSON.stringify({ v: 1, sello: E.sello, W: E.W, H: E.H, vol: [E.volW, E.volH, AJ.NY], ref: [AJ.REF, AJ.REFN], mallas: m, cuartos: Q, pl: [PL.nx, PL.nz, PL.c, PL.x, PL.z] }, (k, v) => rd(v))), [['cartas', 'gz', await gz(u8(ca))], ['plano', 'gz', await gz(u8(E.plano))], ['I', 'gz', await gz(u8(cat('I', Uint32Array)))], ['Q', 'gz', await gz(u8(cat('Q', Uint16Array)))], ['dup', 'gz', await gz(u8(cat('dup', Uint32Array)))], ['cam', 'gz', await gz(u8(cat('cam', Uint32Array)))]]);
  return manda('casa.bin', u);
}
async function guardaHora(E, hora, M, F, R) {
  const { W, H } = E, partes = [];
  // mapa: luminancia por carta (de su minimo a su maximo, en potencias de 2) y color a media resolucion
  const rg = new Float32Array(E.cartas.length * 2), Y = new Uint8ClampedArray(W * H * 4).fill(255), w2 = W >> 1, h2 = H >> 1, K = new Uint8ClampedArray(w2 * h2 * 4); for (let i = 0; i < W * H; i++) Y[i * 4] = Y[i * 4 + 1] = Y[i * 4 + 2] = 0;
  for (let i = 0; i < w2 * h2; i++) { K[i * 4] = 100; K[i * 4 + 1] = 118; K[i * 4 + 2] = 0; K[i * 4 + 3] = 255; }
  const L2 = v => Math.log2(Math.max(v, 1 / 4096));
  E.cartas.forEach((c, ci) => { let lo = 1e9, hi = -1e9; const it = f => { for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) f(x, y, ((c.y + y) * W + c.x + x) * 4); };
    it((x, y, i) => { const l = L2(lum(M[i], M[i + 1], M[i + 2])); if (l < lo) lo = l; if (l > hi) hi = l; }); if (hi - lo < .02) hi = lo + .02; rg[ci * 2] = lo; rg[ci * 2 + 1] = hi;
    it((x, y, i) => { const v = Math.round((L2(lum(M[i], M[i + 1], M[i + 2])) - lo) / (hi - lo) * 255); Y[i] = Y[i + 1] = Y[i + 2] = v; });
    // color: cada texel de media resolucion promedia los suyos dentro de la carta
    for (let y = c.y >> 1; y <= (c.y + c.h - 1) >> 1; y++) for (let x = c.x >> 1; x <= (c.x + c.w - 1) >> 1; x++) { let r = 0, g = 0, b = 0; for (let j = 0; j < 4; j++) { const X = Math.min(c.x + c.w - 1, Math.max(c.x, x * 2 + (j & 1))), Yy = Math.min(c.y + c.h - 1, Math.max(c.y, y * 2 + (j >> 1))), i = (Yy * W + X) * 4; r += M[i]; g += M[i + 1]; b += M[i + 2]; } const s = r + g + b || 1, i = (y * w2 + x) * 4; if (s > 0) { K[i] = Math.round((r / s - .08) / .62 * 255); K[i + 1] = Math.round((g / s - .08) / .52 * 255); } } });
  partes.push(['Y', 'webp', await webp(Y, W, H)], ['K', 'webp', await webp(K, w2, h2)], ['rg', 'gz', await gz(u8(rg))]);
  // volumen: NY capas una bajo otra; 4 imagenes lado a lado (c0 y c1x, c1y, c1z entre c0)
  const vw = E.volW, vh = E.volH, NY = AJ.NY, X = new Uint8ClampedArray(vw * 4 * vh * NY * 4).fill(255), vr = []; let li = 0;
  E.cuartos.forEach(q => { let lo = 1e9, hi = -1e9; const n = q.nx * q.nz * NY; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { const l = L2(F[(q.of + i) * 12 + a]); if (l < lo) lo = l; if (l > hi) hi = l; } if (hi - lo < .02) hi = lo + .02; vr.push(+lo.toFixed(4), +hi.toFixed(4)); let sl = 0;
    for (let y = 0; y < NY; y++) for (let z = 0; z < q.nz; z++) for (let x = 0; x < q.nx; x++) { const s = (q.of + (y * q.nz + z) * q.nx + x) * 12, d = ((y * vh + q.oz + z) * vw * 4 + q.ox + x) * 4; sl += Math.log(1e-3 + Math.max(0, lum(F[s], F[s + 1], F[s + 2]))); for (let a = 0; a < 3; a++) { X[d + a] = Math.round((L2(F[s + a]) - lo) / (hi - lo) * 255); for (let j = 1; j < 4; j++) X[d + j * vw * 4 + a] = Math.round((F[s + j * 3 + a] / Math.max(F[s + a], 1e-4) / 2.05 * .5 + .5) * 255); } }
    q.media = Math.exp(sl / n); });
  partes.push(['V', 'webp', await webp(X, vw * 4, vh * NY)]);   // sin perdida: son datos, y comprimir su color pintaba manchas
  // reflejos: por cuarto una fila; los niveles, uno tras otro
  const N = AJ.REF, n = E.cuartos.length, RW = N * 2, Z = new Uint8ClampedArray(RW * N * n * 4).fill(255), rr = [];
  for (let c = 0; c < n; c++) { let lo = 1e9, hi = -1e9; const it = f => R.niv.forEach(({ M: m, off }, l) => { const sx = N * 2 - (N * 2 >> l), X0 = l ? N : 0, Y0 = l ? N - (N >> (l - 1)) : 0; void sx; for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) f((off + c * m * m + y * m + x) * 4, ((c * N + Y0 + y) * RW + X0 + x) * 4); }); it(s => { for (let a = 0; a < 3; a++) { const l = L2(R.o[s + a]); if (l < lo) lo = l; if (l > hi) hi = l; } }); lo = Math.max(lo, hi - 11); if (hi - lo < .02) hi = lo + .02; rr.push(+lo.toFixed(4), +hi.toFixed(4)); it((s, d) => { for (let a = 0; a < 3; a++) Z[d + a] = Math.round((L2(R.o[s + a]) - lo) / (hi - lo) * 255); }); }
  partes.push(['R', 'webp', await webp(Z, RW, N * n, .92)]);
  di('  partes', partes.map(p => p[0] + ' ' + (p[2].byteLength / 1024 | 0) + 'K').join('  '));
  return manda(hora + '.bin', empaca({ v: 1, sello: E.sello, hora, vr, rr, medias: E.cuartos.map(q => +q.media.toFixed(4)), sol: E.hora.sol }, partes));
}

/* ====================================================================== */
export async function prepara() {
  const t0 = performance.now(), tic = s => di(s, ((performance.now() - t0) / 1000).toFixed(1) + ' s'); const E = recolecta(); di('triangulos', E.n, 'materiales', E.mats.length); await pausa();
  mideMateriales(E); tic('materiales medidos'); await pausa(); arbol(E); tic('arbol: ' + E.nn + ' nodos'); await pausa(); cuartos(E); tic('cuartos: ' + E.cuartos.length + ', volumen ' + E.volW + 'x' + E.volH + 'x' + AJ.NY); await pausa();
  cartas(E); uv2(E); tic('cartas: ' + E.cartas.length + ' (' + E.tapadas + ' tapadas), atlas ' + E.W + 'x' + E.H + ', texeles ' + E.nt); await pausa(); await gpu(E); tic('GPU lista'); return E;
}
export async function hornea(E, hora) {
  const t0 = performance.now(), tic = s => di(hora, s, ((performance.now() - t0) / 1000).toFixed(1) + ' s'); luces(E, hora); di(hora, 'lamparas (triangulos)', E.hora.nluz, 'potencia', E.hora.pot.toFixed(2), 'lamparas', E.hora.tb[1]); await pausa();
  const M = await mapa(E); tic('mapa'); const F = await volumen(E); tic('volumen'); const R = await reflejos(E); tic('reflejos'); const n = await guardaHora(E, hora, M, F, R); tic('listo'); E.ult = { M, F, R }; return n;
}
/* rebote del sol: solo la rejilla de luz de cada cuarto, para 27 posiciones que cubren los recorridos de los dos solsticios y el equinoccio.
   Cada una es una imagen: a la izquierda la luz media (logaritmo, PASOS diafragmas), a la derecha hacia dónde viene */
function suaviza(E, F) {   // el rebote cambia despacio de un punto a otro: promediarlo con sus vecinos del mismo cuarto quita las manchas del ruido
  const NY = AJ.NY; E.cuartos.forEach(q => { const D = [1, q.nx, q.nx * q.nz], L = [q.nx, q.nz, NY], n = L[0] * L[1] * L[2]; let A = F.slice(q.of * 12, (q.of + n) * 12);
    for (let paso = 0; paso < 3; paso++) for (let e = 0; e < 3; e++) { const B = new Float32Array(A.length); for (let i = 0; i < n; i++) { const c = Math.floor(i / D[e]) % L[e], a = c ? i - D[e] : i, b = c < L[e] - 1 ? i + D[e] : i; for (let t = 0; t < 12; t++) B[i * 12 + t] = A[a * 12 + t] * .25 + A[i * 12 + t] * .5 + A[b * 12 + t] * .25; } A = B; }
    F.set(A, q.of * 12); });
}
const PASOS = 17;   // diafragmas que caben en 8 bits: del patio con sol a un clóset sin ventana
async function rebotes(E) {
  const { mundo } = await import('../sol/analisis.js'), { SITIO } = await import('../sol/sitio.js'), R = Math.PI / 180, fi = SITIO.lat * R, dirs = [], meta = [], partes = [];
  for (const de of [-23.44, 0, 23.44]) { const d = de * R, H = Math.acos((Math.sin(2 * R) - Math.sin(fi) * Math.sin(d)) / (Math.cos(fi) * Math.cos(d)));
    for (let i = 0; i < 9; i++) { const h = -H + 2 * H * i / 8, el = Math.asin(Math.sin(fi) * Math.sin(d) + Math.cos(fi) * Math.cos(d) * Math.cos(h)), az = Math.atan2(-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(fi) - Math.cos(d) * Math.cos(h) * Math.sin(fi)); dirs.push(mundo((az / R + 360) % 360, el / R, SITIO.azJardin)); } }
  const vw = E.volW, vh = E.volH, NY = AJ.NY, L2 = v => Math.log2(Math.max(v, 1e-6));
  CAPA = { K: NEGRO, luces: 0 }; luces(E, ''); 
  for (const [i, v] of dirs.entries()) {
    E.hora.sol = v; E.hora.solc = [1, 1, 1, 1]; const F = await volumen(E, +(RAPIDO.get('rebote') || 2048), 0); suaviza(E, F); let hi = -30; for (let k = 0; k < F.length; k += 12) for (let a = 0; a < 3; a++) hi = Math.max(hi, L2(F[k + a])); hi = Math.min(hi, 1); const lo = hi - PASOS;
    const X = new Uint8ClampedArray(vw * 2 * vh * NY * 4); for (let k = 0; k < X.length; k += 4) { const der = (k / 4) % (vw * 2) >= vw; X[k] = X[k + 1] = X[k + 2] = der ? 128 : 0; X[k + 3] = 255; }
    const med = E.cuartos.map(q => { let sl = 0, n = q.nx * q.nz * NY; for (let y = 0; y < NY; y++) for (let z = 0; z < q.nz; z++) for (let x = 0; x < q.nx; x++) { const s = (q.of + (y * q.nz + z) * q.nx + x) * 12, d = ((y * vh + q.oz + z) * vw * 2 + q.ox + x) * 4, l0 = Math.max(lum(F[s], F[s + 1], F[s + 2]), 1e-6); sl += Math.log(l0 + 1e-6);
      for (let a = 0; a < 3; a++) { X[d + a] = Math.round((L2(F[s + a]) - lo) / PASOS * 255); const j = s + 3 + a * 3; X[d + vw * 4 + a] = Math.round((lum(F[j], F[j + 1], F[j + 2]) / l0 / 2.05 * .5 + .5) * 255); } } return +Math.exp(sl / n).toPrecision(3); });
    partes.push(['v' + i, 'webp', await webp(X, vw * 2, vh * NY, .95)]); meta.push({ d: v.map(k => +k.toFixed(5)), hi: +hi.toFixed(4), med }); di('rebote', i + 1, 'de', dirs.length, (partes[i][2].byteLength / 1024 | 0) + ' KB');
  }
  CAPA = null; return manda('sol_rebote.bin', empaca({ v: 1, sello: E.sello, pasos: PASOS, pos: meta }, partes));
}
/* puertas: cuanta luz indirecta pierde cada cuarto al cerrarlas. La casa con las hojas cerradas se traza sin mapa, con pocas muestras (solo
   interesa el promedio del cuarto): todas abiertas, todas cerradas y cada una sola. Una hoja «abierta» son triangulos sin area. */
export async function puertas(prueba) {   // prueba = { capa, puerta }: mide solo eso y lo devuelve por cuarto, sin guardar
  const E = window.HORNO_E || (window.HORNO_E = await prepara()), PU = C.PUERTAS, N = PU.lista.length, ns = +(RAPIDO.get('ptas') || 256), t0 = performance.now(), mover0 = C.mover; if (!E.sello) await guardaCasa(E);
  PU.fija(() => true); C.scene.updateMatrixWorld(true); C.mover = mover0.filter(g => !PU.lista.some(p => { for (let o = p.piv; o; o = o.parent) if (o === g) return true; return false; }));
  const F = recolecta(); C.mover = mover0; mideMateriales(F); arbol(F); F.cuartos = E.cuartos.map(q => ({ ...q })); F.plano = E.plano; F.volW = E.volW; F.volH = E.volH; F.cartas = []; F.W = E.W; F.H = E.H; await gpu(F); PU.fija(() => false);
  const inv = new Uint32Array(F.n); F.idx.forEach((t, i) => { inv[t] = i; }); const por = PU.lista.map(p => { const l = []; F.mallas.forEach(a => { for (let o = a.o; o; o = o.parent) if (o === p.piv) { for (let t = a.tri; t < a.tri + a.tris; t++) l.push(inv[t]); break; } }); return l; }), lleno = F.tr.slice();
  const pon = f => { por.forEach((l, d) => l.forEach(i => { const o = i * 12; for (const k of [4, 5, 6, 8, 9, 10]) F.tr[o + k] = f(d) ? lleno[o + k] : 0; })); dev.queue.writeBuffer(F.bTri, 0, F.tr.buffer, F.tr.byteOffset, F.tr.byteLength); };
  const { mundo } = await import('../sol/analisis.js'), { SITIO } = await import('../sol/sitio.js'), R = Math.PI / 180, fi = SITIO.lat * R, soles = [];
  for (const de of [-23.44, 23.44]) for (const h of [-45, 45]) { const d = de * R, H = h * R, el = Math.asin(Math.sin(fi) * Math.sin(d) + Math.cos(fi) * Math.cos(d) * Math.cos(H)), az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(fi) - Math.cos(d) * Math.cos(H) * Math.sin(fi)); soles.push(mundo((az / R + 360) % 360, el / R, SITIO.azJardin)); }
  // un cuarto en diagonal o en L guarda en su rectangulo un pedazo del vecino: por eso cuenta la mediana de lo que pierde cada punto y no el promedio
  const lumen = V => { suaviza(F, V); const o = new Float64Array(V.length / 12); for (let i = 0; i < o.length; i++) o[i] = lum(V[i * 12], V[i * 12 + 1], V[i * 12 + 2]); return o; }, capas_ = ['mediodia', 'sol_cielo', 'sol_luces', 'sol_rebote'], todas = [], una = [];
  for (const k of prueba ? [prueba.capa] : capas_) {
    pon(() => false); CAPA = k === 'mediodia' ? null : CAPAS[k] || { K: NEGRO, luces: 0 }; luces(F, k); const S = k === 'sol_rebote' ? soles : [null];
    const mide = async f => { pon(f); let o = null; for (const s of S) { if (s) { F.hora.sol = s; F.hora.solc = [1, 1, 1, 1]; } const l = lumen(await volumen(F, ns, 0)); if (!o) o = l; else l.forEach((v, i) => { o[i] += v; }); } return o; };
    const A = await mide(() => false), pierde = B => F.cuartos.map(q => { const l = []; for (let y = 0; y < AJ.NY; y++) for (let z = q.ext ? 0 : 1; z < q.nz - 1; z++) for (let x = q.ext ? 0 : 1; x < q.nx - 1; x++) { const i = q.of + (y * q.nz + z) * q.nx + x; if (A[i] > 1e-6) l.push(1 - B[i] / A[i]); } if (l.length < 8) return 0; l.sort((a, b) => a - b); const p = l[l.length >> 1]; return p < .025 ? 0 : +Math.min(1, p).toFixed(4); });
    if (prueba) { const B = await mide(i => i === prueba.puerta), pr = X => F.cuartos.map(q => { let s = 0, n = q.nx * q.nz * AJ.NY; for (let i = q.of; i < q.of + n; i++) s += X[i]; return s / n; }), a = pr(A), b = pr(B), m = pierde(B); CAPA = null; return F.cuartos.map((q, i) => [q.n, a[i], b[i], m[i]]); }
    todas.push(pierde(await mide(() => true))); const u = []; for (let d = 0; d < N; d++) u.push(pierde(await mide(i => i === d))); una.push(u); di('puertas', k, ((performance.now() - t0) / 1000).toFixed(0), 's');
  }
  CAPA = null; return manda('puertas.json', new TextEncoder().encode(JSON.stringify({ sello: E.sello, ids: PU.lista.map(p => p.id), capas: capas_, cuartos: E.cuartos.map(q => q.n), todas, una })));
}
export async function capas() {
  const t = performance.now(), E = window.HORNO_E || (window.HORNO_E = await prepara()), cu = (RAPIDO.get('capa') || 'sol_rebote,sol_cielo,sol_luces').split(','); await guardaCasa(E); di('sello', E.sello);
  for (const k of cu) { if (k === 'sol_rebote') await rebotes(E); else { CAPA = CAPAS[k]; await hornea(E, k); CAPA = null; } di(k, 'a los', ((performance.now() - t) / 1000).toFixed(0), 's'); }
  di('HORNEADO en', ((performance.now() - t) / 1000).toFixed(0), 's'); window.HORNO_FIN = true;
}
export async function todo(horas) {
  if (horas[0] === 'capas') return capas(); const t = performance.now(), E = window.HORNO_E || (window.HORNO_E = await prepara()); await guardaCasa(E); for (const h of horas) await hornea(E, h); di('HORNEADO en', ((performance.now() - t) / 1000).toFixed(0), 's'); window.HORNO_FIN = true; }
export function abrir(ctx) {
  C = ctx; T = ctx.THREE; window.HORNO = { AJ, CIELOS, FLUJO, prepara, hornea, todo, puertas, guardaCasa, log: () => LOG.join('\n'), C };
  const d = document.createElement('pre'); d.id = 'hornoLog'; d.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;background:#111d;color:#fff;font:12px/1.5 monospace;padding:12px;margin:0;max-width:70vw;white-space:pre-wrap'; document.body.appendChild(d);
  C.renderer.setAnimationLoop(null);   // la GPU es toda del horno
  di('horno listo'); if (RAPIDO.get('horno') === 'auto') todo((RAPIDO.get('horas') || Object.keys(C.LOOKS).join()).split(',')).catch(e => { di('ERROR', e.message); console.error(e); });
}
