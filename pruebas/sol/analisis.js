/* Análisis cuantitativo de asoleamiento. No dibuja nada: recibe la geometría del visor y devuelve números por celda y por superficie.

   Horas de sol: rayos de cada celda al sol cada 10 minutos, contra los triángulos reales de la casa. Cielo despejado; el sol cuenta desde
   que sale detrás de los cerros. No usa las sombras del visor.
   Radiación (kWh/m²): con el clima típico EPW, hora por hora. Directa: DNI · cos(incidencia) si nada tapa al sol. Difusa: modelo de
   Hay-Davies (parte alrededor del sol, que se trata como directa, y parte pareja por la porción de cielo que ve la celda: 145 parches de Tregenza).
   Reflejada por el suelo: albedo 0.20. Sin rebotes entre muros: eso es trabajo de Radiance. */
import { sol, aUTC, dia, estaciones } from './astro.js';
import { SITIO, horizonte } from './sitio.js';

export const CX = 6.245, CZ = 9.965, MESES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], ALBEDO = .2, PASO = 10;
/* Volúmenes cerrados por planta [x1, y1, x2, y2], sin huecos entre pisos: lo que mira hacia adentro de ellos no es fachada */
const DENTRO = [[0, 2.8, [[1.43, 4.25, 12.49, 13.86], [1.43, 13.86, 5.82, 17.38], [9.03, 0, 12.49, 4.25]]],
  [2.8, 5.6, [[1.43, 3.65, 12.49, 18.21], [5.79, 18.21, 12.49, 19.93], [7.56, 0, 12.49, 3.65]]],
  [5.6, 8, [[5.79, 8.26, 12.49, 15.06], [7.56, 15.06, 12.49, 16.62]]]];
const adentro = (x, h, y) => DENTRO.some(([a, b, R]) => h >= a && h < b && R.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]));
const PUNTOS = [['norte', 0], ['oriente', 90], ['sur', 180], ['poniente', 270]], giro = a => ((a % 360) + 540) % 360 - 180;
export const RUMBOS = PUNTOS.map(p => p[0]);
/** rumbo cardinal más cercano a un azimut */
export const rumbo = az => PUNTOS.reduce((m, p) => Math.abs(giro(az - p[1])) < Math.abs(giro(az - m[1])) ? p : m)[0];
// dirección en ejes del visor (x: costado de la cochera, y: arriba, z: hacia la calle) ↔ azimut geográfico
export const mundo = (az, el, azJ) => { const a = (az - azJ) * Math.PI / 180, e = el * Math.PI / 180; return [Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)]; };
export const azimutDe = (x, z, azJ) => ((Math.atan2(x, -z) * 180 / Math.PI + azJ) % 360 + 360) % 360;

