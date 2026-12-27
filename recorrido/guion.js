/* Guion del recorrido: "ver cada lugar"
   ------------------------------------------------------------------------------------------------
   Todo se mide en pantallas de scroll. Al menos tres cuartas partes del scroll se está VIENDO un espacio; el resto son fundidos y vuelos.

   Una TOMA es un movimiento de cámara lento y continuo de la pose `a` a la pose `b`:
     a, b    { e: [x, alto, y] ojo · t: [x, alto, y] mira · f: campo horizontal pensado para 4:3 }  (metros de plano, alto sobre el piso de su planta)
     corte   ['x' | 'y', valor]: el muro que estorba. La cámara se pone DETRÁS de él y todo lo que queda de su lado deja de dibujarse
     d       cuánto dura · q: la parte del principio en que casi no se mueve (la vista completa)
     lado    en celular de pie, hacia dónde barre el cuarto (1 o -1) · m: { a, b } encuadre propio de pie, si el automático no sirve
     lv      planta en la que está la cámara, si no es la de la estación · pa: desde aquí se ve el interior de la planta alta
     directo se llega caminando desde la toma anterior en lugar de con un fundido

   ESTACIONES son las 17 paradas del scroll: la primera toma es la vista completa y el recorrido lento; la segunda, el lado opuesto.
   SUELTAS es la vista de cada cuarto que no está en el scroll: se abre desde el índice «Espacios» o desde la maqueta. */

