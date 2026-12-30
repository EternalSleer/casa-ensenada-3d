/* Captura la obra en cualquier punto del scroll aunque la pestaña esté detrás. Abrir obra.html?still&offline desde tools/servidor_luz.py y, en la consola:
     const m = await import('/tools/captura_obra.js'); await m.capturas([9, 20, 40], 'o')      // manda o00900.jpg, … al servidor
   Regresa [v, semana, llamadas de dibujo, miles de triángulos, ms] de cada una. */
let vt = 5000;
export async function capturas(vs, pre = 'o', ancho = 720) {
  const g = document.getElementById('gl'), c = document.createElement('canvas'), o = [], gl = g.getContext('webgl2'), px = new Uint8Array(4);
  c.width = ancho; c.height = Math.round(ancho * innerHeight / innerWidth);
  for (const v of vs) {
    scrollTo(0, v * innerHeight); window.__frame(vt += 40);
    const t0 = performance.now(); scrollTo(0, v * innerHeight + 1); window.__frame(vt += 40); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ms = performance.now() - t0;
    c.getContext('2d').drawImage(g, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
    await fetch('/captura?nombre=' + pre + String(Math.round(v * 100)).padStart(5, '0') + '.jpg', { method: 'POST', body: b });
    const i = window.__info(); o.push([v, i.week, i.calls, Math.round(i.triangles / 1e3), Math.round(ms)].join(' '));
  }
  return o;
}

/* Por dónde roza o choca la cámara: distancia de su camino a todo lo que ya existe en esa semana (casa, muebles, vecinos). Regresa los tramos a menos de r metros:
   [v desde, v hasta, semana, distancia mínima, material, [x, alto, y] del plano]. Tarda unos segundos; no revisa lo instanciado (matas, árboles) ni los cables. */
export function choques(r = 0.22) {
  const S = window.__seq, DIVE = 6, P = [], V = [], W = [];
  for (let v = DIVE; v <= S.V_END; v += 0.025) { const q = S.walkAt(v).P; P.push(q.x, q.y, q.z); V.push(v); W.push(S.weekAt(v)); }
  for (let i = 0; i <= 260; i++) { const f = i / 260, k = S.faceAt(f), D = k.h / Math.tan(k.fov * Math.PI / 360), c = Math.cos(k.el * Math.PI / 180); P.push(k.T.x + D * c * Math.cos(k.az * Math.PI / 180), k.T.y + D * Math.sin(k.el * Math.PI / 180), k.T.z + D * c * Math.sin(k.az * Math.PI / 180)); V.push(S.V_END + f * 5.6); W.push(40); }
  const n = V.length, C = 0.5, H = new Map(), key = (a, b, c) => (a + 200) * 4e6 + (b + 200) * 2000 + c + 200;
  for (let i = 0; i < n; i++) { const a = Math.floor(P[i * 3] / C), b = Math.floor(P[i * 3 + 1] / C), c = Math.floor(P[i * 3 + 2] / C), k = key(a, b, c); if (!H.has(k)) H.set(k, []); H.get(k).push(i); }
  const best = new Float32Array(n).fill(9), who = new Array(n), names = new Map(Object.entries(S.R).map(([k, m]) => [m, k]));
  const dist = (p, a, b, c) => {   // punto a triángulo
    const s = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], ab = s(b, a), ac = s(c, a), ap = s(p, a), d1 = d(ab, ap), d2 = d(ac, ap);
    const L = (o, e, t) => Math.hypot(p[0] - o[0] - e[0] * t, p[1] - o[1] - e[1] * t, p[2] - o[2] - e[2] * t);
    if (d1 <= 0 && d2 <= 0) return L(a, ab, 0); const bp = s(p, b), d3 = d(ab, bp), d4 = d(ac, bp); if (d3 >= 0 && d4 <= d3) return L(b, ab, 0);
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return L(a, ab, d1 / (d1 - d3)); const cp = s(p, c), d5 = d(ab, cp), d6 = d(ac, cp); if (d6 >= 0 && d5 <= d6) return L(c, ab, 0);
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return L(a, ac, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return L(b, s(c, b), (d4 - d3) / (d4 - d3 + d5 - d6));
    const q = 1 / (va + vb + vc), vv = vb * q, w = vc * q; return Math.hypot(...[0, 1, 2].map((i) => p[i] - a[i] - ab[i] * vv - ac[i] * w)); };
  S.scene.updateMatrixWorld(true);
  S.scene.traverse((o) => {
    const u = o.userData; if (!o.isMesh || o.isInstancedMesh || !u.sets || !u.sets.main || u.sky) return;
    const g = o.geometry, p = g.attributes.position, ix = g.index, aw = g.attributes.aWeek, ao = g.attributes.aOut, m = o.matrixWorld.elements, N = ix ? ix.count : p.count, T = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let t = 0; t < N; t += 3) {
      let i0 = 0; for (let k = 0; k < 3; k++) { const i = ix ? ix.getX(t + k) : t + k; if (!k) i0 = i; const x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (let e = 0; e < 3; e++) T[k][e] = m[e] * x + m[4 + e] * y + m[8 + e] * z + m[12 + e]; }
      const lo = [0, 1, 2].map((e) => Math.floor((Math.min(T[0][e], T[1][e], T[2][e]) - r) / C)), hi = [0, 1, 2].map((e) => Math.floor((Math.max(T[0][e], T[1][e], T[2][e]) + r) / C));
      const prueba = (i) => { const w = u.semana ? u.semana(i0) : aw ? aw.getX(i0) : -1, fin = ao ? ao.getX(i0) : 0; if (w > W[i] || (fin > 0.5 && W[i] >= fin)) return; const d = dist([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], ...T); if (d < best[i]) { best[i] = d; who[i] = u.vecino ? 'vecino' : names.get(u.sets.main) || (u.semana ? 'mueble' : '?'); } };
      if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 400) { for (let i = 0; i < n; i++) { let ok = 1; for (let e = 0; e < 3; e++) { const c = Math.floor(P[i * 3 + e] / C); if (c < lo[e] || c > hi[e]) { ok = 0; break; } } if (ok) prueba(i); } continue; }
      for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) { const l = H.get(key(a, b, c)); if (l) l.forEach(prueba); }
    }
  });
  const out = []; for (let i = 0; i < n; i++) if (best[i] < r) { const q = out[out.length - 1], pt = [+(P[i * 3] + 6.245).toFixed(2), +P[i * 3 + 1].toFixed(2), +(P[i * 3 + 2] + 9.965).toFixed(2)]; if (q && V[i] - q[1] < 0.08 && q[4] === who[i]) { q[1] = +V[i].toFixed(2); if (best[i] < q[3]) { q[3] = +best[i].toFixed(2); q[5] = pt; } } else out.push([+V[i].toFixed(2), +V[i].toFixed(2), +W[i].toFixed(2), +best[i].toFixed(2), who[i], pt]); }
  return out.map((q) => q.join(' '));
}
/* recorte ampliado de un cuadro: recorte(v, x, y, ancho, alto) en pixeles de la ventana */
export async function recorte(v, x, y, w, h, nombre = 'recorte') {
  scrollTo(0, v * innerHeight); window.__frame(vt += 40); scrollTo(0, v * innerHeight + 1); window.__frame(vt += 40);
  const g = document.getElementById('gl'), k = g.width / innerWidth, c = document.createElement('canvas'); c.width = 1000; c.height = Math.round(1000 * h / w);
  c.getContext('2d').drawImage(g, x * k, y * k, w * k, h * k, 0, 0, c.width, c.height); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); return (await fetch('/captura?nombre=' + nombre + '.jpg', { method: 'POST', body: b })).status;
}