/* ---------- celdas ---------- */
/** mallas: [{ pos, ind, mat (Matrix4.elements), vidrio }]; lado: tamaño de celda en metros; zona(l, x, y): nombre del espacio */
export function celdas(mallas, lado, zona) {
  const C = new Map(), v = new Float64Array(9), X0 = -.12, X1 = 12.62, Y0 = -.12, Y1 = 20.75;
  for (const { pos: p, ind: ix, mat: e, vidrio } of mallas) {
    const n = ix ? ix.length : p.length / 3;
    for (let i = 0; i + 2 < n; i += 3) {
      for (let k = 0; k < 3; k++) { const q = (ix ? ix[i + k] : i + k) * 3, x = p[q], y = p[q + 1], z = p[q + 2]; for (let a = 0; a < 3; a++) v[k * 3 + a] = e[a] * x + e[4 + a] * y + e[8 + a] * z + e[12 + a]; }
      const ax = v[3] - v[0], ay = v[4] - v[1], az = v[5] - v[2], bx = v[6] - v[0], by = v[7] - v[1], bz = v[8] - v[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz); if (L < 1e-8) continue; nx /= L; ny /= L; nz /= L;
      const plano = ny > .97, muro = Math.abs(ny) < .08; if (!plano && !muro) continue;
      let ux, uz; if (plano) { ux = 1; uz = 0; } else { ux = -nz; uz = nx; const s = Math.hypot(ux, uz); ux /= s; uz /= s; }
      const d = nx * v[0] + ny * v[1] + nz * v[2], pol = []; for (let k = 0; k < 3; k++) pol.push([v[k * 3] * ux + v[k * 3 + 2] * uz, plano ? v[k * 3 + 2] : v[k * 3 + 1]]);
      const lim = plano ? [[X0 - CX, X1 - CX], [Y0 - CZ, Y1 - CZ]] : [[-14, 14], [-.1, 12]], r = [0, 1].map(a => [Math.max(lim[a][0], Math.min(pol[0][a], pol[1][a], pol[2][a])), Math.min(lim[a][1], Math.max(pol[0][a], pol[1][a], pol[2][a]))]);
      const cara = (vidrio ? 'v' : 'o') + (plano ? 'P' : Math.round(Math.atan2(nx, nz) * 36)) + '|' + Math.round(d / .02);
      for (let a = Math.floor(r[0][0] / lado); a * lado < r[0][1]; a++) { const tira = recorta(recorta(pol, 0, a * lado, 1), 0, (a + 1) * lado, -1); if (tira.length < 3) continue;
        for (let b = Math.floor(r[1][0] / lado); b * lado < r[1][1]; b++) { const q = recorta(recorta(tira, 1, b * lado, 1), 1, (b + 1) * lado, -1); if (q.length < 3) continue;
          let s = 0, gu = 0, gv = 0; for (let k = 0; k < q.length; k++) { const [x1, y1] = q[k], [x2, y2] = q[(k + 1) % q.length], w = x1 * y2 - x2 * y1; s += w; gu += (x1 + x2) * w; gv += (y1 + y2) * w; } if (Math.abs(s) < 2e-5) continue; gu /= 3 * s; gv /= 3 * s; s = Math.abs(s) / 2;
          const id = cara + '|' + a + '|' + b; let c = C.get(id); if (!c) C.set(id, c = { cara, a, b, n: [nx, ny, nz], d, u: [ux, uz], plano, vidrio: !!vidrio, area: 0, gu: 0, gv: 0, piezas: [] });
          c.area += s; c.gu += gu * s; c.gv += gv * s; q.d = d; q.n = [nx, ny, nz]; c.piezas.push(q); } }
    }
  }
  const caras = new Map(); C.forEach(c => caras.set(c.cara, (caras.get(c.cara) || 0) + c.area));
  const out = [];
  for (const c of C.values()) {
    if (caras.get(c.cara) < (c.vidrio ? (c.plano ? .6 : .12) : .5)) continue;   // molduras, zoclos, cantos
    const u = c.gu / c.area, w = c.gv / c.area, [nx, , nz] = c.n; c.p = c.plano ? [u, (c.d - nx * u - nz * w) / c.n[1], w] : (() => { const s = c.d - c.n[1] * w, h = Math.hypot(nx, nz) ** 2; return [u * c.u[0] + s * nx / h, w, u * c.u[1] + s * nz / h]; })();
    c.tope = lado * lado; c.area = Math.min(c.area, c.tope); const x = c.p[0] + CX, y = c.p[2] + CZ, h = c.p[1];
    if (x < X0 || x > X1 || y < Y0 || y > Y1 || adentro(x + nx * .03, h + c.n[1] * .03, y + nz * .03)) continue;
    if (!clase(c, x, h, y, zona)) continue;
    out.push(c);
  }
  return out;
}
function deEncima(C) {   // piso sobre piso: cuenta el de arriba; los acabados con pendiente que comparten cuadro se juntan en una celda
  const alto = new Map(), no = new Set(), suma = (a, b) => { a.piezas.push(...b.piezas); a.area += b.area; };
  for (const c of C) { if (!c.plano) continue; const k = c.a + '|' + c.b + '|' + c.grupo + c.nombre, o = alto.get(k); if (!o) { alto.set(k, c); continue; } const [s, i] = o.p[1] >= c.p[1] ? [o, c] : [c, o]; if (s.p[1] - i.p[1] < .15) suma(s, i); no.add(i); alto.set(k, s); }
  return C.filter(c => !no.has(c)).map(c => { c.area = Math.min(c.area, c.tope); return c; });
}
function recorta(P, e, c, s) { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], x = (a[e] - c) * s, y = (b[e] - c) * s; if (x >= 0) o.push(a); if ((x < 0) !== (y < 0)) { const t = x / (x - y); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; }
function clase(c, x, h, y, zona) {   // a qué superficie pertenece: grupo (tipo) y nombre
  if (c.plano) {
    if (c.vidrio) { if (h < 5) return false; c.grupo = 'ventana'; c.nombre = 'Domo de ' + zona(1, x, y); return true; }
    if (h < .35) { c.grupo = 'suelo'; c.nombre = y < 4.3 && x < 9.1 ? 'Patio y jardín trasero' : x < 1.43 && y < 17.31 ? 'Pasillo lateral' : x < 5.84 ? 'Patio frontal' : 'Piso de la cochera'; return y < 19.93; }
    if (h > 5.5) { const bajo = h < 6.1 && x < 12.49 && !(x > 7.56 && y < 3.62); c.grupo = 'cubierta'; c.nombre = h > 7 ? 'Azotea' : bajo ? 'Azotea' : 'Techo de la recámara 3'; return h > 7 || h < 6.1; }
    return false;
  }
  const at = [x - c.n[0] * .25, h, y - c.n[2] * .25], casa = adentro(...at), l = h < 2.8 ? 0 : h < 5.6 ? 1 : 2; c.lado = Math.abs(c.n[0]) > .7 ? (c.n[0] > 0 ? 'cochera' : 'pasillo') : Math.abs(c.n[2]) > .7 ? (c.n[2] > 0 ? 'calle' : 'jardin') : null; if (!c.lado) return false;
  if (c.vidrio) { if (!casa) return false; c.grupo = 'ventana'; c.nombre = 'Ventana de ' + zona(l, at[0], at[2]); return true; }
  if (casa) { c.grupo = 'fachada'; c.nivel = l; return true; }
  c.grupo = 'barda'; c.nombre = h > 5.6 ? 'Pretiles de la azotea' : 'Bardas y muros exteriores'; return true;
}