export const ESTACIONES = [
  { id: 'fachada', z: null, lv: 0, tomas: [
    { a: { e: [4.4, 1.55, 30.2], t: [6.3, 3.2, 19.4], f: 62 }, b: { e: [5.6, 1.55, 30.6], t: [6.7, 3.2, 19.4], f: 62 } },
    { a: { e: [6.4, 1.5, 27.0], t: [6.3, 2.4, 18.6], f: 68 }, b: { e: [6.4, 1.5, 26.6], t: [6.3, 2.35, 18.6], f: 68 } }] },
  { id: 'llegada', z: 12, lv: 0, pa: true, n: 'Sala, comedor y cocina', area: '63.66', plafon: '2.55 y 5.35 m', frase: 'Tres lugares en uno solo, y el jardín al fondo.', tomas: [
    { a: { e: [1.4, 1.5, 11.6], t: [6.6, 1.2, 7.2], f: 76 }, b: { e: [1.4, 1.5, 11.3], t: [6.6, 1.38, 7.0], f: 76 }, corte: ['x', 1.56],
      m: { a: { e: [1.5, 1.5, 11.55], t: [5.2, 1.3, 6.4], f: 72 }, b: { e: [1.5, 1.5, 11.45], t: [6.7, 1.3, 8.0], f: 72 } } },
    { a: { e: [8.8, 1.55, 11.2], t: [3.2, 1.2, 6.2], f: 72 }, b: { e: [7.7, 1.55, 11.4], t: [3.4, 1.2, 5.2], f: 72 } }] },
  { id: 'sala', z: 12, lv: 0, pa: true, tomas: [
    { a: { e: [2.6, 1.45, 10.0], t: [4.7, 2.0, 4.9], f: 72 }, b: { e: [3.6, 1.45, 10.2], t: [4.6, 2.0, 4.9], f: 72 }, corte: ['y', 8.05] },
    { a: { e: [8.7, 1.6, 6.9], t: [2.2, 2.0, 5.9], f: 72 }, b: { e: [8.7, 1.6, 6.5], t: [2.2, 2.2, 5.9], f: 72 } }] },
  { id: 'comedor', z: 11, lv: 0, tomas: [
    { a: { e: [8.0, 1.45, 9.3], t: [3.3, 1.1, 10.2], f: 68 }, b: { e: [7.4, 1.45, 8.2], t: [3.4, 1.1, 10.2], f: 68 } },
    { a: { e: [.5, 1.45, 9.0], t: [5.2, 1.0, 10.3], f: 68 }, b: { e: [.5, 1.45, 9.4], t: [5.2, 1.0, 10.2], f: 68 }, corte: ['x', 1.96] }] },
  { id: 'cocina', z: 13, lv: 0, tomas: [
    { a: { e: [6.3, 1.5, 6.7], t: [10.6, 1.1, 5.0], f: 66 }, b: { e: [6.2, 1.5, 5.5], t: [10.6, 1.1, 5.1], f: 66 } },
    { a: { e: [11.1, 1.5, 8.6], t: [10.2, 1.0, 4.6], f: 70 }, b: { e: [10.7, 1.5, 8.6], t: [10.2, 1.0, 4.6], f: 70 }, corte: ['y', 6.98] }] },
  { id: 'jardin', z: 16, lv: 0, tomas: [
    { a: { e: [9.9, 1.5, 2.8], t: [3.4, 1.3, 1.6], f: 66 }, b: { e: [9.7, 1.5, 1.6], t: [3.4, 1.3, 1.7], f: 66 }, corte: ['x', 8.55] },
    { a: { e: [5.0, 1.5, -.9], t: [4.7, 1.9, 4], f: 76 }, b: { e: [4.6, 1.5, -.9], t: [4.6, 1.9, 4], f: 76 }, corte: ['y', .8], pa: true }] },
  { id: 'estudio', z: 4, lv: 0, tomas: [
    { a: { e: [5.0, 1.5, 17.9], t: [3.2, 1.1, 13.4], f: 68 }, b: { e: [3.8, 1.5, 18.1], t: [3.4, 1.1, 13.4], f: 68 }, corte: ['y', 16.2] },
    { a: { e: [4.25, 1.5, 11.1], t: [3.85, 1.0, 15.2], f: 70 }, b: { e: [4.0, 1.5, 11.1], t: [3.85, 1.0, 15.2], f: 70 }, corte: ['y', 12.74] }] },
  { id: 'escalera', z: 10, lv: 0, pa: true, tomas: [
    { a: { e: [5.8, 1.5, 11.1], t: [10.4, 1.5, 9.9], f: 70 }, b: { e: [5.8, 1.5, 9.9], t: [10.4, 1.6, 9.9], f: 70 } },
    { a: { e: [6.9, 1.6, 9.0], t: [3.9, -.5, 5.0], f: 74 }, b: { e: [6.5, 1.6, 8.9], t: [3.9, -.5, 5.0], f: 74 }, corte: ['y', 8.0], lv: 1 }] },
  { id: 'salatv', z: 18, lv: 1, tomas: [
    { a: { e: [7.6, 1.5, 11.0], t: [3.0, .95, 9.8], f: 68 }, b: { e: [7.5, 1.5, 9.8], t: [3.1, .95, 9.9], f: 68 } },
    { a: { e: [5.7, 1.5, 12.8], t: [3.9, .95, 8.4], f: 70 }, b: { e: [5.3, 1.5, 12.8], t: [3.9, .95, 8.4], f: 70 }, corte: ['y', 11.3] }] },
  { id: 'recamara1', z: 22, lv: 1, tomas: [
    { a: { e: [4.6, 1.5, 15.4], t: [8.8, .95, 16.5], f: 68 }, b: { e: [4.6, 1.5, 16.6], t: [8.8, .95, 16.4], f: 68 }, corte: ['x', 6.14] },
    { a: { e: [9.0, 1.5, 12.7], t: [7.2, 1.05, 17.2], f: 70 }, b: { e: [8.6, 1.5, 12.7], t: [7.2, 1.05, 17.2], f: 70 }, corte: ['y', 14.2] }] },
  { id: 'bano1', z: 24, lv: 1, tomas: [
    { a: { e: [7.4, 1.6, 17.8], t: [11.7, 1.03, 18.45], f: 58 }, b: { e: [7.4, 1.6, 18.3], t: [11.7, .97, 18.4], f: 57 }, corte: ['x', 9.985] },
    { a: { e: [10.6, 1.5, 21.4], t: [11.3, 1.0, 17.6], f: 68 }, b: { e: [10.9, 1.5, 21.4], t: [11.3, 1.0, 17.6], f: 68 }, corte: ['y', 19.7] }] },
  { id: 'recamara2', z: 19, lv: 1, tomas: [
    { a: { e: [5.2, 1.5, 17.3], t: [3.7, .95, 13.0], f: 68 }, b: { e: [4.6, 1.5, 17.5], t: [4.0, .95, 13.0], f: 68 }, corte: ['y', 15.7] },
    { a: { e: [.9, 1.5, 14.7], t: [4.4, .95, 14.0], f: 72 }, b: { e: [.9, 1.5, 14.3], t: [4.4, .95, 14.1], f: 70 }, corte: ['x', 2.0] }] },
  { id: 'recamara3', z: 26, lv: 1, tomas: [
    { a: { e: [6.4, 1.5, 4.8], t: [10.8, .95, 5.9], f: 68 }, b: { e: [6.4, 1.5, 6.0], t: [10.8, .95, 5.9], f: 68 }, corte: ['x', 7.96] },
    { a: { e: [10.6, 1.5, 8.7], t: [9.6, 1.0, 4.0], f: 70 }, b: { e: [10.2, 1.5, 8.7], t: [9.6, 1.0, 4.0], f: 70 }, corte: ['y', 7.5] }] },
  { id: 'asador', z: 35, lv: 2, n: 'Asador, bar y comedor', area: '27.29', plafon: 'pérgola y cielo abierto', frase: 'Piedra, sombra de pérgola y una mesa para cuatro al aire libre.', tomas: [
    { a: { e: [5.1, 1.6, 13.5], t: [3.4, 1.0, 7.2], f: 68 }, b: { e: [3.9, 1.6, 13.6], t: [3.6, 1.0, 7.2], f: 68 } },
    { a: { e: [4.5, 1.6, 2.4], t: [3.5, .9, 8.0], f: 72 }, b: { e: [4.1, 1.6, 2.4], t: [3.5, .9, 8.0], f: 72 }, corte: ['y', 3.74] }] },
  { id: 'jacuzzi', z: 38, lv: 2, tomas: [
    { a: { e: [11.5, 1.7, 9.5], t: [9.8, .6, 5.0], f: 72 }, b: { e: [10.5, 1.7, 9.7], t: [9.8, .6, 5.0], f: 72 }, corte: ['y', 7.95] },
    { a: { e: [6.9, 1.75, 4.5], t: [11.0, .5, 5.4], f: 70 }, b: { e: [6.9, 1.75, 5.1], t: [11.0, .5, 5.0], f: 70 }, corte: ['x', 7.5] }] },
  { id: 'salaext', z: 39, lv: 2, tomas: [
    { a: { e: [5.5, 1.6, 12.1], t: [3.1, .7, 16.3], f: 68 }, b: { e: [4.3, 1.6, 11.9], t: [3.2, .7, 16.3], f: 68 } },
    { a: { e: [5.7, 1.6, 15.5], t: [2.5, .7, 16.6], f: 68 }, b: { e: [5.6, 1.6, 15.9], t: [2.5, .7, 16.6], f: 68 } }] },
  { id: 'noche', z: null, lv: 0, noche: true, tomas: [
    { a: { e: [11.3, 1.9, 32.4], t: [6.4, 3.5, 18.8], f: 58 }, b: { e: [10.2, 1.8, 32.2], t: [6.4, 3.5, 18.8], f: 58 } },
    { a: { e: [3.4, 1.6, 27.0], t: [6.8, 2.9, 19.4], f: 68 }, b: { e: [3.8, 1.6, 26.8], t: [6.8, 2.9, 19.4], f: 68 } }] }
];

