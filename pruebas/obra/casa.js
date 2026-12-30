// Basado en flat-to-3d/04-build-time-lapse de Sam Aing (MIT), ver LICENSE-flat-to-3d.txt (el motor de partes).
// VERSIÓN DE PRUEBAS. El bloque declarativo se copió de pruebas/index.html el 2026-12-29 (de floor([[0, 0] hasta antes de «puerta del acceso»).
// Difiere solo en: sin las líneas del cargador, sin la alacena (muros ligeros en diagonal: detalles.js), sin la cubierta (detalles.js la pone capa por capa),
// losa de la caseta de 25 cm, tragaluces como partes con semana y esquinas que son solo aplanado (el cuadro lo cuela el castillo).
// Motor: los grupos fachPB/fachPA/fachT dan partes k 'fachada' (world.js las reparte por material); la puerta de la calle y el portón van en extras().
// Si cambia la casa en pruebas/index.html, portar aquí el mismo cambio.
//
// Aquí el bloque corre contra OTRA implementación de wall(), slab(), floor(), box() y rect(): no crean mallas de three.js
// sino "partes" ({ b:[x0,y0,z0,x1,y1,z1] en mundo, m, k, lvl }) que world.js reparte en semanas, como houseParts() de la referencia.
// Se omitió la línea 604 (paperFloor de ±420 m), las líneas `await LDstep(...)` del cargador (solo index) y las hojas de puertas y portones de index.html (aquí van sin hojas: la cámara pasa).

export const CX = 6.245, CZ = 9.965;                          // misma P() que index.html línea 205
const W2 = (x, y) => [x - CX, y - CZ];                        // plano (x, y) -> mundo [x, z]

// ---- fichas para que el bloque corra sin cambios
// los grupos que el bloque crea con new THREE.Group() se nombran por orden de creación: paIn, up3, perg y los tres de la fachada
const NOMBRES = ['paIn', 'up3', 'perg', 'fachPB', 'fachPA', 'fachT'];
class Grp { constructor(n) { this.n = n || NOMBRES.shift(); } add() {} }
const THREE = { Group: Grp };
const scene = new Grp('scene'), up1 = new Grp('up1'), up2 = new Grp('up2'), riseGrp = new Grp('riseGrp');
const MAT = {
  wall: 'plaster', fence: 'block', fenceL: 'block', woodClad: 'walnut', tile: 'oak', paver: 'travertine',
  conc: 'conc', grass: 'grass', frame: 'steel', wood: 'teak', casing: 'white',
  plasterW: 'plaster', grayPanel: 'grayPanel', fluted: 'fluted', woodSoffit: 'woodSoffit', stoneLight: 'travertine',
  black: 'dark', dark: 'dark', led: 'led', pebble: 'gravel', grafito: 'grafito', portonIn: 'portonIn',
};
const mat = new Proxy(MAT, { get: (t, k) => { if (!(k in t)) throw new Error('casa.js: mat.' + String(k) + ' sin equivalente'); return t[k]; } });
const M = () => 'stairSteel';                                 // el acero de los peldaños (k 'stair')

const parts = [];
export const WALLS = [];                                      // registro de muros para block.js (obra gruesa): ver wall()
export const footWalls = [];
export const DOORS = [];                                      // vanos con hoja (detalles.js las cuelga): { a, b (plano), base, o0, o1, type, hd, ang }                                  // muros de planta baja con cimiento: { a:[x,z], b:[x,z], t }
export const LV = [3.00, 6.25];                                    // alturas absolutas donde se corta cada caja (ninguna cruza niveles)
const lvlOfY = (y) => (y < LV[0] ? 0 : y < LV[1] ? 1 : 2);

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];   // igual que index.html línea 515

function put(b, m, k, extra = {}) {
  if (b[3] - b[0] < 1e-4 || b[4] - b[1] < 1e-4 || b[5] - b[2] < 1e-4) return null;
  const p = { t: 'box', b, m, k, lvl: lvlOfY((b[1] + b[4]) / 2), ...extra };
  parts.push(p); return p;
}
// una caja cortada en las alturas de nivel
function putCut(b, m, k, extra) {
  const ys = [b[1], ...LV.filter((y) => y > b[1] + 1e-6 && y < b[4] - 1e-6), b[4]];
  for (let i = 0; i < ys.length - 1; i++) put([b[0], ys[i], b[2], b[3], ys[i + 1], b[5]], m, k, extra);
}

// recorte de huecos de la referencia (world.js 486–499): a0..a1 a lo largo, b0..b1 en altura
const carve = (a0, a1, b0, b1, holes) => {
  const cuts = [...new Set([a0, a1, ...holes.flatMap((h) => [h[0], h[1]])].filter((v) => v >= a0 && v <= a1))].sort((p, q) => p - q);
  const out = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const p0 = cuts[i], p1 = cuts[i + 1], mid = (p0 + p1) / 2;
    const hs = holes.filter((h) => h[0] < mid && h[1] > mid).map((h) => [h[2], h[3]]).sort((p, q) => p[0] - q[0]);
    let y = b0;
    for (const [q0, q1] of hs) { if (q0 > y) out.push([p0, p1, y, q0]); y = Math.max(y, q1); }
    if (y < b1) out.push([p0, p1, y, b1]);
  }
  return out;
};

function floor(pts, m, y = 0, parent = scene, holes = []) {
  const p = { t: 'floor', pts: pts.map((q) => W2(...q)), holes: holes.map((h) => h.map((q) => W2(...q))), m, y, lvl: y < 2.5 ? 0 : y < 5.3 ? 1 : 2 };
  parts.push(p); return p;
}
function slab(outer, holes, y, d, m, parent) {
  const p = { t: 'slab', outer: outer.map((q) => W2(...q)), holes: holes.map((h) => h.map((q) => W2(...q))), y, d, m, k: 'slab', lvl: y < 4 ? 1 : y < 6.5 ? 2 : 3 };
  parts.push(p); return p;
}
// devuelve el objeto de la parte: si el bloque le pone visible = false se descarta (casaParts lo filtra)
function box(w, h, d, px, py, yb, m, parent = riseGrp, ry = 0) {
  const [x, z] = W2(px, py);
  const b = [x - w / 2, yb, z - d / 2, x + w / 2, yb + h, z + d / 2];
  let k = 'struct', mm = m;
  if (parent.n && parent.n.startsWith('fach')) k = 'fachada';
  else if (m === 'stairSteel') { k = 'stair'; mm = 'steel'; }
  else if (parent.n === 'perg') k = 'pergola';
  else if (parent.n === 'up2' && m === 'steel') k = 'columna';
  else if (m === 'led') k = 'fachada';
  return put(b, mm, k, { st: parent.n === 'paIn' ? 2 : 1 }) || {};
}

// vidrio con cancelería, como glazing() de index.html líneas 576–584: parteluces ≤1.5 m de 5 cm, travesaños y vidrio de 2 cm
function glazing(ax, c, t, u0, u1, y0, y1, transom) {
  const w = u1 - u0, dp = Math.max(0.05, t * 0.55);
  const bx = (a0, a1, q0, q1, dd, m, k) => (ax === 0 ? put([a0, q0, c - dd / 2, a1, q1, c + dd / 2], m, k) : put([c - dd / 2, q0, a0, c + dd / 2, q1, a1], m, k));
  bx(u0, u1, y0, y1, 0.02, 'glass', 'glass');
  const n = Math.max(1, Math.ceil(w / 1.5));
  for (let i = 0; i <= n; i++) { const x = u0 + w * i / n; bx(x - 0.025, x + 0.025, y0, y1, dp, 'steel', 'frame'); }
  bx(u0, u1, y0, y0 + 0.05, dp, 'steel', 'frame'); bx(u0, u1, y1 - 0.05, y1, dp, 'steel', 'frame');
  if (transom && transom < y1) bx(u0, u1, transom - 0.025, transom + 0.025, dp, 'steel', 'frame');
}
// puertas: solo jambas y cabezal (como door() de index.html 571–573), sin hojas
function doorFrame(ax, c, t, u0, u1, hd, type, y0) {
  const dd = t + 0.02, m = type === 'main' || type === 'mainI' || type === 'ext' ? 'steel' : 'white';
  const bx = (a0, a1, q0, q1) => (ax === 0 ? put([a0, q0, c - dd / 2, a1, q1, c + dd / 2], m, 'dframe') : put([c - dd / 2, q0, a0, c + dd / 2, q1, a1], m, 'dframe'));
  bx(u0, u0 + 0.04, y0, y0 + hd); bx(u1 - 0.04, u1, y0, y0 + hd); bx(u0, u1, y0 + hd - 0.04, y0 + hd);
}