/* ---------- cielo: 145 parches de Tregenza ---------- */
const FILAS = [[30, 6], [30, 18], [24, 30], [24, 42], [18, 54], [12, 66], [6, 78], [1, 90]], CIELO = FILAS.flatMap(([n, el]) => { const lo = el === 90 ? 84 : el - 6, hi = el === 90 ? 90 : el + 6, w = 2 * Math.PI * (Math.sin(hi * Math.PI / 180) - Math.sin(lo * Math.PI / 180)) / n; return Array.from({ length: n }, (_, i) => ({ az: (i + .5) * 360 / n, el, lo, hi, w })); });

export class Estudio {
  constructor() { this.azJ = SITIO.azJardin; this.hilos = []; this.cache = new Map(); this.celdas = []; }
  async clima() { if (!this.W) { const r = await fetch(new URL('./clima.bin', import.meta.url)); if (!r.ok) throw Error('no se pudo leer el clima'); this.W = new Uint16Array(await r.arrayBuffer()); } return this.W; }
  /** tri: triángulos que tapan (Float32Array, 9 por triángulo) */
  async geometria(tri, celdas) {
    this.cierra(); this.cache.clear(); this.celdas = celdas; const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)), url = new URL('./rayos.js', import.meta.url);
    this.hilos = Array.from({ length: n }, () => new Worker(url, { type: 'module' }));
    const arbol = await new Promise((ok, mal) => { const h = this.hilos[0]; h.onerror = e => mal(Error('rayos: ' + e.message)); h.onmessage = e => ok(e.data.arbol); h.postMessage({ t: 'arbol', tri }, [tri.buffer]); });
    this.hilos.slice(1).forEach(h => h.postMessage({ t: 'carga', arbol })); this.triangulos = arbol.T.length / 9;
    // las caras que quedaron enterradas (un muro detrás de su recubrimiento, el firme bajo el pasto) no ven nada de cielo: no son superficie
    const alza = c => c.plano ? [c.p[0], c.p[1] + .05, c.p[2]] : c.p;   // los pisos se miden 7 cm arriba (5 aquí y 2 en rayos.js): libra el pasto, la grava y los acabados
    const P = new Float32Array(celdas.flatMap(alza)), N = new Float32Array(celdas.flatMap(c => c.n)), { M, w } = await this.rayos(new Float32Array(CIELO.flatMap(c => mundo(c.az, c.el, 0))), null, P, N);
    this.celdas = deEncima(celdas.filter((_, i) => { let n = 0; for (let k = 0; k < w; k++) n += bits(M[i * w + k]); return n > 1; }));
    this.P = new Float32Array(this.celdas.flatMap(alza)); this.N = new Float32Array(this.celdas.flatMap(c => c.n));
  }
  cierra() { this.hilos.forEach(h => h.terminate()); this.hilos = []; }
  orienta(az) { this.azJ = ((az % 360) + 360) % 360; this.cache.clear(); }
  /** un bit por celda y dirección; reparte las celdas en tandas entre los hilos */
  async rayos(D, avance, P = this.P, N = this.N) {
    const np = P.length / 3, w = Math.ceil(D.length / 3 / 32), M = new Uint32Array(np * w), T = 256, tandas = Math.ceil(np / T); let sig = 0, hechas = 0;
    await Promise.all(this.hilos.map(h => new Promise((ok, mal) => { const da = () => { if (sig >= tandas) { ok(); return; } const k = sig++; h.postMessage({ t: 'rayos', id: k, P: P.slice(k * T * 3, (k + 1) * T * 3), N: N.slice(k * T * 3, (k + 1) * T * 3), D }); };
      h.onerror = e => mal(Error('rayos: ' + e.message)); h.onmessage = e => { M.set(e.data.M, e.data.id * T * w); hechas++; avance && avance(hechas / tandas); da(); }; da(); })));
    return { M, w };
  }
  guarda(k, f) { if (!this.cache.has(k)) this.cache.set(k, f().catch(e => { this.cache.delete(k); throw e; })); return this.cache.get(k); }
  /** Horas de sol directo de cada celda en una fecha {a, m, d} */
  horas(f, avance) { return this.guarda(`h${f.a}-${f.m}-${f.d}`, async () => {
    const dirs = []; for (let t = PASO / 2; t < 1440; t += PASO) { const s = sol(aUTC(f, t, SITIO.zona), SITIO.lat, SITIO.lon); if (s.el > Math.max(0, horizonte(s.az))) dirs.push(...mundo(s.az, s.el, this.azJ)); }
    const { M, w } = await this.rayos(new Float32Array(dirs), avance), v = new Float32Array(this.celdas.length); for (let i = 0; i < v.length; i++) { let n = 0; for (let k = 0; k < w; k++) n += bits(M[i * w + k]); v[i] = n * PASO / 60; }
    return { v, luz: dirs.length / 3 * PASO / 60 }; }); }
  /** kWh/m² de cada mes típico: 12 arreglos por celda. comp: además separa directa, difusa y reflejada del año */
  radiacion(avance) { return this.guarda('rad', async () => {
    const W = await this.clima(), { D, Q } = this.solAnual(W), ci = CIELO.flatMap(c => mundo(c.az, c.el, this.azJ)), nS = Q.length;
    const { M, w } = await this.rayos(new Float32Array([...D, ...ci]), avance), nc = this.celdas.length, mes = Array.from({ length: 12 }, () => new Float32Array(nc)), dir = new Float32Array(nc), dif = new Float32Array(nc), ref = new Float32Array(nc), cielo = new Float32Array(nc);
    const vis = CIELO.map(c => { const h = horizonte(c.az); return c.w * Math.max(0, Math.min(1, (c.hi - h) / (c.hi - c.lo))); }), { iso, ghi } = this.difusa(W), N = this.N;
    for (let i = 0; i < nc; i++) {
      const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], o = i * w;
      for (let d = 0; d < nS; d++) if (M[o + (d >> 5)] >>> (d & 31) & 1) { const e = Q[d].wh * (nx * D[d * 3] + ny * D[d * 3 + 1] + nz * D[d * 3 + 2]) / 1000; mes[Q[d].m][i] += e; dir[i] += e; }
      let f = 0, f0 = 0; for (let k = 0; k < CIELO.length; k++) { const c = nx * ci[k * 3] + ny * ci[k * 3 + 1] + nz * ci[k * 3 + 2]; if (c <= 0) continue; f0 += c * CIELO[k].w; const d = nS + k; if (M[o + (d >> 5)] >>> (d & 31) & 1) f += c * vis[k]; }
      cielo[i] = f / Math.PI; const g = ALBEDO * (1 - ny) / 2 * (f0 ? Math.min(1, f / f0) : 0);   // lo que tapa el cielo también tapa el suelo, en la misma proporción (aproximación)
      for (let m = 0; m < 12; m++) { const a = iso[m] * cielo[i], b = ghi[m] * g; mes[m][i] += a + b; dif[i] += a; ref[i] += b; }
    }
    return { mes, dir, dif, ref, cielo }; }); }
  // posiciones del sol del año: 4 días por mes, dos por hora; cada una carga la energía de las horas del clima que representa
  solAnual(W) {
    const D = [], Q = []; let d0 = 0;
    for (let m = 0; m < 12; m++) { const nd = MESES[m]; for (let q = 0; q < 4; q++) { const a = Math.round(q * nd / 4), b = Math.round((q + 1) * nd / 4), med = Math.floor((a + b) / 2);   // día completo: con medio día el sol se correría 12 horas
     
      for (let h = 0; h < 24; h++) { let wh = 0; for (let d = a; d < b; d++) { const j = (d0 + d) * 24 + h, dni = W[8760 + j], dhi = W[17520 + j]; if (!dni) continue; const s = sol(Date.UTC(2026, m, 1 + d, h, 30) - SITIO.husoClima * 36e5, SITIO.lat, SITIO.lon); wh += dni + (s.elGeo > 5 ? dhi * indice(dni, s.r) / Math.sin(s.elGeo * Math.PI / 180) : 0); }
        if (!wh) continue; const S = [15, 45].map(mi => sol(Date.UTC(2026, m, 1, h, mi) + med * 864e5 - SITIO.husoClima * 36e5, SITIO.lat, SITIO.lon)), arriba = S.filter(s => s.elGeo > 0);
        arriba.forEach(s => { if (s.el > horizonte(s.az)) { D.push(...mundo(s.az, s.el, this.azJ)); Q.push({ m, wh: wh / arriba.length }); } }); } } d0 += nd; }
    return { D, Q };
  }
  difusa(W) { const iso = new Float64Array(12), ghi = new Float64Array(12); let j = 0; for (let m = 0; m < 12; m++) for (let d = 0; d < MESES[m]; d++) for (let h = 0; h < 24; h++, j++) { ghi[m] += W[j] / 1000; if (!W[17520 + j]) continue; const s = sol(Date.UTC(2026, m, 1 + d, h, 30) - SITIO.husoClima * 36e5, SITIO.lat, SITIO.lon); iso[m] += W[17520 + j] / 1000 * (s.elGeo > 5 ? 1 - indice(W[8760 + j], s.r) : 1); } return { iso, ghi }; }

  /* ---------- superficies ---------- */
  rumboDe(lado) { return rumbo({ jardin: 0, cochera: 90, calle: 180, pasillo: 270 }[lado] + this.azJ); }
  /** [{ id, tipo, nombre, celdas, area }]: las 7 generales primero, luego el detalle */
  superficies() {
    const G = new Map(), mete = (id, tipo, nombre, i) => { if (!G.has(id)) G.set(id, { id, tipo, nombre, celdas: [], area: 0 }); const g = G.get(id); g.celdas.push(i); g.area += this.celdas[i].area; }, QUE = { calle: 'calle', jardin: 'jardín', cochera: 'cochera y cocina', pasillo: 'pasillo lateral' };
    const por = {}; Object.keys(QUE).forEach(l => { por[this.rumboDe(l)] = l; }); RUMBOS.forEach(r => G.set('f-' + r, { id: 'f-' + r, tipo: 'general', nombre: `Fachada ${r} (${QUE[por[r]]})`, celdas: [], area: 0 }));
    [['cubierta', 'Cubierta y techos'], ['suelo', 'Patio y jardín'], ['ventana', 'Ventanas']].forEach(([k, n]) => G.set(k, { id: k, tipo: 'general', nombre: n, celdas: [], area: 0 }));
    this.celdas.forEach((c, i) => { const r = c.lado && this.rumboDe(c.lado);
      if (c.grupo === 'fachada') { mete('f-' + r, 0, 0, i); mete(`f-${r}-${c.nivel}`, 'muro', `Fachada ${r} · ${['planta baja', 'planta alta', 'azotea'][c.nivel]}`, i); }
      else if (c.grupo === 'cubierta') { mete('cubierta', 0, 0, i); mete('c-' + c.nombre, 'techo', c.nombre, i); }
      else if (c.grupo === 'suelo') { if (c.nombre !== 'Piso de la cochera') mete('suelo', 0, 0, i); mete('s-' + c.nombre, 'exterior', c.nombre, i); }
      else if (c.grupo === 'ventana') { mete('ventana', 0, 0, i); mete(`v-${c.nombre}-${r || 'cielo'}`, 'ventana', c.nombre + (r ? ` (${r})` : ''), i); }
      else mete('b-' + c.nombre, 'barda', c.nombre, i); });
    return [...G.values()];
  }
  media(g, v) { let s = 0, a = 0, lo = 1e9, hi = 0; g.celdas.forEach(i => { const w = this.celdas[i].area; s += v[i] * w; a += w; lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); }); return a ? { med: s / a, min: lo, max: hi } : { med: 0, min: 0, max: 0 }; }
}
const indice = (dni, r) => Math.min(1, dni / (1361 / (r * r))), bits = x => { x -= x >>> 1 & 0x55555555; x = (x & 0x33333333) + (x >>> 2 & 0x33333333); return Math.imul(x + (x >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };
export { sol, aUTC, dia, estaciones, SITIO, horizonte };