export const SUELTAS = {
  0: { a: { e: [3.4, 1.5, 22.0], t: [2.9, 1.25, 18.6], f: 70 }, b: { e: [2.5, 1.5, 22.0], t: [2.9, 1.25, 18.6], f: 70 }, corte: ['y', 19.8] },
  1: { a: { e: [.85, 1.5, 18.6], t: [.75, 1.1, 10], f: 66 }, b: { e: [.85, 1.5, 17.7], t: [.75, 1.1, 9.1], f: 66 } },
  2: { a: { e: [6.36, 1.5, 19.7], t: [6.4, 1.35, 13.9], f: 70 }, b: { e: [6.36, 1.5, 18.8], t: [6.4, 1.35, 13.9], f: 70 } },
  3: { a: { e: [7.7, 1.5, 9.8], t: [7.3, 1.15, 13.4], f: 72 }, b: { e: [6.8, 1.5, 9.8], t: [7.5, 1.15, 13.4], f: 72 } },
  5: { a: { e: [4.8, 1.5, 15.2], t: [4.45, 1.1, 17.8], f: 72 }, b: { e: [4.2, 1.5, 15.2], t: [4.5, 1.1, 17.8], f: 72 }, corte: ['y', 16.75] },
  6: { a: { e: [2.1, 1.5, 14.8], t: [2.2, 1.1, 18.0], f: 46 }, b: { e: [2.3, 1.5, 14.8], t: [2.2, 1.1, 18.0], f: 46 }, corte: ['y', 16.85] },
  7: { a: { e: [9.4, 1.6, 11.7], t: [9.6, 1.15, 17.0], f: 68 }, b: { e: [10.2, 1.6, 11.7], t: [9.5, 1.15, 17.0], f: 68 }, corte: ['y', 14.3] },
  8: { a: { e: [12.0, 1.55, 14.5], t: [11.45, 1.2, 12.2], f: 66 }, b: { e: [11.85, 1.55, 14.4], t: [11.4, 1.2, 12.2], f: 66 }, corte: ['y', 13.72] },
  9: { a: { e: [7.7, 1.5, 12.6], t: [10.4, 1.1, 12.8], f: 72 }, b: { e: [7.7, 1.5, 13.1], t: [10.4, 1.1, 12.8], f: 72 }, corte: ['x', 9.2] },
  14: { a: { e: [10.0, 1.5, 7.95], t: [12.3, 1.2, 7.55], f: 74 }, b: { e: [9.8, 1.5, 7.8], t: [12.3, 1.2, 7.6], f: 74 } },
  15: { a: { e: [11.3, 1.5, 4.0], t: [10.8, 1.05, .6], f: 72 }, b: { e: [10.4, 1.5, 4.0], t: [10.8, 1.05, .6], f: 72 }, corte: ['y', 2.46] },
  17: { a: { e: [7.6, 1.5, 7.4], t: [7.4, 1.2, 12.6], f: 70 }, b: { e: [6.9, 1.5, 7.4], t: [7.5, 1.2, 12.6], f: 70 }, corte: ['y', 8.36] },
  20: { a: { e: [2.9, 1.5, 19.6], t: [2.67, 1.1, 16.8], f: 72 }, b: { e: [2.3, 1.5, 19.6], t: [2.67, 1.1, 16.8], f: 72 }, corte: ['y', 17.9] },
  21: { a: { e: [11.2, 1.5, 10.4], t: [10.8, 1.1, 13.4], f: 68 }, b: { e: [11.0, 1.5, 10.4], t: [10.8, 1.1, 13.4], f: 68 }, corte: ['y', 11.92] },
  23: { a: { e: [8.4, 1.5, 15.0], t: [11.4, 1.1, 15.3], f: 60 }, b: { e: [8.4, 1.5, 15.3], t: [11.4, 1.1, 15.3], f: 60 }, corte: ['x', 9.92] },
  25: { a: { e: [9.4, 1.5, 19.2], t: [6.4, 1.0, 19.0], f: 70 }, b: { e: [9.0, 1.5, 19.3], t: [6.3, 1.0, 18.9], f: 70 } },
  27: { a: { e: [8.6, 1.5, 2.6], t: [11.8, 1.1, 2.6], f: 50 }, b: { e: [8.6, 1.5, 2.85], t: [11.8, 1.1, 2.6], f: 50 }, corte: ['x', 10.5] },
  28: { a: { e: [9.6, 1.5, 5.3], t: [8.9, 1.0, 2.3], f: 70 }, b: { e: [8.7, 1.5, 5.3], t: [9.0, 1.0, 2.3], f: 70 } },
  29: { a: { e: [6.5, 1.5, .9], t: [10.4, 1.05, .95], f: 50 }, b: { e: [6.8, 1.5, .9], t: [10.4, 1.05, .95], f: 50 }, corte: ['x', 7.85] },
  30: { a: { e: [6.7, 1.5, 6.9], t: [7.5, 1.1, 11.6], f: 70 }, b: { e: [7.6, 1.5, 6.9], t: [7.4, 1.1, 11.6], f: 70 }, corte: ['y', 8.5] },
  31: { a: { e: [10.8, 1.5, 15.4], t: [10.45, 1.05, 12.1], f: 72 }, b: { e: [10.1, 1.5, 15.4], t: [10.45, 1.05, 12.1], f: 72 }, corte: ['y', 13.72] },
  32: { a: { e: [4.4, 1.5, 14.2], t: [7.1, 1.1, 14.25], f: 46 }, b: { e: [4.6, 1.5, 14.3], t: [7.1, 1.1, 14.25], f: 46 }, corte: ['x', 6.05] },
  33: { a: { e: [9.7, 1.5, 17.9], t: [10.9, 1.0, 14.6], f: 72 }, b: { e: [10.6, 1.5, 17.9], t: [10.8, 1.0, 14.6], f: 72 }, corte: ['y', 16.3] },
  34: { a: { e: [10.8, 1.5, 15.75], t: [7.9, 1.1, 15.7], f: 38 }, b: { e: [10.8, 1.5, 15.85], t: [7.9, 1.1, 15.7], f: 38 }, corte: ['x', 8.92] },
  36: { a: { e: [5.1, 1.55, 8.1], t: [2.2, .9, 5.4], f: 68 }, b: { e: [4.4, 1.55, 8.6], t: [2.2, .9, 5.4], f: 68 } },
  37: { a: { e: [2.5, 1.55, 7.3], t: [6.0, .95, 4.7], f: 68 }, b: { e: [3.3, 1.55, 7.9], t: [6.0, .95, 4.7], f: 68 } }
};

