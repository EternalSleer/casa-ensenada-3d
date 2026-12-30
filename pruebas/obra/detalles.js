// Lo que el bloque de casa.js no describe: la cubierta de la azotea capa por capa (entortado, membrana por rollos, chaflanes y coladeras), el ducto y sus
// bajadas, los muros ligeros de la alacena, los pisos de baño y el medidor. Los muebles, plantas, puertas, barandal y coches los trae muebles.js.
// Todo en coordenadas de plano (x, y) y altura h; cada pieza lleva sus semanas. Se une por material: las llamadas de dibujo casi no crecen.
import * as THREE from 'three';
import { stamp, fall, merge, addMesh, worldUV, DM } from './world.js';
import { TRAGALUZ, DOMO, HC, F1, F2, CX, CZ } from './casa.js';

export function buildDetalles(R) {
  const group = new THREE.Group();
  const lined = {}, plain = {};   // lined: va también a la lámina con trazo delgado; plain: solo en la obra
  const X = (x) => x - CX, Z = (y) => y - CZ;
  const sOf = (y) => Math.max(0, Math.min(1, y / 20.69));

  let FL = 0;   // alto desde el que cae lo que se agrega (solo piezas con semana constante)
  const add = (mat, g, wk, out = 0, draw = true) => {
    if (!g.attributes.normal) g.computeVertexNormals();
    worldUV(g); stamp(g, wk, out);
    if (FL && typeof wk === 'number') fall(g, FL, 0.3);
    const B = draw ? lined : plain; (B[mat] || (B[mat] = [])).push(g);
    return g;
  };
  // caja en plano: x0..x1, y0..y1, altura h0..h1
  const box = (mat, x0, x1, y0, y1, h0, h1, wk, out, draw) => {
    const g = new THREE.BoxGeometry(x1 - x0, h1 - h0, y1 - y0); g.translate(X((x0 + x1) / 2), (h0 + h1) / 2, Z((y0 + y1) / 2));
    return add(mat, g, wk, out, draw);
  };
  const cyl = (mat, x, y, h0, h1, r, wk, out, draw, seg = 12, r1 = r) => {
    const g = new THREE.CylinderGeometry(r1, r, h1 - h0, seg); g.translate(X(x), (h0 + h1) / 2, Z(y));
    return add(mat, g, wk, out, draw);
  };
  // barra entre dos puntos [x, y, h]
  const rod = (mat, a, b, r, wk, out, draw = false, seg = 6) => {
    const A = new THREE.Vector3(X(a[0]), a[2], Z(a[1])), d = new THREE.Vector3(X(b[0]), b[2], Z(b[1])).sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, seg); g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z);
    return add(mat, g, wk, out, draw);
  };

  // ================================================================ cubierta de la azotea (A13): entortado con pendiente, membrana por franjas y chaflanes, semanas 24.6 a 27
  const F3 = F2 + HC + 0.25;   // techo de la caseta
  {
    const HOYOS = [...Object.values(TRAGALUZ).map(([x0, y0, x1, y1]) => [x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1]), [11.89, 12.415, 11.82, 13.88], [7.79, 12.415, 9.44, 11.86]];
    const zonas = [
      { h0: F2, slope: 0.01, W0: 25.4, drains: [[1.8, 4.6], [1.8, 17.8], [12.1, 5.0], [12.1, 0.4], [11.9, 20.2]], rects: [[1.505, 12.415, 4.325, 18.135], [7.635, 12.415, 0.075, 4.325], [4.865, 12.415, 18.135, 20.555]], holes: HOYOS },
      { h0: F3, slope: 0.012, W0: 25.2, drains: [[7.75, 11.9]], rects: [[7.69, 12.59, 9.34, 11.96]], holes: [[DOMO[0] - 0.1, DOMO[2] + 0.1, DOMO[1] - 0.1, DOMO[3] + 0.1]] },
    ];
    const uniq = (l) => [...l].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 1e-3);
    const cuts = (a, b, step, extra) => { const l = [a, b, ...extra.filter((v) => v > a && v < b)]; for (let v = Math.ceil((a + 0.02) / step) * step; v < b - 0.02; v += step) l.push(v); return uniq(l); };
    const quad = (mat, x0, x1, y0, y1, H, dh, wk, out) => {   // cara horizontal con la altura de cada vértice
      const P = [[x0, y0], [x0, y1], [x1, y1], [x0, y0], [x1, y1], [x1, y0]], pos = [];
      for (const [x, y] of P) pos.push(X(x), H(x, y) + dh, Z(y));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      add(mat, g, wk, out, false);
    };
    for (const z of zonas) {
      const H = (x, y) => z.h0 + 0.008 + z.slope * Math.min(3, Math.min(...z.drains.map(([a, b]) => Math.hypot(x - a, y - b))));
      const ymin = Math.min(...z.rects.map((r) => r[2])), ymax = Math.max(...z.rects.map((r) => r[3])), n = Math.ceil((ymax - ymin) / 1.0);
      for (const r of z.rects) {
        const xs = cuts(r[0], r[1], 0.5, z.holes.flatMap((h) => [h[0], h[1]]));
        const ys = cuts(r[2], r[3], 0.5, [...z.holes.flatMap((h) => [h[2], h[3]]), ...Array.from({ length: n }, (_, k) => ymin + k)]);
        for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
          const xm = (xs[i] + xs[i + 1]) / 2, ym = (ys[j] + ys[j + 1]) / 2;
          if (z.holes.some((h) => xm > h[0] && xm < h[1] && ym > h[2] && ym < h[3])) continue;
          const k = Math.min(n - 1, Math.floor(ym - ymin)), wm = z.W0 + 1.2 * (k + (xs[i] - 1.4) / 11.2) / n;   // un rollo a la vez, de poniente a oriente
          quad('screed', xs[i], xs[i + 1], ys[j], ys[j + 1], H, 0, 24.6 + 0.6 * sOf(ym) + 0.1 * (xm / 12.5), wm + 0.15);
          quad('membrane', xs[i], xs[i + 1], ys[j], ys[j + 1], H, 0.006, wm, 0);
          if (Math.abs(ys[j] - ymin - k) < 1e-3 && k > 0) quad('seam', xs[i], xs[i + 1], ys[j], ys[j] + 0.07, H, 0.012, wm, 0);   // traslape
          // el rollo, en la punta del frente
          if (j + 1 < ys.length && Math.abs(ym - (ymin + k + 0.5)) < 0.26) rod('seam', [xs[i + 1], ys[j] - 0.2, H(xs[i + 1], ym) + 0.07], [xs[i + 1], ys[j] + 0.6, H(xs[i + 1], ym) + 0.07], 0.06, wm, wm + 0.6 / (11.2 * n), false, 8);
        }
      }
      for (const [x, y] of z.drains) {
        cyl('steel', x, y, H(x, y) + 0.01, H(x, y) + 0.022, 0.085, 26.8, 0, false);
      }
    }
    // chaflán: prisma triangular al pie de cada muro; (nx, ny) apunta hacia la cubierta
    const chaflan = (mat, a, b, nx, ny, base, off, wk, out) => {
      const pt = (p, d, h) => [X(p[0] + nx * (d + off)), base + h + off, Z(p[1] + ny * (d + off))];
      const q = [pt(a, 0, 0.075), pt(b, 0, 0.075), pt(b, 0.075, 0), pt(a, 0.075, 0)];
      const tri = [q[0], q[2], q[1], q[0], q[3], q[2]], pos = [];
      const e1 = new THREE.Vector3(...q[1]).sub(new THREE.Vector3(...q[0])), e2 = new THREE.Vector3(...q[3]).sub(new THREE.Vector3(...q[0]));
      if (e1.cross(e2).y > 0) tri.reverse();
      for (const v of tri) pos.push(...v);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t); } g.computeVertexNormals(); }
      add(mat, g, wk, out, false);
    };
    const TE = [[[1.505, 4.325], [7.635, 4.325], 0, 1], [[7.635, 0.075], [7.635, 4.325], 1, 0], [[7.635, 0.075], [12.415, 0.075], 0, 1], [[12.415, 0.075], [12.415, 9.44], -1, 0], [[12.415, 13.88], [12.415, 20.555], -1, 0],
      [[4.865, 20.555], [12.415, 20.555], 0, -1], [[4.865, 18.135], [4.865, 20.555], 1, 0], [[1.505, 18.135], [4.865, 18.135], 0, -1], [[1.505, 4.325], [1.505, 18.135], 1, 0], [[7.79, 9.44], [12.415, 9.44], 0, -1], [[7.79, 11.86], [12.415, 11.86], 0, 1]];
    for (const [a, b, nx, ny] of TE) { chaflan('screed', a, b, nx, ny, F2, 0, 24.8, 26.55); chaflan('membrane', a, b, nx, ny, F2, 0.009, 26.4, 0); }
  }

  // ================================================================ ducto y bajadas (A2, B17)
  {
    cyl('pvc', 12.1, 12.8, 3.31, F2 + 0.7, 0.055, (x, y) => 14.0 + 3.0 * Math.max(0, Math.min(1, (y - 3.31) / 3.25)), 0, false, 10);   // sanitaria con su ventilación
    cyl('pvc', 12.25, 13.35, 3.31, F2 + 0.02, 0.045, 25.0, 0, false, 10);
    for (let y = 11.92; y < 13.8; y += 0.12) box('steel', 11.9, 12.4, y, y + 0.035, F2 + 0.506, F2 + 0.524, 26.7);   // rejilla sobre el murete
    for (const x of [11.95, 12.33]) box('steel', x, x + 0.03, 11.9, 13.82, F2 + 0.526, F2 + 0.536, 26.7);
  }

  // ================================================================ alacena en esquina: dos muros cortos y uno en diagonal con su puerta, de panel ligero (semanas 25 a 26)
  {
    const muro = (a, b, o0, o1, hd) => {   // [x, y] a [x, y]; entre o0 y o1 (metros desde a) queda el paso, con dintel desde hd
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), th = -Math.atan2(b[1] - a[1], b[0] - a[0]), hoja = (mat, u0, u1, h0, h1, t, wk, out) => { const g = new THREE.BoxGeometry(u1 - u0, h1 - h0, t); g.translate((u0 + u1) / 2, (h0 + h1) / 2, 0); g.rotateY(th); g.translate(X(a[0]), 0, Z(a[1])); add(mat, g, wk, out); };
      for (const [u0, u1, h0, h1] of o1 ? [[0, o0, 0, 3.00], [o1, L, 0, 3.00], [o0, o1, hd, 3.00]] : [[0, L, 0, 3.00]]) hoja('plaster', u0, u1, h0, h1, 0.1, 25.9);
      for (let u = 0.02; u < L; u += 0.4) if (!o1 || u < o0 || u > o1) hoja('galv', u, u + 0.04, 0.01, 2.98, 0.064, 25.1, 26.1);   // postes metálicos antes del panel
      if (o1) for (const [u0, u1, h0, h1] of [[o0 - 0.05, o0, 0, hd + 0.05], [o1, o1 + 0.05, 0, hd + 0.05], [o0, o1, hd, hd + 0.05]]) hoja('white', u0, u1, h0, h1, 0.128, 32.4);
    };
    muro([10.85, 9.5], [10.85, 8.75]); muro([11.7, 7.9], [12.49, 7.9]); muro([10.85, 8.75], [11.7, 7.9], 0.226, 0.976, 2.2);
    for (const [x, y] of [[10.85, 8.75], [11.7, 7.9]]) cyl('plaster', x, y, 0, 3.00, 0.05, 25.9, 0, true, 20);
  }

  // ================================================================ pisos claros de los baños y grava del pasillo lateral
  for (const [x0, x1, y0, y1, h, wk] of [[1.53, 5.69, 15.785, 17.21, 0, 31.6], [9.105, 10.745, 11.895, 13.76, 0, 31.4], [8.86, 12.39, 5.29, 8.17, F1, 31.2], [1.53, 5.73, 15.66, 18.11, F1, 31.8]]) box('caliza', x0, x1, y0, y1, h + 0.008, h + 0.0115, wk, 0, false);
  box('grava', 0.075, 1.33, 3.66, 17.4, 0.002, 0.008, 33.6, 0, false);

  // una malla por material para la obra, y una sola para la lámina (su material es el mismo para todo): así casi no suben las llamadas.
  // showFrom / hideFrom: fuera de sus semanas la malla ni siquiera se manda a dibujar.
  const solidas = new Set(['white', 'plaster', 'galv']);
  const vivas = (m, g) => {
    const w = g.attributes.aWeek.array, o = g.attributes.aOut.array;
    let w0 = Infinity, w1 = 0, siempre = false;
    for (let i = 0; i < w.length; i++) { w0 = Math.min(w0, w[i]); if (o[i] > 0.5) w1 = Math.max(w1, o[i]); else siempre = true; }
    m.userData.showFrom = w0 - 0.01; if (!siempre) m.userData.hideFrom = w1 + 0.01;
  };
  const dibujo = [];
  for (const k of new Set([...Object.keys(lined), ...Object.keys(plain)])) {
    if (!R[k]) throw new Error('detalles.js: falta el material R.' + k);
    for (const g of lined[k] || []) dibujo.push(g.clone());
    const g = merge([...(lined[k] || []), ...(plain[k] || [])]);
    vivas(addMesh(group, g, { main: R[k], paper: null, nd: null }, { shadow: solidas.has(k), glass: k === 'glassR' }), g);
  }
  addMesh(group, merge(dibujo), { main: null, paper: DM.paper, nd: DM.ndFurn });
  return group;
}