const HOJA = new Set(['door', 'doorR', 'main', 'mainI', 'ext']);
/* muro: a,b en plano; open = [[ini, fin, tipo, antepecho, dintel, giro, abierta]] medidos desde a (el sentido puede ser negativo) */
function wall(a, b, o = {}) {
  const { h = 3.00, t = 0.15, base = 0, open = [], m = mat.wall, transom, parent } = o;
  const A = W2(...a), B = W2(...b);
  const ax = Math.abs(B[0] - A[0]) >= Math.abs(B[1] - A[1]) ? 0 : 1;   // 0: corre en x, 1: corre en z
  const c = A[1 - ax], sg = Math.sign(B[ax] - A[ax]) || 1, lo = Math.min(A[ax], B[ax]), hi = Math.max(A[ax], B[ax]);
  const abs = (o_) => A[ax] + sg * o_;
  const barda = m === 'block' || (base === 0 && a[1] === 19.93 && b[1] === 19.93);
  const holes = [], ops = [];
  for (const [o0, o1, type, sill = 0, head, , ang = 0, eje] of open) {
    const hd = head ?? (type === 'glass' ? h : type === 'window' ? 2.3 : 2.2);
    const u0 = Math.min(abs(o0), abs(o1)), u1 = Math.max(abs(o0), abs(o1));
    holes.push([u0, u1, base + sill, base + hd]); ops.push({ u0, u1, type, sill, hd });
    if (HOJA.has(type)) DOORS.push({ a, b, base, o0, o1, type, hd, ang, eje });
  }
  // registro para block.js: los muros con block (t >= 0.115) se parten en bandas y se levantan hilada por hilada.
  // nob: el faldón de la cochera (y = 19.93, base > 1.5) es la trabe T2, no lleva block.
  const wid = WALLS.length, nob = base > 1.5 && a[1] === 19.93 && b[1] === 19.93;
  const bl = !nob && t >= 0.115 && (m === 'plaster' || m === 'block' || m === 'walnut') && hi - lo >= 0.25 && h >= 0.3;
  WALLS.push({ wid, a: A, b: B, ax, c, lo, hi, base, h, t, m, holes: holes.map((q) => [...q]), barda, bl, nob, par: (parent && parent.n) || 'scene' });
  for (const [p0, p1, q0, q1] of carve(lo, hi, base, base + h, holes)) {
    const bb = ax === 0 ? [p0, q0, c - t / 2, p1, q1, c + t / 2] : [c - t / 2, q0, p0, c + t / 2, q1, p1];
    putCut(bb, m, nob ? 'trabe' : barda ? 'barda' : 'struct', nob ? { tr: 'T2' } : bl ? { wid } : {});
  }
  for (const { u0, u1, type, sill, hd } of ops) {
    if (type === 'window' || type === 'glass') glazing(ax, c, t, u0, u1, base + sill, base + hd, transom);
    else if (HOJA.has(type)) doorFrame(ax, c, t, u0, u1, hd, type, base);
  }
  if (base === 0 && (h > 1.5 || barda)) footWalls.push({ a: A, b: B, t, barda });
  return {};
}

// ================================================================ inicio del bloque copiado
floor([[0, 0], [9.03, 0], [9.03, 4.25], [1.43, 4.25], [1.43, 17.31], [0, 17.31]], mat.grass, 0.0);
floor([[1.43, 4.25], [9.03, 4.25], [9.03, 0], [12.49, 0], [12.49, 13.86], [5.79, 13.86], [5.79, 17.31], [1.43, 17.31]], mat.tile, 0.005);
floor(rect(5.79, 13.86, 12.49, 19.93), mat.conc, 0.004);
floor(rect(0, 17.31, 5.79, 19.93), mat.grass, 0.0);

/* ---------- alturas (N.P.T. del plano) ---------- */
const H1 = 3.00, F1 = 3.25, H2 = 3.00, F2 = 6.50, F3 = 9.20, LOSA = .25, BARDA = 3.00;   // todo a 3.00 de piso a techo, y las bardas también; la caseta de la azotea, 2.70 (pedido del usuario, 30 dic 2026). Si cambia, ver SECO, sol/analisis.js, tools/horno.js y obra/casa.js

/* ---------- planta baja: muros (leídos del plano ARQ-01) ---------- */
const EXT = .2, PB = { h: H1 };
// envolvente
wall([1.43, 4.25], [1.43, 8.26], { h: F2 - LOSA, t: EXT });
wall([1.43, 8.26], [1.43, 17.31], { h: H1, t: EXT, open: [[.69, 1.59, 'window', .9, 2.2], [3.32, 5.23, 'window', .9, 2.2], [7.79, 8.685, 'window', 1.7, 2.2, , , , [-1, 9]]] });   // comedor, estudio y, alta, la regadera del baño del estudio
// fachada de la sala al jardín: el ventanal llega solo hasta la altura libre de planta baja (H1) y arriba, en la doble altura, es muro con cuatro ventanas chicas de .90 × .90 (de 3.60 a 4.50 m) centradas en los cuatro claros de la carpintería de abajo
wall([1.43, 4.25], [7.56, 4.25], { h: H1, t: EXT, cap: false, open: [[0.07, 6.06, 'glass', 0]] });                              // ventanal de planta baja
wall([1.43, 4.25], [7.56, 4.25], { h: F2 - LOSA - H1, base: H1, t: EXT, open: [.82, 2.31, 3.81, 5.31].map(c => [c - .45, c + .45, 'window', 1.05, 1.95]) });   // muro con ventanas chicas
wall([7.56, 4.25], [9.03, 4.25], { h: H1, t: EXT, open: [[.2, 1.27, 'window', 1.55, 2.2]] });   // ventana alta y horizontal de la cocina: nunca hasta el piso (aquí hubo un vidrio fijo que parecía puerta)
// el muro alto va a plomo con el ventanal de abajo (pedido del usuario, 28 dic 2026): sin alero ni repisa
wall([9.03, 0], [9.03, 2.63], { h: H1, t: EXT, open: [[0.15, 1.0, 'ext', 0, 2.2, -1, 1.45]] });                                  // puerta jardín-lavado
wall([9.03, 4.25], [9.03, 2.63], { h: H1, t: EXT, open: [[0.67, 1.59, 'ext', 0, 2.2, 1, Math.PI / 2, [.09, -.13, 1]]] });   // puerta cocina-jardín: abre al jardín, bisagra en y 3.58, y la hoja abierta descansa junto al muro ciego (herraje de proyección: el eje sale del muro)
wall([9.03, 0], [12.49, 0], { h: H1, t: EXT });
wall([12.49, 0], [12.49, 13.86], { h: H1, t: EXT });
wall([12.49, 13.86], [12.49, 19.93], { h: H1, t: EXT, m: mat.fence });
wall([6.97, 13.86], [12.49, 13.86], { h: H1, t: EXT, open: [[2.54, 2.85, 'window', 1.6, 2.2], [4.63, 5.28, 'doorR', 0, 2.2, -1, -1.45]] });  // ventila del medio baño, herramientas
wall([1.43, 17.31], [5.79, 17.31], { h: H1, t: EXT, open: [[2.3, 3.3, 'window', 1.7, 2.2, , , , [-1, 2.66]]] });
wall([5.79, 10.92], [5.79, 13.86], { h: H1, t: EXT, open: [[0.03, 1.04, 'door', 0, 2.2, 1, -1.45]] });                            // oficina desde vestíbulo
wall([5.79, 13.86], [5.79, 17.31], { h: H1, t: EXT, m: mat.woodClad });            // acceso independiente oficina
wall([5.79, 13.86], [6.97, 13.86], { h: H1, t: EXT, open: [[0.11, 1.15, 'mainI', 0, 2.35, 1, 1.38]] });                              // puerta principal: abre hacia el vestíbulo y a la izquierda (vista desde afuera); la hoja descansa junto al muro del estudio
// interiores
wall([1.43, 10.92], [5.79, 10.92], PB);
wall([4.42, 10.92], [4.42, 11.59], PB);
wall([1.43, 15.71], [5.79, 15.71], { ...PB, open: [[3.45, 4.28, 'doorR', 0, 2.2, 1, 1.45]] });
wall([9.03, 2.55], [12.49, 2.55], { ...PB, open: [[0.1, 1.04, 'door', 0, 2.2, -1, 1.45]] });
wall([9.03, 9.5], [12.49, 9.5], { ...PB, t: .12 });   // cubo de la escalera
// alacena en esquina: muros ligeros con la puerta en diagonal, en detalles.js
wall([9.03, 11.82], [12.49, 11.82], PB);   // ciego: sin vidrio hacia la escalera (pedido del usuario, 28 dic 2026)
wall([9.03, 11.82], [9.03, 13.86], { ...PB, open: [[0.03, 0.86, 'door', 0, 2.2, -1, 1.45]] });
wall([10.82, 11.82], [10.82, 13.86], PB);
// bardas de colindancia
wall([0, 0], [0, 19.93], { h: BARDA, t: .15, m: mat.fenceL });
wall([0, 0], [9.03, 0], { h: BARDA, t: .15, m: mat.fence });
// barda al pie del terreno (3.00, aplanado blanco liso; pasa completa por encima de la puerta): la puerta de la calle va en medio y da al patio frontal; a su izquierda, la persiana de la basura. La cochera cierra de lado a lado con el portón
wall([0, 19.93], [5.85, 19.93], { h: BARDA, t: .2, m: mat.plasterW, open: [[1.14, 2.22, 'persiana', .08, 1.35], [2.40, 3.46, 'open', 0, 2.40]] });
wall([5.85, 19.93], [12.49, 19.93], { base: 2.40, h: H1 - 2.40, t: .2, m: mat.plasterW });

