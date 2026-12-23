// Fase 0 (contra ARQ-01..04): lo que el bloque de casa.js no describe. Hojas de puerta, barandal de la escalera, impermeabilización de azotea y terraza,
// ducto, vaso del jacuzzi, jardinera, muebles fijos, muebles y jardín. Todo en coordenadas de plano (x, y) y altura h; cada pieza lleva sus semanas.
// Se une por material (una malla por material y conjunto), así las llamadas de dibujo casi no crecen.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { stamp, fall, merge, addMesh, worldUV, canopy, DM } from './world.js';
import { DOORS, JAC, DUCTO, F1, F2, F3, CX, CZ } from './casa.js';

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
  // marco local de un mueble: (x, y) = su espalda contra el muro, (fx, fy) = hacia dónde da el frente; u hacia el frente, v a lo ancho
  const frame = (x, y, fx, fy, base) => {
    const P = (u, v) => [x + fx * u - fy * v, y + fy * u + fx * v];
    return {
      box: (mat, u0, u1, v0, v1, h0, h1, wk, out, draw) => { const a = P(u0, v0), b = P(u1, v1); return box(mat, Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), base + h0, base + h1, wk, out, draw); },
      cyl: (mat, u, v, h0, h1, r, wk, seg, r1) => cyl(mat, ...P(u, v), base + h0, base + h1, r, wk, 0, true, seg, r1),
      rod: (mat, a, b, r, wk) => rod(mat, [...P(a[0], a[1]), base + a[2]], [...P(b[0], b[1]), base + b[2]], r, wk),
    };
  };

  // ================================================================ puertas (B13), semanas 32.8 a 34
  FL = 0.3;
  // abiertas: las del recorrido (por la bisagra, en plano); entornadas: las de los baños; las demás, cerradas
  {
    const ABIERTAS = [[6.91, 13.86], [5.79, 11.85], [9.03, 3.58], [9.03, 0.15], [7.64, 8.23], [5.79, 12.01], [5.86, 13.84]];
    const BANOS = [[7.64, 1.8], [9.21, 11.94], [9.9, 16.14], [9.0, 11.86]];
    for (const d of DOORS) {
      const dx = d.b[0] - d.a[0], dy = d.b[1] - d.a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      // la de cocina–jardín (9.03, 3.58) abría justo frente al paso y tapaba la cocina: bisagra del otro lado y abatida contra la fachada
      const flip = d.type === 'ext' && d.base < 1 && Math.abs(d.a[0] - 9.03) < 0.01 && Math.abs(d.a[1] - 3.65) < 0.01;
      const hr = flip || d.type === 'doorR' || d.type === 'main', hu = hr ? d.o1 : d.o0, s = hr ? -1 : 1, w = d.o1 - d.o0;
      const hx = d.a[0] + ux * hu - (flip ? 0.13 : 0), hy = d.a[1] + uy * hu, near = (l) => d.base < 5 && l.some(([x, y]) => Math.hypot(x - hx, y - hy) < 0.12);
      const ang = flip ? Math.PI + 0.03 : near(ABIERTAS) ? d.ang : near(BANOS) ? d.ang * 0.28 : 0;
      const vx = Math.cos(ang) * ux + Math.sin(ang) * uy, vz = Math.cos(ang) * uy - Math.sin(ang) * ux, th = Math.atan2(-vz, vx);
      const wk = 32.8 + 0.9 * sOf(hy) + (d.base > 5 ? 0.3 : d.base > 2 ? 0.2 : 0), wood = d.type === 'main' || d.type === 'ext';
      const put = (mat, gw, gh, gt, lx, ly, lz) => {
        const g = new THREE.BoxGeometry(gw, gh, gt); g.translate(s * lx, ly, lz); g.rotateY(th); g.translate(X(hx), d.base, Z(hy));
        add(mat, g, wk);
      };
      const hl = d.hd - 0.055, t = d.type === 'main' ? 0.06 : 0.042;
      put(wood ? 'walnut' : 'white', w - 0.09, hl - 0.012, t, w / 2, (hl + 0.012) / 2, 0);
      for (const k of [-1, 1]) { put('steel', 0.13, 0.022, 0.022, w - 0.16, 1.02, k * (t / 2 + 0.035)); put('steel', 0.022, 0.022, 0.03, w - 0.11, 1.02, k * (t / 2 + 0.014)); }
      if (d.type === 'main') put('steel', 0.03, 1.2, 0.02, w - 0.24, 1.1, t / 2 + 0.05);
    }
  }

  // ================================================================ barandal de la escalera (A8): acero y vidrio en el borde del ojo, semanas 30 a 31
  FL = 0.35;
  {
    const tramo = (y, xa, xb, ha, hb, wk) => {   // de (xa, ha) a (xb, hb) = línea de narices; el pasamanos va 0.90 arriba
      const len = Math.abs(xb - xa), slope = (xb > xa ? hb - ha : ha - hb) / len, mid = (xa + xb) / 2;
      const g = new THREE.BoxGeometry(len - 0.06, 0.7, 0.012), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + slope * p.getX(i));
      g.translate(X(mid), (ha + hb) / 2 + 0.46, Z(y)); add('glassR', g, wk + 0.3, 0, false);
      rod('steel', [xa, y, ha + 0.9], [xb, y, hb + 0.9], 0.024, wk, 0, true, 8);
      const n = Math.max(2, Math.round(len / 0.75) + 1);
      for (let i = 0; i < n; i++) { const t = i / (n - 1), x = xa + (xb - xa) * (0.015 + 0.97 * t), h = ha + (hb - ha) * t; box('steel', x - 0.014, x + 0.014, y - 0.022, y + 0.022, h - 0.05, h + 0.895, wk); }
    };
    for (const [y0, alto, wk] of [[0, F1, 30.0], [F1, F2 - F1, 30.4]]) {
      const rh = alto / 17;
      tramo(10.615, 9.29, 11.2, y0 + rh * 0.6, y0 + rh * 7.4, wk);
      tramo(9.455, 11.2, 9.12, y0 + rh * 8.6, y0 + rh * 16.0, wk + 0.2);
      box('glassR', 11.254, 11.266, 9.5, 10.57, y0 + rh * 8 + 0.06, y0 + rh * 8 + 0.84, wk + 0.4, 0, false);
      rod('steel', [11.26, 9.455, y0 + rh * 8 + 0.9], [11.26, 10.615, y0 + rh * 8 + 0.9], 0.024, wk + 0.2, 0, true, 8);
    }
    // guarda del ojo en la llegada de planta alta
    box('glassR', 9.054, 9.066, 9.53, 10.54, F1 + 0.1, F1 + 0.92, 30.8, 0, false);
    rod('steel', [9.06, 9.5, F1 + 0.95], [9.06, 10.57, F1 + 0.95], 0.024, 30.6, 0, true, 8);
    for (const y of [9.5, 10.57]) box('steel', 9.045, 9.075, y - 0.015, y + 0.015, F1, F1 + 0.945, 30.6);
  }

  FL = 0;
  // ================================================================ cubiertas (A13): entortado con pendiente, membrana por franjas y chaflanes, semanas 24.6 a 27
  {
    const JX = [JAC[0][0], JAC[2][0]], JY = [JAC[0][1], JAC[2][1]];
    const MURETE = [11.89, 12.415, 11.82, 13.88];
    const zonas = [
      { h0: F2, slope: 0.005, W0: 25.4, tapa: true, drains: [[1.8, 4.0], [1.8, 17.8], [12.1, 4.0], [12.1, 0.4], [11.9, 20.3]],
        rects: [[1.51, 12.41, 3.73, 8.16], [1.51, 5.69, 8.16, 18.13], [5.69, 7.46, 15.16, 18.13], [4.87, 7.46, 18.13, 20.61], [7.46, 12.41, 16.72, 20.61], [7.63, 12.41, 0.07, 3.57]],
        holes: [[JX[0], JX[1], JY[0], JY[1]]] },
      { h0: F3, slope: 0.01, W0: 25.6, tapa: false, drains: [[12.15, 8.6], [6.1, 14.6], [12.15, 16.3]],
        rects: [[5.865, 12.415, 8.335, 14.985], [7.635, 12.415, 14.985, 16.545]], holes: [MURETE] },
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
      // cuando llega el travertino de la terraza, la membrana ya no se dibuja
      const tapada = (y) => (z.tapa ? 31.9 + 0.8 * sOf(y) + 0.2 : 0);
      for (const r of z.rects) {
        const xs = cuts(r[0], r[1], 0.5, z.holes.flatMap((h) => [h[0], h[1]]));
        const ys = cuts(r[2], r[3], 0.5, [...z.holes.flatMap((h) => [h[2], h[3]]), ...Array.from({ length: n }, (_, k) => ymin + k)]);
        for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
          const xm = (xs[i] + xs[i + 1]) / 2, ym = (ys[j] + ys[j + 1]) / 2;
          if (z.holes.some((h) => xm > h[0] && xm < h[1] && ym > h[2] && ym < h[3])) continue;
          const k = Math.min(n - 1, Math.floor(ym - ymin)), wm = z.W0 + 1.2 * (k + (xs[i] - 1.4) / 11.2) / n;   // un rollo a la vez, de poniente a oriente
          quad('screed', xs[i], xs[i + 1], ys[j], ys[j + 1], H, 0, 24.6 + 0.6 * sOf(ym) + 0.1 * (xm / 12.5), wm + 0.15);
          quad('membrane', xs[i], xs[i + 1], ys[j], ys[j + 1], H, 0.006, wm, tapada(ym));
          if (Math.abs(ys[j] - ymin - k) < 1e-3 && k > 0) quad('seam', xs[i], xs[i + 1], ys[j], ys[j] + 0.07, H, 0.012, wm, tapada(ym));   // traslape
          // el rollo, en la punta del frente
          if (j + 1 < ys.length && Math.abs(ym - (ymin + k + 0.5)) < 0.26) rod('seam', [xs[i + 1], ys[j] - 0.2, H(xs[i + 1], ym) + 0.07], [xs[i + 1], ys[j] + 0.6, H(xs[i + 1], ym) + 0.07], 0.06, wm, wm + 0.6 / (11.2 * n), false, 8);
        }
      }
      for (const [x, y] of z.drains) {
        if (z.tapa) cyl('steel', x, y, F2 + 0.036, F2 + 0.047, 0.075, 32.9, 0, false);
        else cyl('steel', x, y, H(x, y) + 0.01, H(x, y) + 0.022, 0.085, 26.8, 0, false);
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
    const AZ = [[[5.865, 8.335], [12.415, 8.335], 0, 1], [[12.415, 8.335], [12.415, 11.82], -1, 0], [[11.89, 11.82], [11.89, 13.88], -1, 0], [[11.89, 11.82], [12.415, 11.82], 0, -1], [[11.89, 13.88], [12.415, 13.88], 0, 1],
      [[12.415, 13.88], [12.415, 16.545], -1, 0], [[7.635, 16.545], [12.415, 16.545], 0, -1], [[7.635, 14.985], [7.635, 16.545], 1, 0], [[5.865, 14.985], [7.635, 14.985], 0, -1], [[5.865, 8.335], [5.865, 14.985], 1, 0]];
    for (const [a, b, nx, ny] of AZ) { chaflan('screed', a, b, nx, ny, F3, 0, 24.9, 26.75); chaflan('membrane', a, b, nx, ny, F3, 0.009, 26.6, 0); }
    const TE = [[[5.69, 8.16], [12.39, 8.16], 0, -1], [[5.69, 8.16], [5.69, 9.76], -1, 0], [[5.69, 11.1], [5.69, 15.16], -1, 0], [[8.72, 3.73], [12.41, 3.73], 0, 1], [[12.41, 3.73], [12.41, 8.16], -1, 0],
      [[1.51, 14.65], [1.51, 18.13], 1, 0], [[1.51, 18.13], [4.75, 18.13], 0, -1]];
    for (const [a, b, nx, ny] of TE) { chaflan('screed', a, b, nx, ny, F2, 0, 24.8, 26.55); chaflan('membrane', a, b, nx, ny, F2, 0.009, 26.4, 31.9 + 0.8 * sOf((a[1] + b[1]) / 2) + 0.2); }
  }

  // ================================================================ ducto y bajadas (A2, B17)
  {
    // las bajadas suben por el ducto: la sanitaria (con su ventilación) y la pluvial de la azotea
    cyl('pvc', 12.1, 12.8, 2.66, F3 + 0.3, 0.055, (x, y) => 14.0 + 3.0 * Math.max(0, Math.min(1, (y - 2.66) / 5.8)), 0, false, 10);
    cyl('pvc', 12.25, 13.35, 0.02, F3 + 0.02, 0.045, 25.0, 0, false, 10);
    // planta baja: tapa del plafón y muretes que esconden las bajadas
    box('plaster', 11.955, 12.385, 11.905, 13.75, 2.528, 2.54, 26.6, 0, false);
    for (const y of [1.0, 12.8, 17.0]) box('plaster', 11.99, 12.38, y - 0.15, y + 0.15, 0.002, 2.536, 26.3);
    box('plaster', 12.18, 12.38, 13.2, 13.5, 0.002, 2.52, 26.4);
    // planta alta: postes metálicos y panel ligero
    for (const y of [11.88, 12.35, 12.82, 13.3, 13.76]) box('galv', 11.93, 11.965, y - 0.017, y + 0.017, F1, F1 + 2.54, 17.6, 25.5, false);
    box('plaster', 11.918, 11.968, 11.862, 13.778, F1 + 0.004, F1 + 2.545, 25.5);
    // azotea: rejilla sobre el murete
    for (let y = 11.92; y < 13.8; y += 0.12) box('steel', 11.9, 12.4, y, y + 0.035, F3 + 0.506, F3 + 0.524, 26.7);
    for (const x of [11.95, 12.33]) box('steel', x, x + 0.03, 11.9, 13.82, F3 + 0.526, F3 + 0.536, 26.7);
  }

  // ================================================================ jacuzzi (B14): vaso con fondo y brocal; jardinera en L (B3)
  {
    const x0 = JAC[0][0], y0 = JAC[0][1], x1 = JAC[2][0], y1 = JAC[2][1];
    box('conc', x0, x1, y0, y1, F2 - 0.248, F2 - 0.19, 19.9);
    box('plaster', x0, x1, y0, y1, F2 - 0.258, F2 - 0.254, 26.3, 0, false);   // plafón de la recámara 3, sin hueco
    box('tileB', x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, F2 - 0.19, F2 - 0.17, 33.3);
    for (const [a, b, c, d] of [[x0, x0 + 0.02, y0, y1], [x1 - 0.02, x1, y0, y1], [x0 + 0.02, x1 - 0.02, y0, y0 + 0.02], [x0 + 0.02, x1 - 0.02, y1 - 0.02, y1]]) box('tileB', a, b, c, d, F2 - 0.19, F2 - 0.002, 33.4);
    for (const [a, b, c, d] of [[x0 - 0.12, x1 + 0.12, y0 - 0.12, y0], [x0 - 0.12, x1 + 0.12, y1, y1 + 0.12], [x0 - 0.12, x0, y0, y1], [x1, x1 + 0.12, y0, y1]]) { FL = 0.25; box('travertine', a, b, c, d, F2 + 0.002, F2 + 0.14, 33.55); FL = 0; }
    const h0 = F2 + 0.002, h1 = F2 + 0.5;
    for (const [a, b, c, d] of [[7.40, 7.46, 5.45, 6.95], [7.46, 9.0, 6.89, 6.95], [8.94, 9.0, 6.6, 6.89], [7.70, 8.94, 6.6, 6.66], [7.70, 7.76, 5.45, 6.6], [7.46, 7.70, 5.45, 5.51]]) box('plaster', a, b, c, d, h0, h1, 30.0 + 0.3 * sOf(c));
    box('soilPot', 7.46, 7.70, 5.51, 6.89, h0, h1 - 0.06, 33.6); box('soilPot', 7.70, 8.94, 6.66, 6.89, h0, h1 - 0.064, 33.6);
    const mata = (x, y, h, r, mat, wk) => { const g = canopy([[X(x), h, Z(y), r, r * 0.9, r, 26]], r * 0.28, r * 0.5); add(mat, g, wk, 0, false); fall(g, -1, 0.3, [X(x), h - r, Z(y)]); };   // crece
    [[7.58, 5.7], [7.58, 6.15], [7.6, 6.65], [8.05, 6.77], [8.45, 6.77], [8.8, 6.76]].forEach(([x, y], i) => mata(x, y, h1 + 0.08, 0.17, i % 2 ? 'olive' : 'leaf', 33.68 + i * 0.08));
    // ---- jardín (ARQ-01): 4 arbustos en el pasillo poniente y 4 agaves al fondo
    [4.8, 8.2, 11.3, 14.5].forEach((y, i) => { mata(0.55, y, 0.42, 0.42, i % 2 ? 'leafDark' : 'olive', 34.8 + i * 0.15); cyl('bark', 0.55, y, 0, 0.3, 0.035, 34.8 + i * 0.15, 0, false, 6); });
    [[3.8, 2.2], [4.55, 1.75], [6.15, 0.65], [6.85, 1.3]].forEach(([x, y], i) => {
      for (let k = 0; k < 17; k++) {
        const a = k * 2.4 + i, lean = 0.25 + 0.95 * (k / 17), len = 0.62 - 0.12 * (1 - k / 17);
        const g = new THREE.ConeGeometry(0.055, len, 4); g.scale(1, 1, 0.45); g.translate(0, len / 2, 0); g.rotateZ(-lean); g.rotateY(a); g.translate(X(x), 0.01, Z(y));
        add('olive', g, 35.2 + i * 0.15, 0, false); fall(g, -1, 0.3, [X(x), 0.01, Z(y)]);
      }
    });
  }

  // ================================================================ baños, lavado y lavandería (semanas 31 a 34.5)
  FL = 0.25;
  {
    const piso = (x0, x1, y0, y1, base, wk) => { const h = FL; FL = 0; box('porcel', x0, x1, y0, y1, base + 0.006, base + 0.014, wk, 0, false); FL = h; };
    const wc = (x, y, fx, fy, base, wk) => {
      const f = frame(x, y, fx, fy, base);
      f.box('white', 0.015, 0.19, -0.19, 0.19, 0.4, 0.8, wk); f.box('white', 0.01, 0.2, -0.2, 0.2, 0.8, 0.83, wk);
      f.box('white', 0.1, 0.42, -0.11, 0.11, 0.012, 0.3, wk); f.cyl('white', 0.45, 0, 0.012, 0.22, 0.12, wk, 14, 0.14);
      f.cyl('white', 0.45, 0, 0.22, 0.39, 0.14, wk, 16, 0.19); f.box('white', 0.19, 0.4, -0.17, 0.17, 0.3, 0.386, wk);
      f.cyl('ceramic', 0.45, 0, 0.392, 0.415, 0.195, wk, 16);
      f.cyl('steel', 0.1, 0, 0.83, 0.842, 0.03, wk, 8);
    };
    const lavabo = (x, y, fx, fy, w, base, wk, senos = 1) => {
      const f = frame(x, y, fx, fy, base);
      f.box('walnut', 0.015, 0.46, -w / 2, w / 2, 0.32, 0.8, wk); f.box('stone', 0.01, 0.49, -w / 2 - 0.012, w / 2 + 0.012, 0.8, 0.84, wk);
      for (let i = 0; i < senos; i++) {
        const v = senos === 1 ? 0 : (i ? 1 : -1) * w / 4;
        f.cyl('white', 0.26, v, 0.84, 0.95, 0.13, wk, 16, 0.18); f.cyl('ceramic', 0.26, v, 0.95, 0.956, 0.15, wk, 16);
        f.cyl('steel', 0.065, v, 0.84, 1.05, 0.015, wk, 8); f.box('steel', 0.07, 0.19, v - 0.012, v + 0.012, 1.035, 1.055, wk);
      }
      f.box('mirror', 0.012, 0.028, -w / 2 + 0.03, w / 2 - 0.03, 1.1, 1.95, wk + 0.3);
    };
    // regadera: charola, cancel de vidrio (segmento a-b) y brazo con plato saliendo del muro
    const regadera = (tray, cancel, brazo, base, wk) => {
      const [x0, x1, y0, y1] = tray; box('porcel', x0, x1, y0, y1, base + 0.016, base + 0.045, wk);
      const [a, b] = cancel, ax = Math.abs(a[0] - b[0]) < 1e-6;
      const bx = (h0, h1, t, mat, draw) => (ax ? box(mat, a[0] - t, a[0] + t, Math.min(a[1], b[1]), Math.max(a[1], b[1]), h0, h1, wk + 0.4, 0, draw) : box(mat, Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1] - t, a[1] + t, h0, h1, wk + 0.4, 0, draw));
      bx(base + 0.06, base + 2.0, 0.005, 'glassR', false); bx(base + 2.0, base + 2.025, 0.012, 'steel', true); bx(base + 0.045, base + 0.06, 0.012, 'steel', true);
      const [p, q] = brazo; rod('steel', [p[0], p[1], base + 2.12], [q[0], q[1], base + 2.12], 0.012, wk); cyl('steel', q[0], q[1], base + 2.085, base + 2.11, 0.1, wk);
    };
    const azulejo = (x0, x1, y0, y1, base, wk, h = 2.1) => { const f = FL; FL = 0; box('tileB', x0, x1, y0, y1, base + 0.016, base + h, wk, 0, false); FL = f; };

    // PB: medio baño y baño del estudio
    piso(9.11, 10.74, 11.9, 13.74, 0.005, 31.2);
    lavabo(10.745, 12.5, -1, 0, 0.6, 0.005, 33.4); wc(9.66, 13.755, 0, -1, 0.005, 33.6);
    piso(3.19, 5.68, 16.69, 18.1, 0.005, 31.2);
    azulejo(3.182, 3.19, 16.69, 18.1, 0.005, 33.0); azulejo(3.19, 4.12, 18.096, 18.104, 0.005, 33.1);
    regadera([3.2, 4.1, 16.7, 18.09], [[4.13, 16.7], [4.13, 17.45]], [[3.19, 17.4], [3.5, 17.4]], 0.005, 33.3);
    wc(4.62, 18.1, 0, -1, 0.005, 33.6); lavabo(5.35, 18.1, 0, -1, 0.55, 0.005, 33.8);
    // PA: recámara 3, completo y principal (con su tarima de 15 cm, B15)
    piso(7.65, 12.38, 0.11, 1.73, F1, 31.0);
    azulejo(12.38, 12.388, 0.11, 1.73, F1, 33.0); azulejo(10.7, 12.38, 0.104, 0.112, F1, 33.1);
    lavabo(8.8, 1.735, 0, -1, 0.65, F1, 33.5); wc(9.75, 1.735, 0, -1, F1, 33.7);
    regadera([10.7, 12.37, 0.12, 1.72], [[10.68, 0.12], [10.68, 1.0]], [[12.38, 0.9], [12.05, 0.9]], F1, 33.3);
    piso(9.29, 11.9, 11.87, 13.77, F1, 31.1);
    azulejo(10.95, 11.9, 13.766, 13.774, F1, 33.0); azulejo(10.95, 11.9, 11.866, 11.874, F1, 33.1);
    lavabo(9.62, 13.775, 0, -1, 0.55, F1, 33.6); wc(10.42, 13.775, 0, -1, F1, 33.8);
    regadera([10.95, 11.89, 11.89, 13.75], [[10.92, 12.55], [10.92, 13.74]], [[11.91, 13.0], [11.6, 13.0]], F1, 33.4);
    piso(9.9, 12.38, 16.21, 18.19, F1, 31.2);
    box('travertine', 9.9, 12.388, 18.2, 19.825, F1 + 0.003, F1 + 0.15, 31.3);
    azulejo(12.38, 12.388, 18.25, 19.82, F1 + 0.15, 33.1); azulejo(11.2, 12.38, 19.818, 19.826, F1 + 0.15, 33.2);
    lavabo(11.55, 16.205, 0, 1, 1.5, F1, 33.6, 2); wc(12.385, 17.45, -1, 0, F1, 33.9);
    for (let x = 11.15; x < 12.35; x += 0.11) box('walnut', x, x + 0.045, 18.215, 18.245, F1 + 0.15, F1 + 2.1, 33.8);   // celosía
    regadera([11.2, 12.37, 18.28, 19.8], [[11.17, 18.28], [11.17, 19.1]], [[12.38, 19.0], [12.05, 19.0]], F1 + 0.15, 33.5);
    {   // tina exenta
      const g = new THREE.LatheGeometry([[0, 0.02], [0.33, 0.02], [0.4, 0.09], [0.47, 0.56], [0.455, 0.585], [0.42, 0.575], [0.36, 0.16], [0.28, 0.12], [0, 0.12]].map(([a, b]) => new THREE.Vector2(a, b)), 28);
      g.scale(0.8, 1, 1.65); g.translate(X(10.4), F1 + 0.15, Z(19.02)); add('white', g, 34.0);
      cyl('steel', 10.4, 18.33, F1 + 0.15, F1 + 1.05, 0.016, 34.1); box('steel', 10.388, 10.412, 18.33, 18.52, F1 + 1.02, F1 + 1.045, 34.1);
    }
    // terraza: baño
    piso(5.9, 7.49, 13.53, 14.95, F2 + 0.035, 31.9);
    lavabo(7.495, 13.9, -1, 0, 0.5, F2 + 0.035, 34.0); wc(7.495, 14.6, -1, 0, F2 + 0.035, 34.2);
    // lavado (PB) y lavandería (terraza): lavadero, lavadora y secadora con su frente hacia (0, 1)
    const lavar = (xs, y, base, wk) => {
      const f = (x) => frame(x, y, 0, 1, base);
      const s = f(xs[0]); s.box('white', 0.02, 0.55, -0.25, 0.25, 0.68, 0.9, wk); s.box('ceramic', 0.08, 0.5, -0.19, 0.19, 0.9, 0.908, wk);
      for (const u of [0.06, 0.5]) for (const v of [-0.21, 0.21]) s.box('galv', u - 0.018, u + 0.018, v - 0.018, v + 0.018, 0.012, 0.68, wk);
      s.cyl('steel', 0.06, 0, 0.9, 1.1, 0.014, wk, 8); s.box('steel', 0.07, 0.2, -0.012, 0.012, 1.085, 1.105, wk);
      for (let i = 1; i < 3; i++) {
        const m = f(xs[i]);
        m.box('white', 0.02, 0.64, -0.31, 0.31, 0.012, 0.9, wk + 0.1 * i); m.box('galv', 0.641, 0.655, -0.29, 0.29, 0.74, 0.86, wk + 0.1 * i);
        const g = new THREE.TorusGeometry(0.17, 0.03, 8, 20); g.translate(X(xs[i]), base + 0.43, Z(y + 0.66)); add('steel', g, wk + 0.1 * i);
        const d = new THREE.CircleGeometry(0.15, 20); d.translate(X(xs[i]), base + 0.43, Z(y + 0.652)); add('ink', d, wk + 0.1 * i);
      }
    };
    lavar([9.55, 10.6, 11.6], 0.11, 0.005, 34.0);
    lavar([9.7, 10.52, 11.35], 11.815, F2 + 0.035, 34.2);
  }

  // ================================================================ cocina (semanas 35 a 36.5): cubierta del muro oriente con tarja, refrigerador, alacenas y parrilla en la isla
  FL = 0.25;
  {
    box('oak', 11.82, 12.38, 3.7, 6.98, 0.09, 0.86, 35.0); box('ink', 11.88, 12.37, 3.72, 6.96, 0.008, 0.09, 35.0);
    box('stone', 11.8, 12.385, 3.68, 6.995, 0.86, 0.9, 35.3);
    for (let y = 4.34; y < 6.9; y += 0.64) box('ink', 11.814, 11.819, y - 0.004, y + 0.004, 0.11, 0.84, 35.0, 0, false);
    for (let y = 4.02; y < 6.9; y += 0.64) box('steel', 11.795, 11.81, y - 0.09, y + 0.09, 0.74, 0.755, 35.2);
    box('steel', 11.9, 12.3, 4.9, 5.66, 0.902, 0.91, 35.7); box('ink', 11.93, 12.22, 4.94, 5.62, 0.912, 0.916, 35.7);
    cyl('steel', 12.29, 5.28, 0.91, 1.22, 0.018, 35.7); box('steel', 12.08, 12.29, 5.268, 5.292, 1.2, 1.224, 35.7);
    box('oak', 12.02, 12.38, 4.0, 6.96, 1.52, 2.32, 36.1);
    for (let y = 4.74; y < 6.9; y += 0.74) box('ink', 12.012, 12.019, y - 0.004, y + 0.004, 1.54, 2.3, 36.1, 0, false);
    box('galv', 11.68, 12.37, 2.7, 3.6, 0.012, 1.9, 36.0); box('ink', 11.672, 11.679, 2.71, 3.59, 1.19, 1.202, 36.0, 0, false);
    for (const [h0, h1] of [[0.55, 1.1], [1.3, 1.75]]) box('steel', 11.645, 11.67, 3.44, 3.465, h0, h1, 36.0);
    box('ink', 9.98, 10.42, 5.04, 5.74, 0.928, 0.936, 36.2);
    for (const [x, y, r] of [[10.09, 5.2, 0.07], [10.31, 5.2, 0.055], [10.09, 5.56, 0.055], [10.31, 5.56, 0.07]]) { cyl('steel', x, y, 0.942, 0.952, r, 36.2, 0, true, 14); cyl('ink', x, y, 0.953, 0.962, r * 0.55, 36.2, 0, true, 10); }
  }

  // ================================================================ terraza: asador, barra con 3 bancos y sala exterior en L (semanas 32.2 a 33.8)
  {
    const y0 = F2 + 0.041;
    box('plaster', 1.66, 2.2, 3.82, 7.55, y0, y0 + 0.85, 33.15); box('stone', 1.64, 2.24, 3.8, 7.58, y0 + 0.85, y0 + 0.9, 33.22);
    for (const y of [4.55, 5.45, 6.35]) box('walnut', 2.206, 2.216, y - 0.4, y + 0.4, y0 + 0.08, y0 + 0.78, 33.22);
    box('steel', 1.73, 2.14, 6.3, 7.25, y0 + 0.91, y0 + 1.05, 33.32);
    { const g = new THREE.CylinderGeometry(0.2, 0.2, 0.94, 16, 1, false, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); g.translate(X(1.935), y0 + 1.054, Z(6.775)); add('ink', g, 33.32); }
    rod('steel', [2.17, 6.45, y0 + 1.12], [2.17, 7.1, y0 + 1.12], 0.012, 33.32);
    box('steel', 1.78, 2.12, 4.4, 5.0, y0 + 0.902, y0 + 0.91, 33.4); box('ink', 1.81, 2.09, 4.44, 4.96, y0 + 0.912, y0 + 0.916, 33.4);
    cyl('steel', 1.73, 4.7, y0 + 0.9, y0 + 1.18, 0.016, 33.4); box('steel', 1.73, 1.92, 4.69, 4.71, y0 + 1.16, y0 + 1.18, 33.4);
    box('walnut', 5.76, 6.14, 3.86, 5.72, y0, y0 + 1.05, 33.42); box('stone', 5.66, 6.2, 3.82, 5.76, y0 + 1.05, y0 + 1.095, 33.5);
    [4.15, 4.75, 5.35].forEach((y, i) => {
      for (const [dx, dy] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) rod('steel', [5.34 + dx * 1.2, y + dy * 1.2, y0], [5.34 + dx * 0.8, y + dy * 0.8, y0 + 0.72], 0.014, 33.55 + i * 0.06, 0, true);
      cyl('leather', 5.34, y, y0 + 0.72, y0 + 0.78, 0.18, 33.55 + i * 0.06, 0, true, 18);
      cyl('steel', 5.34, y, y0 + 0.26, y0 + 0.275, 0.15, 33.55 + i * 0.06, 0, true, 14);
    });
    // sala en L contra el pretil poniente y el del frente
    box('teak', 1.6, 2.36, 15.55, 17.15, y0 + 0.06, y0 + 0.26, 32.8); box('teak', 1.6, 4.7, 17.151, 18.05, y0 + 0.06, y0 + 0.264, 32.8);
    for (const [x, y] of [[1.68, 15.65], [2.28, 15.65], [1.68, 17.95], [4.62, 17.95], [4.62, 17.23], [2.9, 17.95]]) box('teak', x - 0.03, x + 0.03, y - 0.03, y + 0.03, y0, y0 + 0.06, 32.8);
    box('sofa', 1.8, 2.34, 15.57, 16.35, y0 + 0.264, y0 + 0.43, 32.86); box('sofa', 1.8, 2.34, 16.37, 17.14, y0 + 0.264, y0 + 0.43, 32.86);
    for (const [a, b] of [[1.8, 2.75], [2.77, 3.72], [3.74, 4.68]]) { box('sofa', a, b, 17.17, 17.82, y0 + 0.268, y0 + 0.434, 32.9); box('sofa', a + 0.03, b - 0.03, 17.83, 18.02, y0 + 0.268, y0 + 0.82, 32.96); }
    box('sofa', 1.61, 1.79, 15.57, 17.14, y0 + 0.264, y0 + 0.83, 32.96);
    box('cushionA', 1.8, 1.96, 16.7, 17.08, y0 + 0.432, y0 + 0.75, 33.1); box('cushionC', 3.0, 3.42, 17.68, 17.826, y0 + 0.436, y0 + 0.76, 33.1);
    box('travertine', 2.95, 4.25, 15.75, 16.5, y0 + 0.28, y0 + 0.34, 33.0); for (const x of [3.05, 4.15]) box('teak', x - 0.05, x + 0.05, 15.8, 16.45, y0, y0 + 0.28, 33.0);
    for (const x of [2.95, 4.15]) {
      const f = frame(x, 14.4, 0, 1, y0);
      f.box('teak', 0.02, 0.7, -0.36, 0.36, 0.2, 0.28, 33.02); f.box('sofa', 0.14, 0.68, -0.29, 0.29, 0.284, 0.42, 33.02); f.box('sofa', 0.03, 0.134, -0.29, 0.29, 0.284, 0.76, 33.02);
      for (const v of [-0.335, 0.335]) { f.box('teak', 0.03, 0.69, v - 0.033, v + 0.033, 0.5, 0.54, 33.02); for (const u of [0.07, 0.64]) f.box('teak', u - 0.025, u + 0.025, v - 0.025, v + 0.025, 0.002, 0.498, 33.02); }
    }
    cyl('travertine', 2.05, 15.05, y0, y0 + 0.46, 0.22, 33.15, 0, true, 18);
  }

  // ================================================================ recámaras, vestidores y estudio (semanas 37.5 a 39.2)
  {
    // cama: (x, y) = centro de la cabecera contra su muro, (fx, fy) hacia los pies
    const cama = (x, y, fx, fy, w, base, wk) => {
      const f = frame(x, y, fx, fy, base);
      f.box('walnut', 0.015, 0.09, -w / 2 - 0.1, w / 2 + 0.1, 0.012, 1.0, wk); f.box('walnut', 0.092, 2.08, -w / 2 - 0.03, w / 2 + 0.03, 0.1, 0.3, wk);
      for (const u of [0.18, 2.0]) for (const v of [-w / 2 + 0.05, w / 2 - 0.05]) f.box('ink', u - 0.04, u + 0.04, v - 0.04, v + 0.04, 0.012, 0.1, wk);
      f.box('white', 0.1, 2.05, -w / 2, w / 2, 0.3, 0.5, wk + 0.2);
      f.box('linen', 0.75, 2.065, -w / 2 - 0.014, w / 2 + 0.014, 0.44, 0.525, wk + 0.4);
      for (const v of [-w / 4, w / 4]) f.box('white', 0.14, 0.52, v - w / 5, v + w / 5, 0.5, 0.63, wk + 0.5);
      for (const v of [-w / 2 - 0.35, w / 2 + 0.35]) { f.box('walnut', 0.02, 0.42, v - 0.22, v + 0.22, 0.14, 0.48, wk + 0.3); for (const u of [0.05, 0.39]) f.box('ink', u - 0.02, u + 0.02, v - 0.02, v + 0.02, 0.012, 0.14, wk + 0.3); }
    };
    cama(9.765, 16.75, -1, 0, 1.6, F1 + 0.006, 37.6);
    cama(2.8, 11.87, 0, 1, 1.4, F1 + 0.006, 38.0);
    cama(12.385, 5.75, -1, 0, 1.4, F1 + 0.006, 38.4);
    // clóset de la recámara 3 y repisas con barra de los tres vestidores
    box('walnut', 8.78, 12.38, 7.57, 8.162, F1 + 0.012, F1 + 2.35, 35.6);
    for (let x = 9.38; x < 12.3; x += 0.6) box('ink', x - 0.004, x + 0.004, 7.562, 7.569, F1 + 0.08, F1 + 2.3, 35.6, 0, false);
    const repisas = (x, y, fx, fy, w, wk) => {
      const f = frame(x, y, fx, fy, F1 + 0.006);
      for (let i = 0; i <= 3; i++) { const v = -w / 2 + (w * i) / 3; f.box('oak', 0.012, 0.5, v - 0.012, v + 0.012, 0.012, 2.2, wk); }
      for (const h of [0.08, 1.95]) f.box('oak', 0.014, 0.49, -w / 2 + 0.013, w / 2 - 0.013, h, h + 0.022, wk);
      for (const h of [0.45, 0.8, 1.15]) f.box('oak', 0.014, 0.49, -w / 2 + 0.013, -w / 6 - 0.013, h, h + 0.022, wk);
      f.rod('galv', [0.3, -w / 6, 1.75], [0.3, w / 2, 1.75], 0.012, wk);
      ['linen', 'sofaDark', 'linen', 'cushionC', 'sofaDark', 'white'].forEach((m, i) => { const v = -w / 6 + 0.12 + i * (w * 0.66 - 0.24) / 5; f.box(m, 0.09, 0.5, v - 0.03, v + 0.03, 0.85 + (i % 3) * 0.12, 1.72, wk + 0.8, 0, false); });
    };
    repisas(2.6, 18.105, 0, -1, 2.1, 35.8);
    repisas(12.385, 15.0, -1, 0, 1.9, 36.0);
    repisas(12.385, 2.72, -1, 0, 1.6, 36.2);
    // estudio: escritorio en L y silla
    box('walnut', 1.66, 3.45, 13.85, 14.55, 0.73, 0.775, 38.6); box('walnut', 1.66, 2.3, 14.551, 15.55, 0.73, 0.772, 38.6);
    for (const [x, y] of [[1.72, 13.91], [3.39, 13.91], [3.39, 14.49], [1.72, 15.49], [2.24, 15.49]]) box('steel', x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0.012, 0.73, 38.6);
    box('ink', 2.35, 2.95, 13.98, 14.01, 0.86, 1.22, 39.0); cyl('steel', 2.65, 14.0, 0.778, 0.9, 0.02, 39.0); box('ink', 2.4, 2.9, 14.15, 14.33, 0.778, 0.79, 39.0);
    { const f = frame(2.75, 15.05, 0, -1, 0.006);
      f.cyl('steel', 0, 0, 0.012, 0.05, 0.28, 38.8, 5); f.cyl('steel', 0, 0, 0.05, 0.42, 0.03, 38.8, 8);
      f.box('leather', -0.22, 0.24, -0.24, 0.24, 0.42, 0.5, 38.8); f.box('leather', -0.27, -0.2, -0.22, 0.22, 0.55, 1.05, 38.8); f.box('steel', -0.25, -0.215, -0.04, 0.04, 0.45, 0.62, 38.8); }
  }

  // ================================================================ entrega: dos autos sobrios en la cochera y el acceso pavimentado
  {
    FL = 0;
    const auto = (x, y, paint, wk) => {
      const at = (mat, g, dx, h, dy) => { g.translate(X(x + dx), h, Z(y + dy)); add(mat, g, wk, 0, false); fall(g, 0.15, 0.45); };
      at(paint, new RoundedBoxGeometry(1.8, 0.56, 4.3, 3, 0.2), 0, 0.62, 0);
      at('tyre', new THREE.BoxGeometry(1.7, 0.16, 4.0), 0, 0.33, 0);
      // cabina en talud: vidrio oscuro y toldo del color del auto
      const cab = new THREE.BoxGeometry(1.66, 0.5, 2.5), p = cab.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.84); p.setZ(i, p.getZ(i) * 0.62 - 0.12); }
      cab.computeVertexNormals(); at('ink', cab, 0, 1.14, -0.25);
      at(paint, new RoundedBoxGeometry(1.42, 0.07, 1.55, 2, 0.03), 0, 1.415, -0.37);
      for (const sx of [-0.82, 0.82]) for (const sy of [-1.42, 1.42]) {
        const w = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 20); w.rotateZ(Math.PI / 2); at('tyre', w, sx, 0.335, sy);
        const h = new THREE.CylinderGeometry(0.2, 0.2, 0.232, 14); h.rotateZ(Math.PI / 2); at('galv', h, sx, 0.335, sy);
      }
      for (const sx of [-0.6, 0.6]) { at('white', new THREE.BoxGeometry(0.34, 0.09, 0.03), sx, 0.68, 2.155); at('cap', new THREE.BoxGeometry(0.34, 0.08, 0.03), sx, 0.7, -2.155); }
    };
    auto(8.55, 17.2, 'paint1', 39.15); auto(10.95, 17.0, 'paint2', 39.4);
    box('pave', 5.69, 12.59, 19.95, 23.4, 0.002, 0.014, 38.6, 0, false);
  }

  // una malla por material para la obra, y una sola para la lámina (su material es el mismo para todo): así casi no suben las llamadas.
  // showFrom / hideFrom: fuera de sus semanas la malla ni siquiera se manda a dibujar.
  const solidas = new Set(['paint1', 'paint2', 'tyre', 'walnut', 'white', 'plaster', 'sofa', 'teak', 'stone', 'travertine', 'oak', 'galv', 'linen']);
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