/* Maquetas: la planta en 3/4, sin techo, girando despacio. az: hacia dónde queda la cámara (grados: 90 = calle, 180 = poniente) · el: altura · r: distancia */
export const MAQUETAS = [
  { c: [6.2, .3, 11.2], az: [128, 96], el: [52, 48], r: [35, 33], f: 39, techo: 2.42 },
  { c: [6.2, -.4, 10.8], az: [52, 84], el: [52, 48], r: [35, 33], f: 39, techo: 2.25 },
  { c: [6.4, -1, 11.4], az: [128, 96], el: [50, 45], r: [35, 33], f: 39, techo: 2.12 }
];

/* A qué estación pertenece cada espacio (para volver de «Caminar libre» al lugar correcto) */
const CERCA = { 0: 'fachada', 1: 'fachada', 2: 'fachada', 3: 'llegada', 5: 'estudio', 6: 'estudio', 7: 'estudio', 8: 'estudio', 9: 'escalera', 12: 'sala', 14: 'cocina', 15: 'cocina', 17: 'salatv', 20: 'recamara2', 21: 'salatv', 23: 'recamara1', 25: 'recamara1', 27: 'recamara3', 28: 'recamara3', 29: 'recamara3', 30: 'asador', 31: 'asador', 32: 'asador', 33: 'salaext', 34: 'salaext', 36: 'asador', 37: 'asador' };