/* escalera en U: rampas de 1.00 casi juntas (ojo de 17 cm; en ARQ-01 eran de 1.13 con ojo de 1.08), huella .28, descanso desde x 11.23; 18 peraltes (9 + 9). Sube por el sur y regresa por el norte */
const escalera = (y0, alto, parent) => {
  const rh = alto / 18, hu = .28, XD = 11.23, st = M({ color: 0x3a3b3e, roughness: .4, metalness: .55 });   // acero sin poché: en planta se lee como escalera, no como muro
  for (let i = 0; i < 8; i++) box(hu + .02, .06, .99, XD - hu * (7.5 - i), 11.22, y0 + (i + 1) * rh - .06, st, parent);
  box(1.16, .16, 2.16, 11.81, 10.64, y0 + 9 * rh - .16, st, parent);
  for (let j = 0; j < 8; j++) box(hu + .02, .06, .99, XD - hu * (j + .5), 10.06, y0 + (10 + j) * rh - .06, st, parent);
};
escalera(0, F1, scene);

/* ---------- losa N.P.T. 3.25 y planta alta (envolvente) ---------- */
const DUCTO = rect(11.97, 11.9, 12.39, 13.8);   // ducto de instalaciones junto al eje G (ARQ-03/04)
// el canto de la losa llega al paño exterior del muro (10 cm afuera del eje)
slab([[1.43, 8.26], [7.56, 8.26], [7.56, 4.15], [7.485, 4.15], [7.485, -0.10], [12.59, -0.10], [12.59, 20.03], [5.69, 20.03], [5.69, 18.31], [1.33, 18.31], [1.33, 8.26]],
  [rect(9.1, 9.56, 12.39, 11.72), DUCTO], H1, LOSA, mat.wall, up1);
box(.42, .05, 1.9, 12.18, 12.85, H1, mat.wall, up1);   // tapa del ducto en el plafón de planta baja
// envolvente de planta alta según ARQ-02: el bloque de la recámara 3 arranca en el eje D" (7.56)
const UP = { base: F1, h: H2, t: EXT, parent: up1, cap: false };
wall([7.56, 0], [7.56, 5.25], { ...UP, t: .15, open: [[.55, 3.25, 'window', .45, 2.2]] });   // ventana con banca al jardín
wall([7.56, 5.25], [7.56, 8.11], { ...UP, h: 1.0, t: .04, open: [[0, 2.86, 'glass', 0, 1.0]] });   // galería sobre la doble altura
wall([7.56, 8.11], [7.56, 8.26], { ...UP, t: .15 });
wall([7.56, 0], [12.49, 0], UP); wall([12.49, 0], [12.49, 19.93], UP);
wall([12.49, 19.93], [5.79, 19.93], { ...UP, m: mat.plasterW, open: [[1.59, 5.19, 'window', .45, 2.35]] });   // una ventana de 3.60 × 1.90 (6.8 m²; antes 6.25 m de cristal de piso a techo: caro y más que el de la sala)
wall([5.79, 19.93], [5.79, 18.21], { ...UP, m: mat.plasterW });
wall([5.79, 18.21], [1.43, 18.21], { ...UP, open: [[1.4, 4.14, 'window', 1.0, 2.2]] });   // ventana del baño máster
wall([1.43, 18.21], [1.43, 8.26], { ...UP, });   // colindancia: en planta alta no se abren ventanas a los costados
wall([1.43, 8.26], [7.56, 8.26], { ...UP, h: 1.0, t: .04, open: [[0, 6.13, 'glass', 0, 1.0]] });   // barandal al vacío

/* ---------- planta alta: muros interiores, puertas, pisos y escalera a la terraza (ARQ-02) ---------- */
const paIn = new THREE.Group(); up1.add(paIn);          // interiores de planta alta: solo se dibujan cuando hacen falta
const PAI = { base: F1, h: H2, t: .12, parent: paIn, cap: false };
wall([1.43, 11.80], [12.49, 11.80], { ...PAI, open: [[3.27, 4.17, 'doorR', 0, 2.2, 1, 1.45], [6.72, 7.72, 'door', 0, 2.35, 1, -1.45]] });
wall([5.79, 11.80], [5.79, 18.21], { ...PAI, open: [[3.95, 4.8, 'door', 0, 2.2, 1, -1.45]] });
wall([1.43, 15.60], [5.79, 15.60], PAI);
wall([8.05, 11.80], [8.05, 16.70], { ...PAI, open: [[3.95, 4.8, 'open', 0, 2.35]] });
wall([5.79, 16.70], [8.05, 16.70], PAI);
wall([11.94, 11.80], [11.94, 16.20], { ...PAI, t: .1 }); wall([11.94, 16.20], [12.49, 16.20], PAI);
wall([7.56, 5.23], [12.49, 5.23], { ...PAI, open: [[.18, 1.08, 'door', 0, 2.2, 1, 1.45]] });
wall([8.80, 5.23], [8.80, 8.23], { ...PAI, open: [[1.97, 2.77, 'doorR', 0, 2.2, 1, -1.45]] });
wall([8.80, 8.23], [12.49, 8.23], PAI);
wall([9.1, 9.5], [12.49, 9.5], PAI);   // cubo de la escalera
wall([9.1, 8.23], [9.1, 9.5], { ...PAI, open: [[.35, 1.15, 'doorR', 0, 2.2, 1, -1.45]] });   // cuarto de blancos y guardado
escalera(F1, F2 - F1, paIn);   // a la azotea: mismo trazo, una planta más arriba
{
  const pf = (pts, m) => floor(pts, m, F1 + .006, paIn);
  pf([[1.43, 8.26], [12.49, 8.26], [12.49, 9.56], [9.1, 9.56], [9.1, 11.8], [1.43, 11.8]], mat.tile); pf(rect(7.56, 0, 12.49, 8.26), mat.tile); pf(rect(1.43, 11.8, 5.79, 18.21), mat.tile); pf(rect(5.79, 11.8, 12.49, 19.93), mat.tile);
}

/* ---------- losa N.P.T. 6.50: azotea libre con tragaluces ----------
   Sin tercer nivel (pedido del usuario): aquí irán después paneles solares, tinaco e instalaciones. Los tragaluces se quedan pegados a lo que
   alumbran para dejar libre la losa. [x0, y0, x1, y1] del hueco; todos con vidrio doble de control solar, y abren los de baños y recámara */
const TRAGALUZ = { recamara2: [2.25, 12.75, 3.75, 13.65], salaTV: [4.2, 8.75, 5.3, 9.55], vestidor: [6.72, 12.5, 7.12, 15.1], banoCompartido: [9.3, 5.8, 10.7, 6.4], regadera: [11.45, 5.7, 12.15, 6.7], recamara3: [8.5, .5, 10.1, 1.3] };
const HUECOS = Object.values(TRAGALUZ);
slab([[1.33, 4.15], [7.485, 4.15], [7.485, -0.10], [12.59, -0.10], [12.59, 20.69], [4.79, 20.69], [4.79, 18.31], [1.33, 18.31]],
  [...HUECOS.map(q => rect(...q)), DUCTO, rect(9.1, 9.56, 12.39, 11.72)], F2 - LOSA, LOSA, mat.wall, up2);
const up3 = new THREE.Group(); up2.add(up3); const perg = new THREE.Group(); up2.add(perg);   // vacíos: aquí iban la azotea y la pérgola del tercer nivel
const PAR = { base: F2, h: .5, t: .15, parent: up2, cap: false, m: mat.plasterW };   // pretil de 50 cm en todo el contorno
[[[1.43, 4.25], [7.56, 4.25]], [[7.56, 4.25], [7.56, 0]], [[7.56, 0], [12.49, 0]], [[12.49, 0], [12.49, 20.63]], [[12.49, 20.63], [4.79, 20.63]], [[4.79, 20.63], [4.79, 18.21]], [[4.79, 18.21], [1.43, 18.21]], [[1.43, 18.21], [1.43, 4.25]]].forEach(([a, b]) => wall(a, b, PAR));
{ const MU = { base: F2, h: .5, t: .08, parent: up2, cap: false };   // murete del ducto
  wall([11.89, 11.86], [12.41, 11.86], MU); wall([11.89, 13.84], [12.41, 13.84], MU); wall([11.93, 11.90], [11.93, 13.80], MU); }
