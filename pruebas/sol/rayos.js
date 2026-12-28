/* Trabajador de rayos: guarda los triángulos en un árbol de cajas (BVH, corte por área) y contesta «¿este punto ve esa dirección?».
   Mensajes: {t:'arbol', tri} → {t:'arbol', arbol}   {t:'carga', arbol}   {t:'rayos', id, P, N, D} → {t:'rayos', id, M}
   M trae un bit por dirección: 1 si la dirección está del lado de la cara y ningún triángulo la tapa. */
let A = null;
function construye(tri) {
  const n = tri.length / 9, id = new Uint32Array(n), c = new Float32Array(n * 3), b = new Float32Array(n * 6), nodos = new Float32Array(Math.max(2, n * 2) * 8), ent = new Uint32Array(nodos.buffer);
  for (let i = 0; i < n; i++) { id[i] = i; for (let a = 0; a < 3; a++) { const p = tri[i * 9 + a], q = tri[i * 9 + 3 + a], r = tri[i * 9 + 6 + a], lo = Math.min(p, q, r), hi = Math.max(p, q, r); b[i * 6 + a] = lo; b[i * 6 + 3 + a] = hi; c[i * 3 + a] = (lo + hi) / 2; } }
  let libre = 1; const pila = [[0, 0, n]], K = 12, area = (l, h) => { const x = h[0] - l[0], y = h[1] - l[1], z = h[2] - l[2]; return x < 0 ? 0 : x * y + y * z + z * x; };
  while (pila.length) {
    const [k, i0, i1] = pila.pop(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9];
    for (let i = i0; i < i1; i++) { const t = id[i]; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], b[t * 6 + a]); hi[a] = Math.max(hi[a], b[t * 6 + 3 + a]); cl[a] = Math.min(cl[a], c[t * 3 + a]); ch[a] = Math.max(ch[a], c[t * 3 + a]); } }
    const o = k * 8; for (let a = 0; a < 3; a++) { nodos[o + a] = lo[a] - 1e-5; nodos[o + 4 + a] = hi[a] + 1e-5; }
    const m = i1 - i0; let me = 1e30, eje = -1, corte = 0;
    if (m > 4) for (let a = 0; a < 3; a++) {
      const w = ch[a] - cl[a]; if (w < 1e-6) continue; const cu = new Uint32Array(K), L = [], H = []; for (let q = 0; q < K; q++) { L.push([1e9, 1e9, 1e9]); H.push([-1e9, -1e9, -1e9]); }
      for (let i = i0; i < i1; i++) { const t = id[i], q = Math.min(K - 1, ((c[t * 3 + a] - cl[a]) / w * K) | 0); cu[q]++; for (let e = 0; e < 3; e++) { if (b[t * 6 + e] < L[q][e]) L[q][e] = b[t * 6 + e]; if (b[t * 6 + 3 + e] > H[q][e]) H[q][e] = b[t * 6 + 3 + e]; } }
      const der = new Float64Array(K); { const l = [1e9, 1e9, 1e9], h = [-1e9, -1e9, -1e9]; let s = 0; for (let q = K - 1; q > 0; q--) { s += cu[q]; for (let e = 0; e < 3; e++) { l[e] = Math.min(l[e], L[q][e]); h[e] = Math.max(h[e], H[q][e]); } der[q] = s * area(l, h); } }
      { const l = [1e9, 1e9, 1e9], h = [-1e9, -1e9, -1e9]; let s = 0; for (let q = 0; q < K - 1; q++) { s += cu[q]; for (let e = 0; e < 3; e++) { l[e] = Math.min(l[e], L[q][e]); h[e] = Math.max(h[e], H[q][e]); } if (!s || s === m) continue; const v = s * area(l, h) + der[q + 1]; if (v < me) { me = v; eje = a; corte = q; } } }
    }
    if (eje < 0) { if (m > 4) { eje = 3; } else { ent[o + 3] = i0; ent[o + 7] = m; continue; } }
    let i = i0, j = i1 - 1; if (eje < 3) { const w = ch[eje] - cl[eje]; while (i <= j) { if (Math.min(K - 1, ((c[id[i] * 3 + eje] - cl[eje]) / w * K) | 0) <= corte) i++; else { const x = id[i]; id[i] = id[j]; id[j--] = x; } } } else i = (i0 + i1) >> 1;
    ent[o + 3] = libre; ent[o + 7] = 0; pila.push([libre, i0, i], [libre + 1, i, i1]); libre += 2;
  }
  const T = new Float32Array(n * 9);   // vértice y dos aristas, en el orden de las hojas
  for (let i = 0; i < n; i++) { const s = id[i] * 9, d = i * 9; for (let a = 0; a < 3; a++) { T[d + a] = tri[s + a]; T[d + 3 + a] = tri[s + 3 + a] - tri[s + a]; T[d + 6 + a] = tri[s + 6 + a] - tri[s + a]; } }
  return { nodos: nodos.slice(0, libre * 8), T };
}
const pila = new Int32Array(96);
function tapa(ox, oy, oz, dx, dy, dz) {
  const { nodos: n, ent, T } = A, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let s = 0; pila[s++] = 0;
  while (s) {
    const o = pila[--s] * 8, x0 = (n[o] - ox) * ix, x1 = (n[o + 4] - ox) * ix, y0 = (n[o + 1] - oy) * iy, y1 = (n[o + 5] - oy) * iy, z0 = (n[o + 2] - oz) * iz, z1 = (n[o + 6] - oz) * iz;
    const a = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0), b = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)); if (b < a) continue;
    const h = ent[o + 3], m = ent[o + 7]; if (!m) { pila[s++] = h; pila[s++] = h + 1; continue; }
    for (let i = h * 9, f = i + m * 9; i < f; i += 9) {   // Möller–Trumbore, por las dos caras
      const e1x = T[i + 3], e1y = T[i + 4], e1z = T[i + 5], e2x = T[i + 6], e2y = T[i + 7], e2z = T[i + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-10 && det < 1e-10) continue;
      const q = 1 / det, tx = ox - T[i], ty = oy - T[i + 1], tz = oz - T[i + 2], u = (tx * px + ty * py + tz * pz) * q; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * q; if (v < 0 || u + v > 1) continue; if ((e2x * qx + e2y * qy + e2z * qz) * q > 1e-4) return true;
    }
  }
  return false;
}
const pon = a => { A = { ...a, ent: new Uint32Array(a.nodos.buffer) }; };
onmessage = ({ data: m }) => {
  if (m.t === 'arbol') { const a = construye(m.tri); pon(a); postMessage({ t: 'arbol', arbol: a }); return; }
  if (m.t === 'carga') { pon(m.arbol); return; }
  const { P, N, D, id } = m, np = P.length / 3, nd = D.length / 3, w = Math.ceil(nd / 32), M = new Uint32Array(np * w), E = .02;
  for (let i = 0; i < np; i++) { const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], x = P[i * 3] + nx * E, y = P[i * 3 + 1] + ny * E, z = P[i * 3 + 2] + nz * E;
    for (let d = 0; d < nd; d++) { const dx = D[d * 3], dy = D[d * 3 + 1], dz = D[d * 3 + 2]; if (nx * dx + ny * dy + nz * dz > 1e-4 && !tapa(x, y, z, dx, dy, dz)) M[i * w + (d >> 5)] |= 1 << (d & 31); } }
  postMessage({ t: 'rayos', id, M }, [M.buffer]);
};
