/* Autos de la cochera: Honda Accord y Honda CR-V de la generación vigente, a escala real.
   La carrocería es una sola superficie: a cada distancia `s` de la nariz hay una sección (estribo, costado, línea de carácter, hombro y cofre) y las secciones se unen.
   La nariz y la cola se doblan en planta con `comba`, y todo lo que va pegado (parrilla, faros, calaveras, molduras) se calcula sobre esa misma superficie,
   así nada queda flotando ni enterrado. Los vidrios son oscuros y opacos: van 3 mm por fuera de la cabina.
   Marco del auto: x a lo ancho, y altura, z a lo largo; la nariz queda en -z (hacia la casa). */

export function crearAutos({ THREE, mergeGeometries, RoundedBoxGeometry, M, sw = m => m, mat, G }) {
  const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, suave = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  // curva suave por puntos [s, valor]
  const spl = pts => { const n = pts.length, m = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / ((b[0] - a[0]) || 1); });
    return x => { if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1]; let i = 1; while (x > pts[i][0]) i++; const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = x1 - x0, u = (x - x0) / d, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * d * m[i - 1] + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * d * m[i]; }; };
  const pintura = (color, metal, rough) => sw(new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, clearcoat: .8, clearcoatRoughness: .12 }));
  const MT = { gris: pintura(0x4a5058, .35, .42), blanco: pintura(0xeceae5, .04, .46), vidrio: M({ color: 0x0b0e11, roughness: .06, metalness: .25, envMapIntensity: 1.5 }), plast: M({ color: 0x17181a, roughness: .72 }), brillo: M({ color: 0x08090a, roughness: .16, metalness: .2 }),
    faro: M({ color: 0x9aa2a8, roughness: .12, metalness: .55 }), rin: M({ color: 0x8f9499, roughness: .3, metalness: .85 }), rinOsc: M({ color: 0x3b3e42, roughness: .34, metalness: .7 }), rojo: M({ color: 0x5c0a0e, roughness: .14, metalness: .1 }), rojoMate: M({ color: 0x8c1016, roughness: .3 }), ambar: M({ color: 0xc46a16, roughness: .3 }) };

  function auto(x0, y0, D, pint, S) {   // D: medidas y curvas del modelo; S(piezas) pone lo propio de cada uno
    const g = G(x0, y0); g.userData.whole = true; const h = D.L / 2, piezas = new Map();   // una malla por material
    const mete = (m, geo) => { geo = geo.index ? geo.toNonIndexed() : geo; [...Object.keys(geo.attributes)].forEach(k => { if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k); }); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); (piezas.get(m) || piezas.set(m, []).get(m)).push(geo); };
    const { L, ejes, ra, wy } = D, arco = s => { let y = 0; ejes.forEach(c => { const d = Math.abs(s - c); if (d < ra) y = Math.max(y, wy + Math.sqrt(ra * ra - d * d)); }); return y; };
    const X = (s, y) => { const t = D.ancho(s), [ys, yb, yc] = [D.ys(s), D.yMed, D.yc(s)]; return t * (y <= yb ? lerp(D.wS, D.wM, suave((y - ys) / (yb - ys)) * .4 + .6 * clamp((y - ys) / (yb - ys))) : y <= yc ? lerp(D.wM, D.wC, suave((y - yb) / Math.max(.01, yc - yb))) : lerp(D.wC, D.wH, Math.pow(clamp((y - yc) / Math.max(.01, D.yh(s) - yc)), 1.5))); };
    // comba: cuánto se atrasa la nariz (o la cola) según qué tan lejos del centro y a qué altura
    const comba = (x, y, s) => { const u = Math.abs(x) / D.wC, a = 1 - suave(s / D.sN), b = 1 - suave((L - s) / D.sT); return a * (D.nariz * Math.pow(u, 2.7) + D.caidaN(y)) - b * (D.cola * Math.pow(u, 2.9) + D.caidaT(y)); };
    const V = (x, y, s) => [x, y, s + comba(x, y, s) - h];
    // filas de puntos del mismo largo → superficie. Se orienta sola: mira hacia afuera del auto
    const malla = (m, filas, { espejo = false } = {}) => { const n = filas[0].length; let fuera = 0; for (let i = 0; i < filas.length - 1; i++) for (let j = 0; j < n - 1; j++) { const p = filas[i][j], q = filas[i + 1][j], r = filas[i][j + 1], u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; fuera += (u[1] * v[2] - u[2] * v[1]) * p[0] + (u[2] * v[0] - u[0] * v[2]) * (p[1] - .6) + (u[0] * v[1] - u[1] * v[0]) * (p[2] - clamp(p[2], .9 - h, h - .9)); }
      [1, ...(espejo ? [-1] : [])].forEach(sx => { const pos = [], idx = []; filas.forEach(f => f.forEach(p => pos.push(p[0] * sx, p[1], p[2]))); const bien = (fuera > 0) === (sx > 0); for (let i = 0; i < filas.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; bien ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
        const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals(); mete(m, ge); }); };

    /* carrocería: cortes más juntos en los arcos y en las puntas */
    const S_ = new Set([0, L]); for (let i = 0; i <= 90; i++) S_.add(L * i / 90); for (const e of [.006, .015, .03, .05, .075, .1, .14]) { S_.add(e); S_.add(L - e); } ejes.forEach(c => { for (let i = 0; i <= 26; i++) S_.add(c - ra * Math.cos(i / 26 * PI)); S_.add(c - ra - .0008); S_.add(c + ra + .0008); });
    const SS = [...S_].sort((a, b) => a - b).filter((s, i, l) => !i || s - l[i - 1] > .0004);
    const lado = s => { const yb = Math.max(D.ys(s), arco(s)), yk = Math.max(yb, D.yk(s)), yc = Math.max(D.yc(s), yk + .004), yh = D.yh(s), yt = D.yt(s), A = [], B = [];   // A: plástico de abajo · B: lámina
      for (let i = 0; i <= 5; i++) { const y = lerp(yb, yk, i / 5); A.push([X(s, y), y]); }
      for (let i = 0; i <= 9; i++) { const y = lerp(yk, yc, i / 9); B.push([X(s, y), y]); }
      for (let i = 1; i <= 6; i++) { const y = lerp(yc, yh, i / 6 * .94); B.push([X(s, y), y]); }
      const p = B[B.length - 1], e = X(s, yh) - .05, cr = x => yh + (yt - yh) * (1 - Math.pow(Math.abs(x) / Math.max(.01, D.wH * D.ancho(s)), 2.4)), q = [e, cr(e)], k = [X(s, yh), yh + .002];   // hombro redondeado y cofre con caída
      for (let i = 1; i <= 5; i++) { const t = i / 5; B.push([(1 - t) * (1 - t) * p[0] + 2 * t * (1 - t) * k[0] + t * t * q[0], (1 - t) * (1 - t) * p[1] + 2 * t * (1 - t) * k[1] + t * t * q[1]]); }
      for (let i = 1; i <= 8; i++) { const xx = e * (1 - i / 8); B.push([xx, cr(xx)]); } return { A, B }; };
    const LS = SS.map(s => ({ s, ...lado(s) }));
    malla(D.plastico ? MT.plast : pint, LS.map(q => q.A.map(([x, y]) => V(x, y, q.s))), { espejo: true }); malla(pint, LS.map(q => q.B.map(([x, y]) => V(x, y, q.s))), { espejo: true });
    // caras de adelante y de atrás: renglones de lado a lado
    [[LS[0], 0], [LS[LS.length - 1], L]].forEach(([q, s]) => { const cara = (m, l) => malla(m, l.map(([x, y]) => Array.from({ length: 33 }, (_, i) => { const t = -1 + i / 16; return V(x * t, y, s); })), {}); cara(D.plastico ? MT.plast : pint, q.A); const n = q.B.length - 8; cara(pint, q.B.slice(0, n)); const ult = q.B.slice(n - 1), yb = ult[0][1]; malla(pint, [0, 1].map(k => [...ult.map(([x, y]) => V(x, k ? y : yb, s)), ...ult.slice(0, -1).reverse().map(([x, y]) => V(-x, k ? y : yb, s))].reverse())); });
    // piso y pasos de rueda
    { const b = new THREE.BoxGeometry(1.42, .1, L - .7); b.translate(0, D.ys(L / 2) + .06, 0); mete(mat.carDark, b); ejes.forEach(c => { const w = new THREE.CylinderGeometry(ra - .004, ra - .004, 1.66, 26, 1, true, 0, PI).rotateZ(PI / 2); w.translate(0, wy, c - h); mete(mat.carDark, w); }); }

    /* puntos sobre la superficie, para pegar cosas: frente(k, y) y atras(k, y) siguen la cara y, pasando la esquina, el costado */
    const sale = (s0, dir) => (k, y, e = .004) => { const w = X(s0, y), a = Math.abs(k), sx = Math.sign(k) || 1; if (a <= w) { const p = V(k, y, s0); p[2] -= dir * e; return p; } const s = s0 + dir * (a - w), p = V(sx * X(s, y), y, s), t = suave((a - w) / .12); p[0] += sx * e * lerp(.6, 1, t); p[2] -= dir * e * (1 - t); return p; };
    const frente = sale(0, 1), atras = sale(L, -1), costado = (s, y, e = .004) => { const p = V(X(s, y), y, s); p[0] += e; return p; };
    // parche pegado: lim(v) → [k0, k1] a lo largo de la altura y0..y1
    const parche = (m, f, y0, y1, lim, e = .004, o = {}) => { if (Math.max(...[...lim(0), ...lim(1)].map(Math.abs)) > .8) o = { ...o, nu: 72 }; malla(m, Array.from({ length: (o.nv || 5) + 1 }, (_, i) => { const v = i / (o.nv || 5), y = lerp(y0, y1, v), [a, b] = lim(v); return Array.from({ length: (o.nu || 16) + 1 }, (_, j) => { const t = j / (o.nu || 16), k = lerp(a, b, t); return f(k, y + (o.sube ? o.sube(k, t) : 0), e); }); }), { espejo: o.espejo }); };   // al doblar la esquina, renglones finos: una cuerda larga dejaba asomar la lámina
    const tubo = (m, pts, r, n = 24, k = 6, esp = true) => (esp ? [1, -1] : [1]).forEach(sx => mete(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0] * sx, p[1], p[2]))), n, r, k)));
    const caja = (m, x, y, z, w, hh, d, r = .006, ry = 0) => { const b = new RoundedBoxGeometry(w, hh, d, 2, Math.min(r, w / 2.1, hh / 2.1, d / 2.1)); if (ry) b.rotateY(ry); b.translate(x, y, z); mete(m, b); };

    /* cabina */
    const C = D.cab, sec = (s, q) => { const B = [C.wb(s), C.yb], R = [C.wr(s), Math.max(C.yb + .004, C.yr(s))], yc = Math.max(R[1] + .002, C.yc(s)), pl = t => [lerp(B[0], R[0], t) + .022 * Math.sin(PI * t) * clamp((R[1] - B[1]) / .3), lerp(B[1], R[1], t)], pt = u => [R[0] * (1 - u), R[1] + (yc - R[1]) * (1 - Math.pow(Math.abs(1 - u), 2.1))];
      const a = .9, b = .12; if (q <= a) return pl(q); if (q >= 1 + b) return pt(q - 1); const t = (q - a) / (1 + b - a), p = pl(a), r = pt(b); return [(1 - t) * (1 - t) * p[0] + 2 * t * (1 - t) * R[0] + t * t * r[0], (1 - t) * (1 - t) * p[1] + 2 * t * (1 - t) * R[1] + t * t * r[1]]; };
    // la cabina sigue la misma comba de la cola; si no, sus esquinas asoman por las calaveras
    const zc = (x, s) => s - h - (1 - suave((L - s) / D.sT)) * D.cola * Math.pow(Math.abs(x) / D.wC, 2.9);
    const Vc = (s, q, e = 0) => { const [x, y] = sec(s, q); if (!e) return [x, y, zc(x, s)]; const d = .004, a = sec(s, q - d), b = sec(s, q + d), c = sec(s + d, q), f = sec(s - d, q), T = [b[0] - a[0], b[1] - a[1], 0], U = [c[0] - f[0], c[1] - f[1], 2 * d]; let n = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]]; const l = Math.hypot(...n) || 1; if (n[0] * x + n[1] * .4 < 0) n = n.map(v => -v); return [x + n[0] / l * e, y + n[1] / l * e, zc(x, s) + n[2] / l * e]; };
    { const Q = []; for (let i = 0; i <= 8; i++) Q.push(i / 8 * .9); for (let i = 1; i <= 6; i++) Q.push(.9 + i / 6 * .22); for (let i = 1; i <= 9; i++) Q.push(1.12 + i / 9 * .88); const n = 76; malla(pint, Array.from({ length: n + 1 }, (_, i) => { const s = lerp(C.s0, C.s1, i / n); return Q.map(q => Vc(s, q)); }), { espejo: true }); }
    const qY = (s, y) => clamp((y - C.yb) / Math.max(.01, C.yr(s) - C.yb), 0, .93);
    const ventana = (m, s0, s1, y0, y1, e, n = 40) => malla(m, Array.from({ length: n + 1 }, (_, i) => { const s = lerp(s0, s1, i / n), a = qY(s, y0(s)), b = Math.max(a, qY(s, y1(s))); return Array.from({ length: 7 }, (_, j) => Vc(s, lerp(a, b, j / 6), e)); }), { espejo: true });
    const cristal = (s0, s1, orilla, e = .004, n = 26) => malla(MT.vidrio, Array.from({ length: n + 1 }, (_, i) => { const s = lerp(s0, s1, i / n), o = orilla(i / n); return Array.from({ length: 9 }, (_, j) => Vc(s, lerp(1 + o, 2, j / 8), e)); }), { espejo: true });

    /* ruedas: llanta, rin de cinco rayos dobles, disco */
    const { r, w, rr } = D.rueda; { const Vv = P => P.map(([a, b]) => new THREE.Vector2(a, b)), gira = q => q.rotateZ(-PI / 2), li = gira(new THREE.LatheGeometry(Vv([[rr * .98, -w * .42], [rr * 1.05, -w * .46], [r * .92, -w * .5], [r * .985, -w * .42], [r, -w * .25], [r, w * .25], [r * .985, w * .42], [r * .92, w * .5], [rr * 1.05, w * .46], [rr * .98, w * .42]]), 48));
      const al = [new THREE.LatheGeometry(Vv([[rr * .88, -w * .3], [rr * .9, w * .3], [rr * .96, w * .43], [rr * 1.01, w * .46], [rr * .985, w * .475], [rr * .93, w * .45]]), 48), new THREE.CylinderGeometry(rr * .15, rr * .2, .03, 24).translate(0, w * .4, 0)];
      for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const q = new RoundedBoxGeometry(rr * .1, .026, rr * .86, 1, .006); q.translate(0, 0, rr * .5); q.rotateX(-.05); q.rotateY(s * .13); q.translate(s * rr * .035, w * .37, 0); q.rotateY(k * 2 * PI / 5); al.push(q.toNonIndexed()); }
      const ali = gira(mergeGeometries(al.map(q => { const o = q.index ? q.toNonIndexed() : q; return o; }))), di = gira(new THREE.CylinderGeometry(rr * .78, rr * .78, .02, 32).translate(0, w * .08, 0)), ho = gira(new THREE.CircleGeometry(rr * .9, 32).rotateX(-PI / 2).translate(0, -w * .1, 0)), cp = gira(new THREE.CylinderGeometry(rr * .13, rr * .13, .006, 20).translate(0, w * .4 + .017, 0));
      ejes.forEach(c => [1, -1].forEach(sx => [[li, mat.rubber], [ali, D.rueda.m === 'osc' ? MT.rinOsc : MT.rin], [di, mat.steel], [ho, mat.carDark], [cp, MT.brillo]].forEach(([q, m]) => { const o = q.clone(); if (sx < 0) o.rotateY(PI); o.translate(sx * (D.wM - w / 2 + .006), r, c - h); mete(m, o); }))); }
    // escudo: marco y H cromados. f: frente o atras
    const escudo = (f, y, a, m = mat.chrome) => { const p = f(0, y, .014), b = a * .84, z = p[2], q = (x, yy) => [x, y + yy, z]; tubo(m, [q(-a * .5, b * .5), q(a * .5, b * .5), q(a * .42, -b * .42), q(-a * .42, -b * .42), q(-a * .5, b * .5)], a * .045, 40, 6, false); [-1, 1].forEach(s => tubo(m, [q(s * a * .3, b * .4), q(s * a * .2, 0), q(s * a * .27, -b * .36)], a * .062, 12, 6, false)); tubo(m, [q(-a * .2, 0), q(a * .2, 0)], a * .058, 2, 6, false); };
    const placa = (f, y, s) => { const p = f(0, y, 0); caja(MT.plast, 0, y, p[2] + s * .008, .34, .175, .014, .006); caja(mat.white, 0, y, p[2] + s * .0165, .305, .15, .005, .003); caja(MT.rojoMate, 0, y + .058, p[2] + s * .0192, .28, .016, .002, .001); [-.1, -.066, -.032, .032, .066, .1].forEach(x => caja(MT.plast, x, y - .012, p[2] + s * .0192, .018, .062, .002, .001)); };
    const espejo = (s, y) => { const p = costado(s, y, 0); [1, -1].forEach(sx => { caja(MT.brillo, sx * (p[0] + .03), y + .035, s - h, .1, .03, .06, .01); const e = new RoundedBoxGeometry(.215, .135, .12, 4, .048); e.translate(sx * (p[0] + .115), y + .085, s - h - .012); mete(pint, e); caja(MT.vidrio, sx * (p[0] + .118), y + .085, s - h + .046, .175, .1, .012, .005); }); };
    const manija = (s, y) => [1, -1].forEach(sx => { const p = costado(s, y, .012); caja(pint, sx * p[0], y, s - h, .022, .026, .19, .01); const q = costado(s - .02, y, .001); caja(MT.brillo, sx * q[0], y, s - h, .006, .05, .12, .003); });
    const linea = (pts, m = mat.carDark, rad = .004) => tubo(m, pts.map(([s, y]) => costado(s, y, .0015)), rad, 40, 5);
    S({ g, h, X, V, Vc, frente, atras, costado, parche, tubo, caja, ventana, cristal, escudo, placa, espejo, manija, linea, malla, arco, mete, pint, qY });
    piezas.forEach((l, m) => { const me = new THREE.Mesh(mergeGeometries(l), m); me.castShadow = me.receiveShadow = true; me.userData.edgeTh = 50; if (m !== pint) me.userData.noEdge = true; g.add(me); });
    return g;
  }

  /* Honda Accord: 4.97 × 1.86 × 1.45 m, techo corrido hacia la cajuela, parrilla ancha y baja entre faros delgados y calavera de lado a lado */
  function accord(x, y, pint = MT.gris) {
    const L = 4.97, D = { L, ejes: [.94, 3.77], ra: .372, wy: .338, rueda: { r: .338, w: .235, rr: .243, m: 'osc' }, wS: .845, wM: .915, wC: .931, wH: .865, yMed: .5, sN: .55, sT: .62, nariz: .27, cola: .2, plastico: false,
      ys: spl([[0, .235], [.35, .2], [.8, .195], [4.3, .2], [4.7, .235], [L, .27]]), yk: () => .27, yc: spl([[0, .66], [.4, .735], [1.2, .785], [3.0, .81], [4.2, .845], [L, .86]]), yh: spl([[0, .735], [.06, .765], [.3, .81], [.8, .86], [1.35, .905], [3.0, .925], [4.0, .965], [4.75, .985], [L, .975]]), yt: spl([[0, .755], [.05, .79], [.3, .85], [.8, .915], [1.35, .965], [3.0, .97], [4.0, 1.0], [4.8, 1.025], [4.93, 1.035], [L, 1.02]]),
      ancho: spl([[0, .935], [.12, .957], [.4, .985], [.8, 1], [4.0, 1], [4.5, .985], [4.85, .955], [L, .93]]), caidaN: t => .1 * suave((.5 - t) / .3) * .5 + .05 * suave((t - .62) / .14), caidaT: t => .07 * suave((.62 - t) / .35),
      cab: { s0: 1.2, s1: 4.72, yb: .86, wb: spl([[1.2, .8], [1.7, .845], [2.6, .855], [3.6, .85], [4.3, .8], [4.72, .74]]), wr: spl([[1.2, .76], [1.6, .72], [2.25, .62], [2.8, .6], [3.4, .6], [4.0, .625], [4.72, .68]]), yr: spl([[1.2, .865], [1.45, .945], [1.8, 1.14], [2.15, 1.3], [2.5, 1.373], [2.9, 1.378], [3.3, 1.345], [3.7, 1.255], [4.1, 1.12], [4.45, .99], [4.72, .9]]), yc: spl([[1.2, .87], [1.36, .95], [1.7, 1.13], [2.05, 1.3], [2.4, 1.415], [2.75, 1.449], [3.15, 1.437], [3.55, 1.365], [3.95, 1.235], [4.35, 1.09], [4.6, 1.0], [4.72, .92]]) } };
    return auto(x, y, D, pint, ({ h, frente, atras, costado, parche, tubo, caja, ventana, cristal, escudo, placa, espejo, manija, linea, Vc, arco, X }) => {
      // vidrios
      const bajo = () => .955, alto = s => s < 3.35 ? 2 : lerp(1.31, .965, clamp((s - 3.35) / .78)); ventana(MT.brillo, 1.5, 4.16, () => .938, s => alto(s) + .018, .003); ventana(MT.vidrio, 1.6, 4.1, bajo, s => Math.min(alto(s), 9), .006); [[2.62, 2.7], [3.6, 3.645]].forEach(([a, b]) => ventana(MT.brillo, a, b, bajo, alto, .0085, 4));
      cristal(1.38, 2.32, t => .1 + .04 * (1 - t)); cristal(3.42, 4.44, t => .12); tubo(mat.chrome, Array.from({ length: 14 }, (_, i) => { const s = lerp(1.56, 4.14, i / 13); const c = Vc(s, clamp((.944 - .86) / .4, 0, .9) * (.4 / Math.max(.1, D.cab.yr(s) - .86)), .008); return c; }), .0045, 50, 5);
      { const s = 1.44; caja(MT.plast, 0, .955, s - h - .06, 1.3, .012, .1, .005); }   // base del parabrisas
      const am = Vc(3.42, 1.97, 0); caja(MT.brillo, 0, am[1] + .02, 3.42 - h, .035, .04, .14, .012);   // antena
      // frente
      parche(MT.brillo, frente, .575, .74, v => { const k = lerp(.4, .565, Math.pow(v, .8)); return [-k, k]; }, .004, { nu: 28 }); for (let i = 0; i < 6; i++) { const yy = .592 + i * .0255, k = lerp(.405, .55, (yy - .575) / .165); tubo(MT.plast, Array.from({ length: 13 }, (_, j) => frente(lerp(-k, k, j / 12), yy, .008)), .0048, 40, 5, false); }
      for (let i = -9; i <= 9; i++) if (i) tubo(MT.plast, [frente(i * .05, .582, .006), frente(i * .055, .733, .006)], .0028, 4, 4, false); escudo(frente, .662, .125);
      parche(MT.brillo, frente, .655, .748, v => [lerp(.6, .575, v), lerp(1.03, 1.17, v)], .006, { nu: 26, espejo: true, sube: (k, t) => .012 * t }); parche(MT.faro, frente, .668, .7, v => [.63, lerp(.9, .93, v)], .01, { nu: 14, nv: 2, espejo: true, sube: (k, t) => .008 * t });
      tubo(mat.head, Array.from({ length: 10 }, (_, i) => { const k = lerp(.6, 1.12, i / 9); return frente(k, .728 + .012 * i / 9, .013); }), .0068, 30, 6); parche(MT.ambar, frente, .672, .694, v => [1.02, 1.1], .011, { nu: 6, nv: 2, espejo: true });
      parche(MT.plast, frente, .33, .435, v => { const k = lerp(.68, .56, v); return [-k, k]; }, .004, { nu: 26 }); [.355, .382, .409].forEach(yy => { const k = lerp(.65, .56, (yy - .33) / .105); tubo(MT.brillo, Array.from({ length: 11 }, (_, j) => frente(lerp(-k, k, j / 10), yy, .008)), .0055, 34, 5, false); });
      parche(MT.plast, frente, .238, .285, v => [-1.12, 1.12], .006, { nu: 40 }); tubo(mat.chrome, Array.from({ length: 11 }, (_, j) => frente(lerp(-.9, .9, j / 10), .292, .008)), .005, 40, 5, false); placa(frente, .5, -1);
      // cofre: dos nervios
      // cola: franja negra de lado a lado con la luz roja corrida
      parche(MT.brillo, atras, .84, .945, v => [-1.1, 1.1], .005, { nu: 44 }); parche(MT.rojo, atras, .848, .937, v => [.46, 1.16], .008, { nu: 24, espejo: true }); tubo(mat.tail, Array.from({ length: 17 }, (_, i) => atras(lerp(-1.1, 1.1, i / 16), .918, .012)), .0075, 60, 6, false); [.89, .866].forEach(yy => tubo(mat.tail, Array.from({ length: 8 }, (_, i) => atras(lerp(.52, 1.08, i / 7), yy, .012)), .0042, 24, 5));
      escudo(atras, .892, .095); placa(atras, .735, 1); parche(MT.plast, atras, .285, .405, v => { const k = lerp(1.1, .95, v); return [-k, k]; }, .005, { nu: 36 }); parche(MT.rojoMate, atras, .47, .49, v => [.62, .86], .006, { nu: 8, nv: 2, espejo: true }); tubo(pint, Array.from({ length: 13 }, (_, i) => { const p = atras(lerp(-.74, .74, i / 12), 1.0, .0); return [p[0], 1.03 - .012 * Math.pow(Math.abs(i / 6 - 1), 2), p[2] - .012]; }), .012, 40, 7, false);
      // costado
      espejo(1.72, .93); [2.5, 3.52].forEach(s => manija(s, .83)); [1.5, 2.66].forEach(s => linea([[s, .3], [s + .01, .6], [s + .01, .8], [s, .905]])); linea([[3.36, .52], [3.5, .68], [3.68, .8], [3.72, .91]]);
      linea([[1.36, .3], [2.4, .292], [3.34, .3]], MT.plast, .012); linea([[.62, .765], [1.4, .79], [2.6, .803], [3.8, .832], [4.6, .855]], pint, .003); [-1, 1].forEach(sx => caja(mat.black, sx * .8, .215, 0, .1, .05, 2.0, .015));
      tubo(mat.carDark, [[.34, .8, .1 - h + .16], [.5, .885, .7 - h], [.66, .945, 1.32 - h]].map(p => [p[0], p[1] - .004, p[2]]), .003, 20, 4);
    });
  }

  /* Honda CR-V: 4.69 × 1.87 × 1.68 m, cofre alto, parrilla hexagonal, plástico negro abajo y calaveras verticales junto al medallón */
  function crv(x, y, pint = MT.blanco) {
    const L = 4.69, D = { L, ejes: [.93, 3.63], ra: .415, wy: .368, rueda: { r: .368, w: .235, rr: .236 }, wS: .87, wM: .922, wC: .934, wH: .87, yMed: .6, sN: .5, sT: .5, nariz: .235, cola: .15, plastico: true,
      ys: spl([[0, .3], [.3, .25], [.8, .235], [3.9, .24], [4.35, .3], [L, .34]]), yk: spl([[0, .47], [.4, .44], [1.0, .4], [3.4, .42], [4.2, .5], [L, .54]]), yc: spl([[0, .83], [.4, .885], [1.2, .915], [3.0, .935], [4.0, .965], [L, .97]]), yh: spl([[0, .935], [.05, .965], [.25, .995], [.8, 1.025], [1.3, 1.05], [3.0, 1.065], [4.2, 1.09], [L, 1.08]]), yt: spl([[0, .96], [.04, .995], [.25, 1.04], [.8, 1.085], [1.3, 1.115], [3.0, 1.12], [4.3, 1.12], [L, 1.1]]),
      ancho: spl([[0, .945], [.12, .967], [.4, .99], [.8, 1], [3.8, 1], [4.3, .985], [4.6, .955], [L, .935]]), caidaN: t => .055 * suave((.55 - t) / .3) + .045 * suave((t - .82) / .14), caidaT: t => -.03 * suave((.6 - t) / .2) + .02 * suave((t - .95) / .13),
      cab: { s0: 1.12, s1: 4.655, yb: 1.0, wb: spl([[1.12, .8], [1.6, .85], [2.6, .862], [3.8, .855], [4.4, .83], [4.655, .79]]), wr: spl([[1.12, .77], [1.5, .74], [2.0, .665], [2.6, .645], [3.6, .64], [4.3, .635], [4.655, .7]]), yr: spl([[1.12, 1.005], [1.35, 1.08], [1.65, 1.26], [1.95, 1.45], [2.25, 1.555], [2.7, 1.59], [3.4, 1.582], [4.0, 1.545], [4.28, 1.5], [4.45, 1.35], [4.57, 1.17], [4.655, 1.01]]), yc: spl([[1.12, 1.01], [1.27, 1.1], [1.6, 1.3], [1.9, 1.5], [2.15, 1.62], [2.55, 1.675], [3.2, 1.68], [3.9, 1.645], [4.22, 1.61], [4.36, 1.5], [4.5, 1.3], [4.6, 1.12], [4.655, 1.02]]) } };
    return auto(x, y, D, pint, ({ h, frente, atras, costado, parche, tubo, caja, ventana, cristal, escudo, placa, espejo, manija, linea, Vc, malla, mete }) => {
      const bajo = s => 1.105 + .012 * clamp((s - 3) / 1), alto = s => s < 3.85 ? 2 : lerp(1.52, 1.2, clamp((s - 3.85) / .36)); ventana(MT.brillo, 1.42, 4.212, s => bajo(s) - .018, s => alto(s) + .02, .003); ventana(MT.vidrio, 1.52, 4.2, bajo, alto, .006); [[2.5, 2.58], [3.4, 3.5]].forEach(([a, b]) => ventana(MT.brillo, a, b, bajo, alto, .0085, 4));
      cristal(1.3, 2.06, t => .1); cristal(4.33, 4.56, t => .13, .005, 16); tubo(mat.chrome, Array.from({ length: 16 }, (_, i) => { const s = lerp(1.46, 4.22, i / 15), y1 = bajo(s) - .012; return Vc(s, clamp((y1 - 1.0) / Math.max(.08, D.cab.yr(s) - 1.0), 0, .92), .008); }), .005, 50, 5);
      caja(MT.plast, 0, 1.108, 1.31 - h - .05, 1.34, .014, .1, .005);
      // barras de techo, alerón y antena
      tubo(MT.brillo, [[2.12, 0], [2.3, .035], [3.0, .042], [3.8, .035], [4.0, 0]].map(([s, u]) => { const p = Vc(s, 1.12, 0); return [p[0] + .012, p[1] + .012 + u, p[2]]; }), .013, 40, 7); { const p = Vc(4.2, 1.99, 0); caja(pint, 0, p[1] - .03, 4.31 - h, 1.17, .05, .3, .02); caja(MT.brillo, 0, p[1] - .058, 4.34 - h, 1.1, .012, .22, .005); caja(mat.tail, 0, p[1] - .03, 4.4605 - h, .3, .01, .006, .003); caja(MT.brillo, 0, D.cab.yc(3.85) + .02, 3.85 - h, .035, .045, .14, .012); }
      // frente: parrilla hexagonal con malla, faros delgados que nacen de ella
      parche(MT.brillo, frente, .6, .905, v => { const k = v < .55 ? lerp(.43, .6, v / .55) : lerp(.6, .57, (v - .55) / .45); return [-k, k]; }, .004, { nu: 28, nv: 9 }); for (let i = 0; i < 8; i++) { const yy = .628 + i * .035, v = (yy - .6) / .305, k = (v < .55 ? lerp(.43, .6, v / .55) : lerp(.6, .57, (v - .55) / .45)) - .02; for (let j = -6; j <= 6; j++) { const c = (j + (i % 2) * .5) * .088; if (Math.abs(c) < k - .03) tubo(MT.plast, [frente(c - .034, yy, .008), frente(c, yy + .008, .011), frente(c + .034, yy, .008)], .005, 6, 4, false); } } escudo(frente, .775, .15);
      parche(MT.brillo, frente, .855, .955, v => [lerp(.61, .585, v), lerp(1.0, 1.16, v)], .006, { nu: 26, espejo: true, sube: (k, t) => .014 * t }); parche(MT.faro, frente, .868, .9, v => [.63, .93], .01, { nu: 14, nv: 2, espejo: true, sube: (k, t) => .009 * t }); tubo(mat.head, Array.from({ length: 10 }, (_, i) => frente(lerp(.6, 1.12, i / 9), .932 + .014 * i / 9, .013)), .0072, 30, 6); parche(MT.ambar, frente, .873, .897, v => [1.0, 1.07], .011, { nu: 6, nv: 2, espejo: true });
      parche(MT.plast, frente, .485, .565, v => { const k = lerp(.62, .5, v); return [-k, k]; }, .004, { nu: 24 }); parche(MT.plast, frente, .5, .66, v => [lerp(.8, .9, v), lerp(.98, .97, v)], .005, { nu: 8, espejo: true }); caja(MT.faro, 0, .335, frente(0, .335, 0)[2] - .006, .9, .035, .02, .008); placa(frente, .515, -1);
      // cola: medallón con marco, calaveras en L a los lados, defensa negra
      [1, -1].forEach(sx => { const f = (s, e) => { const p = Vc(s, .82, e); return [sx * p[0], p[1], p[2]]; }; mete(MT.rojo, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([4.34, 4.42, 4.5, 4.58].map(s => new THREE.Vector3(...f(s, .012)))), 20, .034, 8)); mete(mat.tail, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([4.35, 4.42, 4.5, 4.57].map(s => new THREE.Vector3(...f(s, .044)))), 20, .009, 6)); });
      parche(MT.rojo, atras, .955, 1.065, v => [lerp(.62, .5, v), lerp(1.12, 1.2, v)], .008, { nu: 24, espejo: true }); tubo(mat.tail, Array.from({ length: 9 }, (_, i) => atras(lerp(.56, 1.1, i / 8), 1.042, .013)), .008, 26, 6); parche(MT.brillo, atras, .985, 1.05, v => [-.5, .5], .005, { nu: 20 }); escudo(atras, 1.017, .085); placa(atras, .85, 1);
      parche(MT.rojoMate, atras, .575, .597, v => [.6, .84], .006, { nu: 8, nv: 2, espejo: true }); caja(MT.faro, 0, .385, atras(0, .385, 0)[2] + .006, .95, .04, .02, .008); caja(MT.brillo, .0, 1.18, 4.585 - h + .03, .34, .012, .014, .004);
      // cejas de los arcos: banda de plástico alrededor de cada rueda
      D.ejes.forEach(c => malla(MT.plast, [0, .5, 1].map(v => Array.from({ length: 31 }, (_, i) => { const a = -.18 + i / 30 * (PI + .36), rr = D.ra - .004 + v * .058, s = c - Math.cos(a) * rr, yy = Math.max(.25, D.wy + Math.sin(a) * rr); return costado(s, yy, .007 + .006 * Math.sin(PI * v)); })), { espejo: true }));
      espejo(1.62, 1.08); [2.38, 3.38].forEach(s => manija(s, .955)); [1.42, 2.54].forEach(s => linea([[s, .44], [s + .01, .7], [s + .01, .92], [s, 1.05]])); linea([[3.2, .64], [3.36, .8], [3.52, .92], [3.56, 1.05]]); linea([[.6, .9], [1.4, .92], [2.6, .93], [3.8, .958], [4.3, .97]], pint, .003);
      linea([[1.42, .335], [2.3, .33], [3.14, .335]], MT.faro, .007);
    });
  }
  return { accord, crv, MT };
}