// tragaluz: brocal de 30 cm con marco negro y vidrio encima
const brocal = ([x0, y0, x1, y1], F) => { const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2, w = x1 - x0, d = y1 - y0, g = .1, T = { wk: () => 27.0 };
  for (const y of [y0 - g / 2, y1 + g / 2]) { box(w + 2 * g, .28, g, xm, y, F - .02, mat.wall, up2); Object.assign(box(w + 2 * g + .02, .05, g + .02, xm, y, F + .26, mat.frame, up2), T); }
  for (const x of [x0 - g / 2, x1 + g / 2]) { box(g, .28, d, x, ym, F - .02, mat.wall, up2); Object.assign(box(g + .02, .05, d - .02, x, ym, F + .26, mat.frame, up2), T); }
  Object.assign(box(w - .01, .02, d - .01, xm, ym, F + .275, 'glass', up2), { k: 'domo', wk: () => 27.3, fall: [.5, .36] }); };
HUECOS.forEach(q => brocal(q, F2));
// caseta: la escalera sale a la azotea bajo techo. Puerta de vidrio, ventana hacia la propia azotea (jardín) y tragaluz: por ahí baja la luz a los tres pisos
const HC = 2.70, CAS = { base: F2, h: HC, t: .12, parent: up2, cap: false }, DOMO = [9.7, 10.1, 11.9, 11.2];
wall([7.85, 11.8], [7.85, 9.5], { ...CAS, m: mat.plasterW, open: [[1.2, 2.1, 'ext', 0, 2.1, -1, 1.45, [0, 0, 1]]] });
wall([7.85, 9.5], [12.49, 9.5], { ...CAS, m: mat.plasterW, open: [[1.75, 4.15, 'window', .95, 2.05]] });
wall([7.85, 11.8], [12.49, 11.8], { ...CAS, m: mat.plasterW }); wall([12.49, 9.5], [12.49, 11.8], { ...CAS, t: EXT, m: mat.plasterW });
wall([9.1, 10.66], [9.1, 11.74], { ...CAS, h: 1.0, t: .04, open: [[0, 1.08, 'glass', 0, 1.0]] });   // barandal en la orilla del hueco
floor(rect(7.91, 9.56, 9.1, 11.74), mat.tile, F2 + .006, up2);
slab(rect(7.69, 9.34, 12.59, 11.96), [rect(...DOMO)], F2 + HC, LOSA, mat.wall, up2); brocal(DOMO, F2 + HC + LOSA);
[8.45, 9.3].forEach(x => box(.07, .008, .07, x, 10.65, F2 + HC - .008, mat.led, up2));

/* ---------- esquinas: los muros terminan en los ejes, así que en cada esquina saliente faltaba el cuadro exterior (medio espesor × medio espesor) ---------- */
{
  // el cuadro lo cuela el castillo (block.js); aquí solo va su aplanado (wid -1) y su lugar en el dibujo
  const esq = (o, ...L) => L.forEach(([x, y, sx, sy, ax = o.t / 2, ay = ax]) => { if (o.m === 'block' || o.m === 'fence') return; const [xa, za] = W2(Math.min(x, x + sx * ax), Math.min(y, y + sy * ay)), b0 = o.base || 0, w = b0 < 1 ? 8 : b0 < 4 ? 14.8 : 22; putCut([xa, b0, za, xa + ax, b0 + o.h, za + ay], o.m || mat.wall, 'struct', { wid: -1, wk: () => w }); });
  const W = { h: H1, t: EXT };
  esq({ ...W, h: F2 - LOSA }, [1.43, 4.25, -1, -1]);
  esq(W, [1.43, 17.31, -1, 1], [9.03, 0, -1, -1], [12.49, 0, 1, -1], [9.03, 4.25, 1, 1], [5.79, 10.92, 1, -1, .1, .075]);
  esq({ ...W, m: mat.woodClad }, [5.79, 17.31, 1, 1]); esq({ ...W, m: mat.fence }, [12.49, 19.93, 1, 1]);
  esq({ ...PB, t: .15 }, [9.03, 11.82, -1, -1]);
  esq({ h: BARDA, t: .15, m: mat.fenceL }, [0, 0, -1, -1]); esq({ h: BARDA, t: .15, m: mat.plasterW }, [0, 19.93, -1, 1, .075, .1]);
  esq(UP, [7.56, 0, -1, -1, .075, .1], [12.49, 0, 1, -1], [1.43, 18.21, -1, 1]);
  esq({ ...CAS, m: mat.plasterW }, [7.85, 9.5, -1, -1], [7.85, 11.8, -1, 1], [12.49, 9.5, 1, -1, .1, .06], [12.49, 11.8, 1, 1, .1, .06]);
  esq({ ...UP, m: mat.plasterW }, [12.49, 19.93, 1, 1], [5.79, 19.93, -1, 1]);
  esq(PAI, [9.1, 9.5, -1, 1], [8.80, 8.23, -1, 1], [8.05, 16.70, 1, 1], [11.94, 16.20, -1, 1]);
  esq(PAR, [7.56, 0, -1, -1], [12.49, 0, 1, -1], [1.43, 4.25, -1, -1], [1.43, 18.21, -1, 1], [12.49, 20.63, 1, 1], [4.79, 20.63, -1, 1]);
}