/* ---------- del guion a la línea de tiempo ---------- */
const FUND = .36, FUND2 = .24;   // fundido entre espacios y entre las dos tomas de un mismo espacio
const TOPE = .78;   // metros por pantalla
const JUNTO = 1.1;   // lo más que se separa del corte la cámara, de pie
const VISTA = 3.1, SEGUNDA = .85, MAQ = 2.35;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, suave = t => t * t * (3 - 2 * t);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// avance de una toma: casi quieta, arranca, recorre y se asienta. La velocidad nunca cambia de golpe
function perfil(q, v0 = .09, v1 = .12) {
  const n = 128, W = new Float32Array(n + 1), v = t => (v0 + (1 - v0) * suave(clamp((t - q) / .2))) * (v1 + (1 - v1) * suave(clamp((1 - t) / .16)));
  for (let i = 1; i <= n; i++) W[i] = W[i - 1] + (v((i - 1) / n) + v(i / n)) / 2;
  for (let i = 1; i <= n; i++) W[i] /= W[n]; return W;
}
const lee = (W, t) => { const x = clamp(t) * (W.length - 1), i = Math.min(W.length - 2, x | 0); return lerp(W[i], W[i + 1], x - i); };
const mez = (A, B, w) => A.map((v, i) => lerp(v, B[i], w));