/* ---------- fachada ---------- */
// fachada moderna: volúmenes blancos lisos, lambrín grafito acanalado, losa volada con plafón de madera y spots, puerta pivotante de madera, balcón con jardinera, caja blanca sobre la cochera abierta
const fachPB = new THREE.Group(); scene.add(fachPB);
const fachPA = new THREE.Group(); up1.add(fachPA);
const fachT = new THREE.Group(); up2.add(fachT);
{
  const YF = 18.33, YB = 17.43, D = .04;   // forro del paño 18.21 (cara 18.31)
  // ---- planta baja (fachPB)
  box(2.40, H1, D, 2.53, YB, 0, mat.plasterW, fachPB);            // volumen blanco x 1.33–3.73
  box(1.00, 1.70, D, 4.23, YB, 0, mat.plasterW, fachPB);            // bajo la ventana 3.73–4.73
  box(1.00, H1 - 2.2, D, 4.23, YB, 2.20, mat.plasterW, fachPB);
  box(.06, H1, D, 4.76, YB, 0, mat.plasterW, fachPB);
  box(.90, H1, D, 5.24, YB, 0, mat.grayPanel, fachPB);            // remetido gris 4.79–5.69
  box(.07, H1 - .3, .004, 1.49, 17.452, .30, mat.frame, fachPB);       // ranura: canal oscuro
  box(.035, H1 - .3, .01, 1.49, 17.455, .30, mat.led, fachPB);         //          y tira LED
  box(1.06, H1, .16, 5.32, 20.03, 0, mat.fluted, fachPB);         // lambrín grafito (y 19.95–20.11)
  for (let i = 0; i < 21; i++) box(.03, H1, .04, 4.815 + i * .05, 20.13, 0, mat.fluted, fachPB);   // estrías
  box(.10, H1 - .02, .30, 5.84, 19.72, 0, mat.fluted, fachPB);          // guía del portón
  [2.409, 3.451].forEach(x => box(.018, 2.40, .16, x, 19.93, 0, mat.frame, fachPB)); box(1.06, .02, .16, 2.93, 19.93, 2.38, mat.frame, fachPB); box(.94, .006, .015, 2.93, 19.988, 2.374, mat.led, fachPB);   // marco delgado de la puerta de la calle, remetido dentro del vano, con su línea de luz
  // persiana de la basura, del lado de la calle, y nicho del medidor de CFE
  [[1.14, 2.22, 1.35, 2]].forEach(([a, b, h, n]) => { const u = (b - a) / n; for (let k = 0; k < n; k++) { const x = a + u * (k + .5); [-1, 1].forEach(s => box(.035, h - .1, .05, x + s * (u / 2 - .022), 19.99, .09, mat.frame, fachPB)); [.09, h - .045].forEach(z => box(u - .08, .035, .05, x, 19.99, z, mat.frame, fachPB)); for (let z = .14; z < h - .07; z += .068) box(u - .078, .05, .02, x, 19.99, z, mat.fluted, fachPB); } });
  box(.30, .46, .02, .62, 20.035, 1.42, mat.frame, fachPB); box(.24, .40, .07, .62, 20.07, 1.45, mat.conc, fachPB);
  box(4.34, .02, .87, 3.51, 17.87, H1 - .02, mat.woodSoffit, fachPB);   // la planta alta vuela 90 cm sobre el patio frontal: plafón de madera
  [2.0, 3.5, 5.0].forEach(x => box(.07, .008, .07, x, 17.9, H1 - .028, mat.led, fachPB));

  box(1.0, .02, 5.96, 6.39, 16.85, H1 - .02, mat.woodSoffit, fachPB);   // plafón de madera: marca el camino a la puerta principal
  [15.0, 16.6, 18.2].forEach(y => box(.07, .008, .07, 6.39, y, H1 - .028, mat.led, fachPB));
  box(.03, .03, 4.10, 5.92, 16.10, .005, mat.led, fachPB);          // LED rasante al pie del muro de madera
  // fondo de la cochera: travertino de la puerta principal a la de herramientas (x 11.60–12.25)
  box(2.51, H1, .03, 8.255, 13.975, 0, mat.stoneLight, fachPB);   // hueco de la ventila del medio baño en x 9.51–9.82
  box(1.78, H1, .03, 10.71, 13.975, 0, mat.stoneLight, fachPB);
  box(.31, 1.60, .03, 9.665, 13.975, 0, mat.stoneLight, fachPB);
  box(.31, H1 - 2.2, .03, 9.665, 13.975, 2.20, mat.stoneLight, fachPB);
  box(.14, H1, .03, 12.32, 13.975, 0, mat.stoneLight, fachPB);
  box(.65, H1 - 2.22, .03, 11.925, 13.975, 2.22, mat.stoneLight, fachPB);
  box(5.30, .02, .03, 9.74, 14.01, H1 - .05, mat.led, fachPB);          // LED rasante del muro de fondo
  // exterior: cochera, pasto y losas de paso
  box(6.65, .03, 1.60, 9.175, 20.73, -.02, mat.conc, fachPB);
  box(5.70, .02, 1.50, 2.85, 20.78, -.015, mat.grass, fachPB);
  box(1.02, .02, 1.60, 2.93, 20.73, .004, mat.paver, fachPB);       // el paso de piedra empieza en la banqueta, frente a la puerta de la calle
  box(.02, .012, 5.55, 6.94, 16.75, .012, mat.led, fachPB);         // línea de luz en el piso: de un lado se camina, del otro van los autos
  // ---- planta alta (fachPA)
  box(.32, 3.25, D, 1.49, YF, H1, mat.plasterW, fachPA);          // 1.33–1.65
  box(.40, 3.25, D, 4.59, YF, H1, mat.plasterW, fachPA);          // 4.39–4.79
  box(2.74, 1.25, D, 3.02, YF, H1, mat.plasterW, fachPA);         // bajo la ventana del baño máster
  box(2.74, .80, D, 3.02, YF, 5.45, mat.plasterW, fachPA);
  box(.90, 3.22, D, 5.24, YF, H1, mat.grayPanel, fachPA);
  box(.07, 3.25, .004, 1.49, 18.352, H1, mat.frame, fachPA); box(.035, 3.25, .01, 1.49, 18.355, H1, mat.led, fachPA);
  box(1.06, 3.22, .16, 5.32, 20.03, H1, mat.fluted, fachPA);
  for (let i = 0; i < 21; i++) box(.03, 3.22, .04, 4.815 + i * .05, 20.13, H1, mat.fluted, fachPA);
  box(6.77, 1.25, .45, 9.235, 20.265, 2.40, mat.plasterW, fachPA);   // caja blanca sobre la cochera (y 20.04–20.49)
  box(6.50, .012, .03, 9.235, 20.42, 2.388, mat.led, fachPA);        // plafón iluminado de la caja
  box(5.06, .03, .44, 7.33, 20.26, 6.22, mat.woodSoffit, fachPA);  // plafón del volado: x 4.80–9.86, y 18.80–20.48
  box(.89, .03, 1.72, 5.245, 19.18, 6.22, mat.woodSoffit, fachPA);   //   x 4.80–5.69, y 18.32–18.80
  box(2.73, .03, .44, 11.225, 20.26, 6.22, mat.woodSoffit, fachPA); //   x 9.86–12.59, y 20.04–20.48
  [[5.25, 20.2], [6.45, 20.2], [7.65, 20.2], [8.85, 20.2], [10.35, 20.26], [11.55, 20.26], [5.25, 18.9]]
    .forEach(([x, y]) => box(.07, .008, .07, x, y, 6.212, mat.led, fachPA));   // spots empotrados
  // ---- pretil de la azotea (fachT)
  box(3.46, .75, D, 3.06, YF, 6.25, mat.plasterW, fachT);
  box(.07, .75, .004, 1.49, 18.352, 6.25, mat.frame, fachT); box(.035, .75, .01, 1.49, 18.355, 6.25, mat.led, fachT);
  box(7.82, .32, .22, 8.69, 20.60, 6.18, mat.plasterW, fachT);      // faldón del volado (x 4.78–12.60), delgado para que se vea el plafón de madera
}


// ================================================================ fin del bloque copiado

export { H1, F1, F2, F3, LOSA, DUCTO, TRAGALUZ, DOMO, HC };
export const toW = W2;
export const ESC = rect(9.1, 9.56, 12.39, 11.72);        // hueco de la escalera en las losas 3.25 y 6.50

// ================================================================ estructura de obra (predimensionamiento: trabes peraltadas h ≈ L/10–L/12, trabes planas dentro de la losa bajo muros sin apoyo, columnas ≥ 20 cm)
// Trabes y columnas que block.js dibuja (jaula, cimbra, colado). Coordenadas ya en mundo. ax 0: corre en x (c = z); ax 1: corre en z (c = x).
// kind 'T' peraltada (T1 la dibuja block.js, T2 sale de la caja 'trabe' de arriba); 'TP' plana (solo existe su armado dentro de la losa).
export const TRABES = [];
{
  const tb = (id, kind, ax, c, u0, u1, y0, y1, w, lvl) => {
    const cw = ax === 0 ? c - CZ : c - CX, a = ax === 0 ? u0 - CX : u0 - CZ, b = ax === 0 ? u1 - CX : u1 - CZ;
    TRABES.push({ id, kind, ax, c: cw, u0: Math.min(a, b), u1: Math.max(a, b), y0, y1, w, lvl });
  };
  tb('T1', 'T', 0, 4.25, 1.33, 7.66, 3.00, 3.60, 0.20, 1);   // sobre el ventanal: claro 6.13 con muro y losa 6.50 encima, 20 × 60
  tb('T2', 'T', 0, 19.93, 5.65, 12.59, 2.40, 3.25, 0.20, 1);   // dintel del portón, claro 6.5: monolítica con la losa 3.25, la jaula sube dentro de ella
  tb('TP-a', 'TP', 1, 7.56, -0.10, 8.26, 3.00, 3.25, 0.30, 1);
  tb('TP-b', 'TP', 0, 8.26, 1.33, 9.23, 3.00, 3.25, 0.40, 1);   // borde del vacío de doble altura
  tb('TP-c', 'TP', 0, 0, 7.485, 9.03, 3.00, 3.25, 0.30, 1);
  tb('TP-d', 'TP', 1, 9.03, 4.25, 9.50, 3.00, 3.25, 0.40, 1);   // de la cocina al cubo de la escalera: de ella vuela la galería 1.47 m
  tb('TP-e', 'TP', 1, 5.79, 17.31, 20.03, 3.00, 3.25, 0.30, 1);   // orilla de la losa entre el patio y la cochera
  tb('TP-f1', 'TP', 0, 20.69, 4.79, 12.59, 6.25, 6.50, 0.30, 2);
  tb('TP-f2', 'TP', 1, 4.79, 18.31, 20.69, 6.25, 6.50, 0.30, 2);
  tb('TP-g', 'TP', 0, 4.25, 1.33, 7.56, 6.25, 6.50, 0.30, 2);
  // bordes de hueco: escalera en las dos losas y tragaluces en la 6.50 (rect() da x0,y0 / x1,y0 / x1,y1 / x0,y1)
  const hole = (id, r, y0, y1, lvl, w = 0.25) => {
    const [x0, z0, x1, z1] = [r[0][0], r[0][1], r[2][0], r[2][1]];
    tb(id + 'n', 'TP', 0, z0, x0, x1, y0, y1, w, lvl); tb(id + 's', 'TP', 0, z1, x0, x1, y0, y1, w, lvl);
    tb(id + 'w', 'TP', 1, x0, z0, z1, y0, y1, w, lvl); tb(id + 'e', 'TP', 1, x1, z0, z1, y0, y1, w, lvl);
  };
  hole('ESC1', ESC, 3.00, 3.25, 1); hole('ESC2', ESC, 6.25, 6.50, 2);
  Object.values(TRAGALUZ).forEach((q, i) => hole('TG' + i, rect(...q), 6.25, 6.50, 2, 0.15)); hole('DOMO', rect(...DOMO), 9.20, 9.45, 3, 0.15);
}
// columnas de concreto dentro del espesor del muro: sustituyen al castillo del mismo nodo (radio 0.25).
// segs: un tramo por nivel con altura y semanas [armado, cimbra, colado, descimbra]
const CW0 = [5.9, 6.3, 6.5, 7.0];
export const COLS = [
  { id: 'C1', cx: 1.43 - CX, cz: 4.35 - CZ, wx: 0.20, wz: 0.40, segs: [{ lvl: 0, y0: 0, y1: 2.80, w: CW0 }, { lvl: 1, y0: 3.00, y1: 6.05, w: [13.6, 13.9, 14.1, 14.7] }] },
  { id: 'C2', cx: 7.66 - CX, cz: 4.25 - CZ, wx: 0.40, wz: 0.20, segs: [{ lvl: 0, y0: 0, y1: 2.80, w: CW0 }] },
  { id: 'C4', cx: 5.75 - CX, cz: 19.88 - CZ, wx: 0.20, wz: 0.30, segs: [{ lvl: 0, y0: 0, y1: 2.40, w: CW0 }] },   // dentro del remate acanalado, a un lado del portón
  { id: 'C5', cx: 12.39 - CX, cz: 19.78 - CZ, wx: 0.20, wz: 0.30, segs: [{ lvl: 0, y0: 0, y1: 2.40, w: CW0 }] },
];
// muros de concreto armado de planta alta (vigas de gran peralte): la recámara 3 vuela sobre el jardín sin muro ni columna abajo.
// MC1 (x 7.56, con su ventana) va de C2 a MC2; MC2 (y 0, ciego) se apoya en el muro de PB de x 9.03 a 12.49 y vuela 1.47 m hasta x 7.56, donde recibe a MC1.
// En mundo: ax 0 corre en x (c = z), ax 1 corre en z (c = x). block.js los cuela en vez de levantar block.
export const MUROS_CONC = [
  { id: 'MC1', lvl: 1, ax: 1, c: 7.56 - CX, u0: 0 - CZ, u1: 5.25 - CZ },
  { id: 'MC2', lvl: 1, ax: 0, c: 0 - CZ, u0: 7.56 - CX, u1: 12.49 - CX },
];

// trabes planas automáticas: bajo cada muro de block de planta alta (base 3.25 o 6.50) las partes sin muro debajo llevan una TP dentro de la losa
{
  const near = (a, b) => a.ax === b.ax && Math.abs(a.c - b.c) <= 0.15;
  const cubre = (ivs, lo, hi) => ivs.reduce((n, [a, b]) => n + Math.max(0, Math.min(b, hi) - Math.max(a, lo)), 0);
  let k = 0;
  for (const w of WALLS) {
    const lvl = Math.abs(w.base - F1) < 0.01 ? 1 : Math.abs(w.base - F2) < 0.01 ? 2 : 0;
    if (!lvl || !w.bl || w.h <= 1.5) continue;
    if (MUROS_CONC.some((m) => m.ax === w.ax && Math.abs(m.c - w.c) < 0.02)) continue;
    const abajo = WALLS.filter((v) => v !== w && near(v, w) && (lvl === 1 ? v.base < 0.01 && v.base + v.h >= 2.5 : (Math.abs(v.base - F1) < 0.01 && v.h >= 2.4) || (v.base < 0.01 && v.base + v.h >= 5.3)));
    let libres = [[w.lo, w.hi]];
    for (const v of abajo) libres = libres.flatMap(([a, b]) => (v.hi <= a || v.lo >= b ? [[a, b]] : [[a, Math.min(b, v.lo)], [Math.max(a, v.hi), b]].filter(([x, y]) => y > x)));
    for (const [a, b] of libres) {
      if (b - a < 0.5) continue;
      const ya = lvl === 1 ? 3.00 : 6.25, yb = lvl === 1 ? 3.25 : 6.50;
      const ex = TRABES.filter((t) => t.ax === w.ax && Math.abs(t.c - w.c) <= 0.25);
      if (cubre(ex.map((t) => [t.u0, t.u1]), a, b) >= 0.8 * (b - a)) continue;
      TRABES.push({ id: 'TPa-' + ++k, kind: 'TP', ax: w.ax, c: w.c, u0: Math.max(w.lo, a - 0.15), u1: Math.min(w.hi, b + 0.15), y0: ya, y1: yb, w: 0.30, lvl });
    }
  }
}