export function crearGuion(NIV) {
  const T = []; let u = 0;
  const abs = (P, y0) => ({ e: [P.e[0], y0 + P.e[1], P.e[2]], t: [P.t[0], y0 + P.t[1], P.t[2]], f: P.f });
  // de pie no cabe el cuarto a lo ancho: la cámara se queda en medio y barre de lado a lado. Con recorte se acerca al corte, para que no asomen la losa ni la planta de abajo
  const dePie = (A, B, k, corte, barre, lado) => {
    const e = mez(A.e, B.e, .5), t = mez(A.t, B.t, .5), an = Math.atan2(t[2] - e[2], t[0] - e[0]), d = Math.hypot(t[0] - e[0], t[2] - e[2]), o = [...e];
    if (corte) { const j = corte[0] === 'x' ? 0 : 2, q = e[j] - corte[1]; o[j] = corte[1] + Math.sign(q) * Math.min(Math.abs(q), JUNTO); }
    const mira = g => [o[0] + Math.cos(an + g) * d, t[1], o[2] + Math.sin(an + g) * d], v = [Math.sin(an) * .22 * lado, 0, -Math.cos(an) * .22 * lado];
    return k ? { e: [o[0] - v[0], o[1], o[2] - v[2]], t: mira(barre * lado), f: 80 } : { e: [o[0] + v[0], o[1], o[2] + v[2]], t: mira(-barre * .8 * lado), f: 80 };
  };
  const toma = (s, o) => {   // prepara una toma: poses absolutas, corte con su sentido y avance
    const lv = s.lv ?? o.lv, y0 = NIV[lv], A = abs(s.a, y0), B = abs(s.b, y0), lado = s.lado || 1, barre = o.corta ? .12 : .3;
    const m = s.m || {}, Am = m.a ? abs(m.a, y0) : dePie(A, B, 0, s.corte, barre, lado), Bm = m.b ? abs(m.b, y0) : dePie(A, B, 1, s.corte, barre, lado);
    const c = s.corte && { eje: s.corte[0], v: s.corte[1], s: (s.corte[0] === 'x' ? s.a.t[0] : s.a.t[2]) > s.corte[1] ? 1 : -1 };
    return { tipo: 'toma', ...o, lv, pa: s.pa ?? o.pa, A, B, Am, Bm, corte: c || null };
  };
  const pon = (t, d) => { t.u0 = u; t.u1 = u += d; t.i = T.length; T.push(t); return t; };

  pon({ tipo: 'portada', ext: true, lv: 0 }, 2);
  const f0 = toma(ESTACIONES[0].tomas[0], { lv: 0 });
  pon({ tipo: 'vuelo', ext: true, lv: 0, pts: [{ w: 1 }, { e: [13.2, 11.2, 37.5], t: [6.2, 3.2, 15.5], f: 54 }, { ...f0.A }], ptm: [{ w: 1 }, { e: [13.2, 11.2, 37.5], t: [6.2, 3.2, 15.5], f: 58 }, { ...f0.Am }] }, 1.5);
  const antesDe = { llegada: 0, salatv: 1, asador: 2 };   // la maqueta de cada planta va justo antes de su primera estación
  ESTACIONES.forEach((E, est) => {
    const l = antesDe[E.id];
    if (l !== undefined) { const M = MAQUETAS[l]; pon({ tipo: 'maqueta', lv: l, M, techo: NIV[l] + M.techo, fund: FUND, perf: perfil(0, .8, .5) }, FUND + MAQ); }
    E.tomas.forEach((s, j) => {
      const fund = est === 0 && j === 0 ? 0 : j ? FUND2 : FUND, d = fund + (s.d || (j ? SEGUNDA : VISTA));
      const t = pon(toma(s, { est, j, z: E.z, lv: E.lv, pa: E.pa, ext: est === 0 || !!E.noche, noche: !!E.noche, fund, corta: j > 0 }), d);
      t.quieta = j ? fund : fund + (s.q ?? 1.2); t.perf = perfil(j ? fund / d * .6 : t.quieta / d);
    });
  });
  const fin = T[T.length - 1];
  pon({ tipo: 'regreso', ext: true, lv: 0, noche: true, pts: [fin.B, { w: 1 }], ptm: [fin.Bm, { w: 1 }] }, .8);
  pon({ tipo: 'lamina', ext: true, lv: 0, noche: true }, .7);
  pon({ tipo: 'rollo', ext: true, lv: 0, noche: true }, .85);
  pon({ tipo: 'mesa', ext: true, lv: 0, noche: true }, .6);
  T.forEach(t => { t.p0 = t.u0 / u; t.p1 = t.u1 / u; });

  const enU = v => { let a = 0, b = T.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (T[m].u0 <= v) a = m; else b = m - 1; } return T[a]; };
  // pose de una toma en w (0 a 1): gira alrededor de lo que mira, así el cuarto se queda en el centro
  const giro = (A, B, w) => {
    const t = mez(A.t, B.t, w), ax = A.e[0] - A.t[0], az = A.e[2] - A.t[2], bx = B.e[0] - B.t[0], bz = B.e[2] - B.t[2], ra = Math.hypot(ax, az), rb = Math.hypot(bx, bz), ga = Math.atan2(az, ax), g = ga + wrap(Math.atan2(bz, bx) - ga) * w, r = lerp(ra, rb, w);
    return { e: [t[0] + r * Math.cos(g), lerp(A.e[1], B.e[1], w), t[2] + r * Math.sin(g)], t, f: lerp(A.f, B.f, w), w: 0 };
  };
  const fija = (A, B, w) => ({ e: mez(A.e, B.e, w), t: mez(A.t, B.t, w), f: lerp(A.f, B.f, w), w: 0, v: true });   // v: campo en vertical
  // vuelos: curva suave por sus puntos (Hermite), quieta en los extremos. `dolly` es la pose de la lámina de donde sale o a donde llega
  const vuela = (L, k, dolly) => {
    const P = L.map(p => p.w ? { ...dolly, w: 1 } : { ...p, w: 0 }), n = P.length - 1, x = clamp(k) * n, i = Math.min(n - 1, x | 0), t = x - i, h = (a, b, c, d) => { const m0 = i ? (c - a) / 2 : 0, m1 = i < n - 1 ? (d - b) / 2 : 0, q = t * t, r = q * t; return (2 * r - 3 * q + 1) * b + (r - 2 * q + t) * m0 + (3 * q - 2 * r) * c + (r - q) * m1; };
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)], v = q => b[q].map((_, j) => h(a[q][j], b[q][j], c[q][j], d[q][j]));
    return { e: v('e'), t: v('t'), f: h(a.f, b.f, c.f, d.f), w: h(a.w, b.w, c.w, d.w) };
  };
  const maqueta = (t, k, dePie_, aspecto) => {
    const { M } = t, w = lee(t.perf, k), rad = Math.PI / 180, az = lerp(M.az[0], M.az[1], w) * rad, baja = suave(clamp((k - .86) / .14)), el = (lerp(M.el[0], M.el[1], w) - 5 * baja) * rad, r = lerp(M.r[0], M.r[1], w) * (1 - .1 * baja) * (dePie_ ? clamp(.92 / aspecto, 1, 2.1) : clamp(1.33 / aspecto, 1, 1.3)), y = NIV[t.lv] + M.c[1];
    return { e: [M.c[0] + r * Math.cos(el) * Math.cos(az), y + r * Math.sin(el), M.c[2] + r * Math.cos(el) * Math.sin(az)], t: [M.c[0], y, M.c[2]], f: M.f, w: 0, v: true };
  };
  function pose(t, k, dePie_, o = {}) {   // k: avance dentro del tramo (0 a 1)
    if (t.pts) return { ...vuela(dePie_ ? t.ptm : t.pts, k, o.dolly), v: dePie_ };
    if (t.tipo === 'maqueta') return maqueta(t, k, dePie_, o.aspecto || 1.33);
    if (!t.A) return null; const w = lee(t.perf, k); return dePie_ ? fija(t.Am, t.Bm, w) : giro(t.A, t.B, w);
  }
  // tope de velocidad: si una toma pasa de TOPE metros por pantalla, su recorrido se acorta en la misma proporción
  T.forEach(t => { if (!t.A) return; const n = 200, d = (t.u1 - t.u0) / n, tope = (A, B, paso) => { let v = 0, a = paso(A, B, lee(t.perf, 0)); for (let i = 1; i <= n; i++) { const b = paso(A, B, lee(t.perf, i / n)); v = Math.max(v, Math.hypot(...b.e.map((q, j) => q - a.e[j])) / d); a = b; } return v > TOPE ? paso(A, B, TOPE / v) : B; }; t.B = tope(t.A, t.B, giro); t.Bm = tope(t.Am, t.Bm, fija); });

  const sueltas = {}; Object.entries(SUELTAS).forEach(([z, s]) => { z = +z; const t = toma(s, { z, lv: z < 17 ? 0 : z < 30 ? 1 : 2, ext: false, suelta: true, pa: z < 3 }); t.fund = 0; t.perf = perfil(.12); sueltas[z] = t; });
  const estDe = {}; ESTACIONES.forEach((E, i) => { if (E.z !== null && !(E.z in CERCA)) estDe[E.z] = i; }); Object.entries(CERCA).forEach(([z, id]) => { estDe[z] = ESTACIONES.findIndex(E => E.id === id); });
  const primera = i => T.find(t => t.est === i && t.j === 0);
  return { T, UU: u, enU, enP: p => enU(p * u), pose, sueltas, estDe, primera, maq: l => T.find(t => t.tipo === 'maqueta' && t.lv === l), ESTACIONES,
    // donde se detiene un salto a una estación: la vista completa, ya sin fundido
    pEst: i => { const t = primera(i); return (t.u0 + t.fund + (i && i < ESTACIONES.length - 1 ? .35 : 1)) / u; }, pMaq: l => { const t = T.find(q => q.tipo === 'maqueta' && q.lv === l); return (t.u0 + FUND + 1.35) / u; } };
}