// ================================================================ cimentación (cimRuns)
// Frente de obra global: del jardín a la calle y un poco de poniente a oriente (afín: se interpola exacto en un polígono).
const sOfZ = (z) => Math.max(0, Math.min(1, (z + CZ) / 20.69));
export const Fhat = (x, z) => Math.max(0, Math.min(1, (1.2 * sOfZ(z) + 0.35 * ((x + CX) / 12.49)) / 1.55));
// semana local de una corrida: el colado avanza a lo largo del eje (de su extremo más temprano al más tardío)
export function runW(run, x, z) {
  const w = run.Wd, u = run.ax === 0 ? x : z;
  const t = Math.max(0, Math.min(1, ((u - w.u0) * w.dir) / w.len));
  return w.base + w.d * t;
}
const WID = { carga: { pl: 1.0, za: 0.9, co: 0.2 }, int: { pl: 0.8, za: 0.7, co: 0.2 }, barda: { pl: 0.6, za: 0.5, co: 0.15 }, pil: { pl: 0.9, za: 0.8, co: 0.3 }, col: { pl: 1.3, za: 1.2, co: 0.4 } };   // col: medidas base 1.20 (C2 lleva 1.50, ver cimRuns)
const YRG = {
  carga: { pl: [-1.06, -0.995], za: [-1.0, -0.8], co: [-0.81, -0.04] }, int: null,
  barda: { pl: [-0.66, -0.595], za: [-0.60, -0.45], co: [-0.46, -0.02] },
  pil: { pl: [-1.06, -0.995], za: [-1.0, -0.75], co: [-0.76, -0.04] },
  col: { pl: [-1.26, -1.195], za: [-1.20, -0.90], co: [-0.91, -0.04] },   // zapata aislada bajo columna: más honda que las corridas
};
YRG.int = YRG.carga;
const YFONDO = { carga: -1.05, int: -1.05, barda: -0.65, pil: -1.05, col: -1.25 };
const RANK = { carga: 3, int: 2, barda: 1, pil: 0, col: 4 };
const OFFL = { pl: 0.010, za: 0.005, co: 0 };       // lo que sobresale la pieza del paño exterior en un lindero (escalonado: nada en el mismo plano)
const FREE = { pl: 0.35, za: 0.30, co: 0.10 };      // extremo libre
const PIECES = ['pl', 'za', 'co'];
// franja transversal [u0, u1] de una pieza
function spanOf(run, p) {
  const w = WID[run.tipo][p];
  if (run.lind && p !== 'co') {
    const o = run.c + run.lind * (run.t / 2 + OFFL[p]);
    return run.lind > 0 ? [o - w, o] : [o, o + w];
  }
  return [run.c - w / 2, run.c + w / 2];
}
// rectángulo de mundo [x0, z0, x1, z1] de una pieza en el intervalo [a, b] de su eje
export function rectOf(run, p, [a, b]) {
  const s = run.sp[p];
  return run.ax === 0 ? [a, s[0], b, s[1]] : [s[0], a, s[1], b];
}
export const ovl = (r, q) => Math.min(r[2], q[2]) - Math.max(r[0], q[0]) > 1e-6 && Math.min(r[3], q[3]) - Math.max(r[1], q[1]) > 1e-6;
export const subtractIv = (list, a, b) => {
  const out = [];
  for (const [x, y] of list) {
    if (b <= x || a >= y) { out.push([x, y]); continue; }
    if (a > x + 1e-6) out.push([x, a]);
    if (b < y - 1e-6) out.push([b, y]);
  }
  return out;
};
let RUNS = null;
export function cimRuns() {
  if (RUNS) return RUNS;
  // 1. agrupar por (eje, línea, tipo) y fusionar intervalos que se tocan
  const groups = new Map();
  for (const w of footWalls) {
    const ax = Math.abs(w.b[0] - w.a[0]) >= Math.abs(w.b[1] - w.a[1]) ? 0 : 1, c = w.a[1 - ax];
    const tipo = w.barda ? 'barda' : w.t >= 0.195 ? 'carga' : 'int';
    const key = [ax, Math.round(c * 100), tipo].join('|');
    if (!groups.has(key)) groups.set(key, { ax, c, tipo, t: 0, ivs: [] });
    const g = groups.get(key); g.t = Math.max(g.t, w.t); g.ivs.push([Math.min(w.a[ax], w.b[ax]), Math.max(w.a[ax], w.b[ax])]);
  }
  const runs = [];
  for (const g of groups.values()) {
    g.ivs.sort((p, q) => p[0] - q[0]);
    const m = [];
    for (const iv of g.ivs) { const l = m[m.length - 1]; if (l && iv[0] <= l[1] + 0.05) l[1] = Math.max(l[1], iv[1]); else m.push([...iv]); }
    for (const [lo, hi] of m) {
      // una barda con muro de planta alta encima (mismo eje, ±0.15, traslape ≥ 50 %) carga: zapata de lindero de carga
      const carga = g.tipo === 'barda' && hi - lo >= 0.40 && WALLS.some((w) => Math.abs(w.base - F1) < 0.01 && w.ax === g.ax && Math.abs(w.c - g.c) <= 0.15 && Math.min(w.hi, hi) - Math.max(w.lo, lo) >= 0.5 * (hi - lo));
      runs.push({ ax: g.ax, c: g.c, t: g.t, tipo: hi - lo < 0.40 ? 'pil' : carga ? 'carga' : g.tipo, lo, hi });
    }
  }
  // fusiona corridas del mismo tipo, eje y línea que se tocan (la barda que pasó a carga se une a la carga contigua)
  for (let i = 0; i < runs.length; i++) for (let j = 0; j < runs.length; j++) {
    const a = runs[i], b = runs[j];
    if (i === j || a.tipo === 'pil' || a.tipo !== b.tipo || a.ax !== b.ax || Math.abs(a.c - b.c) > 0.011 || Math.abs(a.hi - b.lo) > 0.05) continue;
    a.hi = b.hi; a.t = Math.max(a.t, b.t); runs.splice(j, 1); i = -1; break;
  }
  for (const r of runs) {
    r.lind = 0;
    const L = r.ax === 0 ? CZ : CX;
    if (Math.abs(r.c - L) < 0.01) r.lind = 1; else if (Math.abs(r.c + L) < 0.01) r.lind = -1;
    r.Y = YRG[r.tipo]; r.sp = {}; r.iv = {}; r.ext = {};
    r.dy = 0.002 * (3 - RANK[r.tipo]) + (r.ax === 1 ? 0.001 : 0);   // las coronas de corridas que se cruzan difieren unos milímetros: ninguna cara comparte plano
    for (const p of PIECES) r.sp[p] = spanOf(r, p);
  }
  // 1b. zapatas aisladas bajo las columnas que arrancan en el nivel 0: cuadradas, nunca se descartan, ganan en los cruces.
  // pegadas al lindero se recorren hacia adentro (excéntricas): cada pieza deja su canto en el paño exterior del lindero + OFFL (los muros de lindero están centrados en la línea, así que el paño es L + t/2); el dado queda bajo la columna
  const lim = (axis, sg) => (axis === 0 ? CX : CZ) + Math.max(0, ...runs.filter((r) => r.lind === sg && r.ax === (axis === 0 ? 1 : 0)).map((r) => r.t / 2));
  for (const c of COLS) {
    if (!c.segs.some((g) => g.lvl === 0)) continue;
    const Z = c.id === 'C2' ? 1.5 : 1.2, size = { pl: Z + 0.10, za: Z, co: 0.40 };
    const R = { ax: 0, c: c.cz, t: Math.max(c.wx, c.wz), tipo: 'col', lo: c.cx - c.wx / 2, hi: c.cx + c.wx / 2, lind: 0, lindX: 0, id: c.id, Y: YRG.col, sp: {}, iv: {}, ext: {}, dy: 0 };
    for (const pc of PIECES) {
      const w = size[pc], o = OFFL[pc];
      const mx = Math.max(-lim(0, -1) - o + w / 2, Math.min(lim(0, 1) + o - w / 2, c.cx)), mz = Math.max(-lim(1, -1) - o + w / 2, Math.min(lim(1, 1) + o - w / 2, c.cz));
      R.sp[pc] = [mz - w / 2, mz + w / 2]; R.iv[pc] = [[mx - w / 2, mx + w / 2]]; R.ext[pc] = [mx - w / 2, mx + w / 2];
    }
    const [q0, q1] = R.sp.za, [u0, u1] = R.ext.za;
    R.lind = q1 > CZ ? 1 : q0 < -CZ ? -1 : 0; R.lindX = u1 > CX ? 1 : u0 < -CX ? -1 : 0;   // canto más allá de la línea del lote = pegada al lindero
    runs.push(R);
  }
  // 2. extremos: llegan a las corridas perpendiculares (esquinas llenas); libres, se alargan
  const arrives = (R, P, u) => P.ax !== R.ax && Math.abs(P.c - u) <= 0.15 && R.c >= P.lo - 0.05 && R.c <= P.hi + 0.05;
  const onLind = (R, u) => Math.abs(Math.abs(u) - (R.ax === 0 ? CX : CZ)) < 0.01;
  for (const R of runs) for (const p of PIECES) {
    if (R.tipo === 'col') continue;
    if (R.tipo === 'pil') { const m = (R.lo + R.hi) / 2, w = WID.pil[p]; R.iv[p] = [[m - w / 2, m + w / 2]]; R.ext[p] = [m - w / 2, m + w / 2]; continue; }
    let lo = R.lo, hi = R.hi;
    for (const [end, sgn] of [['lo', -1], ['hi', 1]]) {
      const u = R[end], ps = runs.filter((P) => P !== R && arrives(R, P, u));
      let v;
      if (ps.length) v = sgn < 0 ? Math.min(u, ...ps.map((P) => P.sp[p][0])) : Math.max(u, ...ps.map((P) => P.sp[p][1]));
      else v = onLind(R, u) ? u : u + sgn * FREE[p];
      if (sgn < 0) lo = v; else hi = v;
    }
    R.iv[p] = [[lo, hi]]; R.ext[p] = [lo, hi];
  }
  // 3. pilastras dentro de la zapata de otra corrida: la corrida ya las carga
  for (const P of runs) if (P.tipo === 'pil') {
    const m = (P.lo + P.hi) / 2, cx = P.ax === 0 ? m : P.c, cz = P.ax === 0 ? P.c : m;
    P.dropped = runs.some((R) => R.tipo !== 'pil' && R.iv.za.some((iv) => { const r = rectOf(R, 'za', iv); return cx > r[0] && cx < r[2] && cz > r[1] && cz < r[3]; }));
  }
  const live = runs.filter((r) => !r.dropped);
  // 4. recortar cruces: gana el rango mayor (carga > int > barda); en empate pierde la corrida en z. La perdedora penetra 1 cm en la ganadora.
  for (const p of PIECES) for (const L of live) for (const W of live) {
    if (L === W) continue;
    const win = RANK[W.tipo] > RANK[L.tipo] || (RANK[W.tipo] === RANK[L.tipo] && L.ax === 1 && W.ax === 0);
    if (!win) continue;
    for (const jv of W.iv[p]) {
      const rw = rectOf(W, p, jv);
      for (const iv of [...L.iv[p]]) {
        if (!ovl(rectOf(L, p, iv), rw)) continue;
        const [a, b] = W.ax === L.ax ? jv : W.sp[p];
        L.iv[p] = subtractIv(L.iv[p], a + 0.01, b - 0.01).filter(([x, y]) => y - x > 0.04);   // sin astillas
      }
    }
  }
  // restos fuera del lote (lo que sobra al recortar una corrida que pasaba del lindero) no se construyen
  for (const R of live) if (R.tipo !== 'col') for (const pc of PIECES) R.iv[pc] = R.iv[pc].filter(([a, b]) => b > -(R.ax === 0 ? CX : CZ) - 0.02 && a < (R.ax === 0 ? CX : CZ) + 0.02);
  // 5. semanas y cepas
  for (const R of live) {
    const pa = R.ax === 0 ? [R.lo, R.c] : [R.c, R.lo], pb = R.ax === 0 ? [R.hi, R.c] : [R.c, R.hi];
    let f0 = Fhat(...pa), f1 = Fhat(...pb), u0 = R.lo, dir = 1;
    if (f1 < f0) { [f0, f1] = [f1, f0]; u0 = R.hi; dir = -1; }
    const len = Math.max(0.01, R.hi - R.lo);
    R.Wd = { base: 1.2 * f0, d: R.tipo === 'pil' || R.tipo === 'col' ? 0 : Math.max(0, Math.min(0.9, Math.max(1.2 * (f1 - f0), 0.04 * len))), u0, dir, len };
    const s = R.sp.za, [e0, e1] = R.ext.za;
    if (R.tipo === 'col') {   // zapata ± 0.30; del lado del lindero, 0.03
      const [x0, x1] = R.ext.za, [z0, z1] = s, fx = (v, sg, l) => (l === sg ? v + sg * 0.03 : v + sg * 0.30);
      R.cepa = [fx(x0, -1, R.lindX), fx(z0, -1, R.lind), fx(x1, 1, R.lindX), fx(z1, 1, R.lind)]; R.yFondo = YFONDO.col;
      continue;
    }
    let cs;
    if (R.tipo === 'pil') { const s2 = R.sp.pl; cs = R.lind ? (R.lind > 0 ? [s2[0] - 0.30, s2[1] + 0.03] : [s2[0] - 0.03, s2[1] + 0.30]) : [R.c - 0.6, R.c + 0.6]; }
    else cs = R.lind ? (R.lind > 0 ? [s[0] - 0.30, s[1] + 0.03] : [s[0] - 0.03, s[1] + 0.30]) : [s[0] - 0.30, s[1] + 0.30];
    const ca = R.tipo === 'pil' ? [e0 - 0.15, e1 + 0.15] : [e0 - 0.30, e1 + 0.30];
    R.cepa = R.ax === 0 ? [ca[0], cs[0], ca[1], cs[1]] : [cs[0], ca[0], cs[1], ca[1]];
    R.yFondo = YFONDO[R.tipo];
  }
  // 6. puntos de anclaje de castillos: extremos y cruces de corridas
  const pts = [], add = (x, z, y0) => { if (!pts.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.35)) pts.push([x, z, y0]); };
  for (const R of live) if (R.tipo === 'col') add((R.lo + R.hi) / 2, R.c, R.Y.za[0] + 0.05);   // centro de la columna (primero: gana a los castillos cercanos)
  for (const R of live) {
    if (R.tipo === 'col') continue;
    if (R.tipo === 'pil') { const m = (R.lo + R.hi) / 2; if (R.ax === 0) add(m, R.c); else add(R.c, m); continue; }
    if (R.ax === 0) { add(R.lo, R.c); add(R.hi, R.c); } else { add(R.c, R.lo); add(R.c, R.hi); }
  }
  for (const R of live) if (R.ax === 0 && R.tipo !== 'pil' && R.tipo !== 'col') for (const P of live) if (P.ax === 1 && P.tipo !== 'pil' && P.tipo !== 'col' && P.c >= R.lo - 0.05 && P.c <= R.hi + 0.05 && R.c >= P.lo - 0.05 && R.c <= P.hi + 0.05) add(P.c, R.c);
  RUNS = runs; RUNS.anchors = pts;
  return RUNS;
}

// cisterna de 5,000 L bajo la cochera (medidas en PLANO [x0, y0, x1, y1] y alturas absolutas; world.js las convierte con toW)
// interior 1.60 x 2.00 x 1.80 (tirante máx. 1.60 = 5.12 m³); a más de 1.2 m de las zapatas (bulbo a 45°); 1.20 al norte de C5 para librar su zapata excéntrica
export const CIS = {
  fosa: [8.33, 15.30, 11.13, 18.50], fondoY: -2.27,        // excavación
  dentro: [8.80, 15.77, 10.66, 18.03],                     // muros exteriores reducidos 2 cm (celdas del terreno)
  plantilla: [8.70, 15.67, 10.76, 18.13], plantillaY: [-2.265, -2.195],
  losa: [8.75, 15.72, 10.71, 18.08], losaY: [-2.20, -2.05],  // losa de fondo 15 cm
  ext: [8.78, 15.75, 10.68, 18.05], int: [8.93, 15.90, 10.53, 17.90], muroY: [-2.06, -0.24],   // muros de 15 cm
  tapa: [8.76, 15.73, 10.70, 18.07], tapaY: [-0.25, -0.102], hueco: [9.43, 17.10, 10.03, 17.70],   // losa tapa con registro
  cuello: [9.33, 17.00, 10.13, 17.80], cuelloY: [-0.105, -0.002],   // muretes de 10 cm alrededor del hueco
  firmeHueco: [9.32, 16.99, 10.14, 17.81],                 // hueco del firme de la cochera (1 cm fuera del cuello)
};

// partes de obra que index.html no tiene (cimentación, firme, cisterna, puerta pivotante, acabado de la terraza y agua del jacuzzi)
function extras() {
  const out = [];
  // firme de planta baja, 10 cm (y -0.10..0): interior, cochera y andador (los polígonos de los pisos de las líneas 605–607); la cochera lleva el hueco de la cisterna
  for (const [pts, holes] of [
    [[[1.43, 4.25], [9.03, 4.25], [9.03, 0], [12.49, 0], [12.49, 13.86], [5.79, 13.86], [5.79, 17.31], [1.43, 17.31]], []],
    [rect(5.79, 13.86, 12.49, 19.93), [rect(...CIS.firmeHueco)]],
  ]) out.push({ t: 'slab', outer: pts.map((q) => W2(...q)), holes: holes.map((h) => h.map((q) => W2(...q))), y: -0.10, d: 0.10, m: 'conc', k: 'firme', lvl: 0 });
  // cisterna de concreto armado: fondo, muros, tapa con registro y cuello (programa en semanas: ver cisternKit en world.js)
  {
    const C = CIS, tt = (y, [a, b]) => Math.max(0, Math.min(1, (y - a) / (b - a)));
    const bx = (r, [y0, y1], wk) => {
      const [ax, az] = W2(r[0], r[1]), [bx_, bz] = W2(r[2], r[3]);
      out.push({ t: 'box', b: [ax, y0, az, bx_, y1, bz], m: 'conc', k: 'cisterna', lvl: 0, wk });
    };
    bx(C.losa, C.losaY, (x, y) => 1.95 + 0.04 * tt(y, C.losaY));
    const wm = (x, y) => 3.0 + 0.30 * tt(y, C.muroY), [e, i] = [C.ext, C.int];
    bx([e[0], e[1], i[0], e[3]], C.muroY, wm); bx([i[2], e[1], e[2], e[3]], C.muroY, wm);   // poniente y oriente, a todo lo largo
    bx([i[0], e[1], i[2], i[1]], C.muroY, wm); bx([i[0], i[3], i[2], e[3]], C.muroY, wm);   // norte y sur, entre ellos
    const [t, h] = [C.tapa, C.hueco], wt = (x, y, z) => 5.60 + 0.12 * Math.max(0, Math.min(1, (z + CZ - t[1]) / (t[3] - t[1]))) + 0.03 * tt(y, C.tapaY);
    bx([t[0], t[1], t[2], h[1]], C.tapaY, wt); bx([t[0], h[3], t[2], t[3]], C.tapaY, wt);   // franjas norte y calle
    bx([t[0], h[1], h[0], h[3]], C.tapaY, wt); bx([h[2], h[1], t[2], h[3]], C.tapaY, wt);   // a los lados del hueco
    const c = C.cuello;   // wk siempre es función (x, y, z)
    bx([c[0], c[1], c[2], h[1]], C.cuelloY, () => 5.80); bx([c[0], h[3], c[2], c[3]], C.cuelloY, () => 5.80);
    bx([c[0], h[1], h[0], h[3]], C.cuelloY, () => 5.80); bx([h[2], h[1], c[2], h[3]], C.cuelloY, () => 5.80);
  }
  // cimentación: zapatas corridas, excéntricas de lindero, contratrabes y zapata aislada (ver cimRuns)
  for (const run of cimRuns()) {
    if (run.dropped) continue;
    for (const [piece, k, t0, tg] of [['za', 'zapata', 2.15, 0.06], ['co', 'contra', 3.05, 0.10]]) {
      const y0 = run.Y[piece][0], y1 = run.Y[piece][1] - run.dy;
      const wk = (x, y, z) => t0 + runW(run, x, z) + tg * Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
      for (const iv of run.iv[piece]) {
        const r = rectOf(run, piece, iv);
        if (r[2] - r[0] < 1e-3 || r[3] - r[1] < 1e-3) continue;
        out.push({ t: 'box', b: [r[0], y0, r[1], r[2], y1, r[3]], m: 'conc', k, lvl: 0, wk });
      }
    }
  }
  // puerta de la calle (hoja de madera de 1.02 con jaladera, bisagra en x 2.42) y portón seccional de cuatro paneles grafito, claro por dentro. Los dos cerrados
  {
    const gb = (x0, x1, y0, y1, q0, q1, m, g) => { const [a, za] = W2(x0, q0), [b, zb] = W2(x1, q1); out.push({ t: 'box', b: [a, y0, za, b, y1, zb], m, k: 'gate', lvl: 0, g }); };
    gb(2.42, 3.44, 0.035, 2.37, 19.905, 19.955, 'walnut', 'peatonal');
    gb(3.328, 3.353, 0.40, 2.00, 19.96, 19.99, 'steel', 'peatonal'); gb(3.328, 3.353, 0.40, 2.00, 19.87, 19.90, 'steel', 'peatonal');
    for (let i = 0; i < 4; i++) { const y = 0.004 + i * 0.6, g = 'porton' + i;
      gb(5.90, 12.38, y, y + 0.6, 19.768, 19.780, 'steel', g); gb(5.90, 12.38, y + 0.008, y + 0.592, 19.780, 19.820, 'grafito', g); gb(5.90, 12.38, y + 0.004, y + 0.596, 19.760, 19.768, 'portonIn', g); }
  }
  return out;
}

// todas las partes de la casa: cajas, losas y acabados de piso
export function casaParts() {
  return [...parts.filter((p) => p.visible !== false), ...extras()];
}
