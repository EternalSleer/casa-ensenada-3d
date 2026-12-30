/* Los tres perros de la casa (cruza de pastor alemán con husky): corren por todo lo libre de la planta baja y le hacen caso a la persona.
   · crearPerro: el cuerpo. Una sola malla con huesos (un dibujo por perro), color en los vértices y mechones de pelo hechos con triángulos. Mira hacia +z; la raíz queda entre las patas.
   · crearJauria: por dónde andan y qué hacen. Todo en metros de plano, como el resto de la casa.
   Medidas de la cruza: 58 cm a la cruz. Las patas se calculan con cinemática inversa: la que apoya se queda quieta en el piso. */
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mz = (a, b, k) => a + (b - a) * k, lim = (x, a, b) => Math.max(a, Math.min(b, x)), vuelta = a => Math.atan2(Math.sin(a), Math.cos(a));
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hs = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = sm(0, 1, x - i), b = sm(0, 1, y - j), c = sm(0, 1, z - k), f = (u, v, w) => hs(i + u, j + v, k + w); return mz(mz(mz(f(0, 0, 0), f(1, 0, 0), a), mz(f(0, 1, 0), f(1, 1, 0), a), b), mz(mz(f(0, 0, 1), f(1, 0, 1), a), mz(f(0, 1, 1), f(1, 1, 1), a), b), c) - .5; };

/* pelo: cuánto mide respecto al más peludo; capa: el dibujo del manto. Para cambiar un perro, solo esta tabla */
export const PERROS = [
  { id: 'cafe', talla: 1, pelo: 1, mechones: 9800, vel: 5.3, semilla: 11 },      // el más peludo: negro con café, más negro
  { id: 'blanco', talla: 1, pelo: .62, mechones: 9000, vel: 5.7, semilla: 23 },   // peludo: negro con blanco, más negro
  { id: 'gris', talla: .94, pelo: .30, mechones: 8600, vel: 5.9, semilla: 37 }    // la perrita: un poco más chica, negra con gris y blanco, la de menos pelo
];

/* huesos: nombre, padre y lugar en reposo [x, alto, z] */
const DEL = { S: [.43, .20], E: [.299, .108], C: [.109, .118], P: [.036, .134], x: .080 }, TRA = { S: [.47, -.24], E: [.294, -.169], C: [.145, -.303], P: [.030, -.295], x: .074 };
const COLA = [[.530, -.350], [.497, -.425], [.443, -.485], [.382, -.520], [.325, -.530]];
const HUESOS = [['pelvis', -1, [0, .47, -.22]], ['pecho', 0, [0, .50, -.02]], ['cuello', 1, [0, .535, .215]], ['cabeza', 2, [0, .705, .365]], ['mandibula', 3, [0, .672, .425]], ['orejaI', 3, [.046, .765, .372]], ['orejaD', 3, [-.046, .765, .372]]];
COLA.slice(0, 4).forEach((q, i) => HUESOS.push(['cola' + i, i ? HUESOS.length - 1 : 0, [0, ...q]]));
const PATAS = []; [[DEL, 1, 1], [DEL, -1, 1], [TRA, 1, 0], [TRA, -1, 0]].forEach(([q, s, padre]) => { const b = HUESOS.length; ['S', 'E', 'C', 'P'].forEach((k, i) => HUESOS.push([`${padre ? 'del' : 'tra'}${s}${k}`, i ? b + i - 1 : padre, [s * q.x, ...q[k]]])); PATAS.push({ q, s, del: !!padre, b }); });
const angulo = (a, b) => Math.atan2(-(b[1] - a[1]), -(b[0] - a[0])), largo = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);   // 0 = hacia abajo; positivo = hacia atrás
PATAS.forEach(p => { const { S, E, C, P } = p.q; Object.assign(p, { L: [largo(S, E), largo(E, C), largo(C, P)], r: [angulo(S, E), angulo(E, C), angulo(C, P)] }); });

function mantos(T) {
  const k = new T.Color(), c = h => { k.setHex(h); return [k.r, k.g, k.b]; }, mx = (a, b, t) => a.map((v, i) => mz(v, b[i], lim(t, 0, 1)));
  const NC = c(0x120e0c), CAFE = c(0x6a4830), CLARO = c(0x967353), NB = c(0x0e0e10), BLANCO = c(0xe6e1d6), NG = c(0x101012), GRIS = c(0x4f5054), GRISC = c(0x85868a), W2 = c(0xdfdbd2);
  const ceja = (p, r) => { const d = Math.hypot(Math.abs(p[0]) - .029, (p[1] - .753) * 1.2, p[2] - .436); return 1 - sm(r * .6, r * 1.3, d); }, ojo = p => 1 - sm(.013, .023, Math.hypot(Math.abs(p[0]) - .038, p[1] - .733, p[2] - .455));
  return {   // (parte, punto en reposo, normal, ruido) → color
    cafe: (z, p, n, r) => { const ax = Math.abs(p[0]);
      if (z === 'torso') return mx(NC, CAFE, Math.max(sm(.45, .9, -n[1] + r * .5) * .75, sm(.27, .31, p[2]) * sm(.50, .455, p[1]) * sm(.018, .04, ax + r * .02)));
      if (z === 'cuello') return mx(NC, CAFE, sm(.55, .95, -n[1] + r * .5) * .45);
      if (z === 'cabeza') return mx(NC, mx(CAFE, CLARO, sm(.70, .66, p[1])), Math.max(ceja(p, .013), (1 - ojo(p)) * Math.max(sm(.700, .682, p[1] + r * .02) * sm(.395, .43, p[2]), sm(.700, .686, p[1]) * sm(.462, .485, p[2]))));
      if (z === 'boca') return mx(CAFE, NC, .35 + r); if (z === 'oreja') return mx(NC, CAFE, .12); if (z === 'orejaIn') return mx(NC, CAFE, .45);
      if (z === 'del') return mx(NC, CAFE, sm(.300, .235, p[1] + r * .05) * (1 - .55 * sm(.2, .9, -n[2]))); if (z === 'tra') return mx(NC, CAFE, Math.max(sm(.215, .16, p[1] + r * .05), sm(.25, .8, -n[0] * Math.sign(p[0]) + r) * .8, sm(.5, .95, n[2]) * sm(.40, .3, p[1]) * .7));
      return mx(NC, CAFE, sm(.35, .8, -n[1] + r * .4) * sm(-.46, -.38, p[2]) * .8); },
    blanco: (z, p, n, r) => { const ax = Math.abs(p[0]);
      if (z === 'torso') return mx(NB, BLANCO, Math.max(sm(.35, .62, -n[1] + r * .5), sm(.245, .29, p[2] + r * .05) * sm(.075, .045, ax + r * .04) * sm(.56, .52, p[1])));
      if (z === 'cuello') return mx(NB, BLANCO, sm(.12, .42, -n[1] + r * .5));
      if (z === 'cabeza') return mx(NB, BLANCO, Math.max(ceja(p, .013), (1 - ojo(p)) * Math.max(sm(.712, .694, p[1] + r * .02) * sm(.375, .41, p[2]), sm(.466, .488, p[2] + r * .02) * sm(.006, .014, ax + sm(.715, .69, p[1]) * .02), sm(.011, .006, ax + r * .004) * sm(.40, .43, p[2]))));
      if (z === 'boca') return BLANCO; if (z === 'oreja') return NB; if (z === 'orejaIn') return mx(NB, W2, .55);
      if (z === 'del') return mx(NB, BLANCO, sm(.27, .215, p[1] + r * .06)); if (z === 'tra') return mx(NB, BLANCO, Math.max(sm(.20, .15, p[1] + r * .06), sm(.35, .8, -n[0] * Math.sign(p[0]) + r) * .8));
      return mx(NB, BLANCO, sm(.352, .335, p[1] + r * .03)); },
    gris: (z, p, n, r) => { const ax = Math.abs(p[0]);
      if (z === 'torso') { const a = p[1] + r * .05 - sm(.2, .33, p[2]) * .05 * sm(.09, .03, ax) - sm(.27, .33, p[2]) * .05; return mx(mx(W2, mx(GRIS, GRISC, .4 + r), sm(.355, .39, a)), NG, sm(.385, .445, a)); }
      if (z === 'cuello') return mx(mx(W2, mx(GRIS, GRISC, .5 + r), sm(-.62, -.38, n[1] + r * .4)), NG, sm(-.42, -.02, n[1] + r * .5));
      if (z === 'cabeza') { const m = Math.max(ceja(p, .013), (1 - ojo(p)) * Math.max(sm(.712, .694, p[1] + r * .02) * sm(.375, .41, p[2]), sm(.470, .492, p[2] + r * .02) * sm(.008, .018, ax + sm(.715, .69, p[1]) * .02))); return mx(mx(NG, GRIS, sm(.05, .4, r + .25) * .35), W2, m); }
      if (z === 'boca') return W2; if (z === 'oreja') return mx(NG, GRIS, .25); if (z === 'orejaIn') return mx(GRIS, W2, .4);
      if (z === 'del' || z === 'tra') return mx(mx(NG, GRIS, sm(.42, .31, p[1] + r * .06)), W2, Math.max(sm(.285, .215, p[1] + r * .06), sm(.3, .75, -n[0] * Math.sign(p[0]) + r) * .85));
      return mx(mx(NG, GRISC, sm(.15, .7, -n[1] + r)), W2, sm(.346, .334, p[1])); }
  };
}

export function crearPerro({ THREE: T, M, MOBILE }, def) {
  const V = { p: [], n: [], c: [], si: [], sw: [], i: [] }, R = azar(def.semilla), color = mantos(T)[def.id], hex = h => { const k = new T.Color(h); return [k.r, k.g, k.b]; }, ix = Object.fromEntries(HUESOS.map((h, i) => [h[0], i])), F = def.pelo, cupo = [];
  const pon = (p, n, c, w) => { V.p.push(...p); V.n.push(...n); V.c.push(...c); V.si.push(w[0], w[2] || 0, 0, 0); V.sw.push(w[1], w[3] || 0, 0, 0); return V.p.length / 3 - 1; };
  /* tubo de anillos [alto, z, medio ancho, medio alto, forma] a lo largo de un camino en el plano yz; `x` lo corre a un lado. peso(t) → huesos; flujo: hacia dónde se peina el pelo (±1 sobre el camino) */
  function tubo(zona, an, { x = 0, N = 20, sub = 3, infla = 0, peso, flujo = -1, largoPelo = () => 0, cae = .25 }) {
    an = an.map(q => [q[0], q[1], q[2] * (1 + infla * F), q[3] * (1 + infla * F), q[4] || 0]); const L = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); if (MOBILE) sub = Math.max(2, sub - 1);
    for (let i = 0; i + 1 < an.length; i++) for (let j = 0; j < sub; j++) { const q = [an[Math.max(0, i - 1)], an[i], an[i + 1], an[Math.min(an.length - 1, i + 2)]]; L.push([0, 1, 2, 3, 4].map(m => { const v = cr(...q.map(z => z[m] || 0), j / sub); return m > 1 && m < 4 ? Math.max(.0008, v) : v; }).concat((i + j / sub) / (an.length - 1))); } L.push([...[0, 1, 2, 3, 4].map(m => an.at(-1)[m] || 0), 1]);
    const G = L.map(([y, z, a, b, q, t], j) => { const u = L[Math.max(0, j - 1)], v = L[Math.min(L.length - 1, j + 1)], h = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, ty = (v[0] - u[0]) / h, tz = (v[1] - u[1]) / h, r = []; for (let i = 0; i < N; i++) { const s = Math.sin(i / N * 6.28319), c = Math.cos(i / N * 6.28319); r.push([x + a * c * (1 + q * s), y + b * s * tz, z - b * s * ty]); } return { r, t, ty, tz, c: [x, y, z] }; });
    const nor = (j, i) => { const A = G[Math.max(0, j - 1)].r[i], B = G[Math.min(G.length - 1, j + 1)].r[i], C = G[j].r[(i + N - 1) % N], D = G[j].r[(i + 1) % N], u = [0, 1, 2].map(k => B[k] - A[k]), v = [0, 1, 2].map(k => D[k] - C[k]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const h = Math.hypot(...n) || 1, o = G[j].c, P = G[j].r[i]; if (n[0] * (P[0] - o[0]) + n[1] * (P[1] - o[1]) + n[2] * (P[2] - o[2]) < 0) n = n.map(q => -q); return n.map(q => q / h); };
    const base = V.p.length / 3, Q = []; G.forEach((g, j) => { const w = peso(g.t, g.c); g.r.forEach((p, i) => { const n = nor(j, i); Q.push(n); pon(p, n, color(zona, p, n, ruido(p[0] * 38, p[1] * 38, p[2] * 38)).map(v => v * .8), w); }); });
    for (let j = 0; j + 1 < G.length; j++) for (let i = 0; i < N; i++) { const a = base + j * N + i, b = base + j * N + (i + 1) % N, c = a + N, d = b + N; V.i.push(a, b, c, b, d, c); }
    // el sentido de las caras se arregla con la primera que tenga área
    { const at = k => V.p.slice(k * 3, k * 3 + 3), k = base + Math.floor(G.length / 2) * N, [a, b, c] = [at(k), at(k + 1), at(k + N)], u = b.map((v, q) => v - a[q]), v = c.map((w, q) => w - a[q]), n = Q[k - base], d = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; if (d < 0) for (let q = V.i.length - (G.length - 1) * N * 6; q < V.i.length; q += 3) [V.i[q], V.i[q + 1]] = [V.i[q + 1], V.i[q]]; }
    let area = 0; const ac = G.map((g, j) => { if (j) { const h = G[j - 1]; area += Math.hypot(g.c[1] - h.c[1], g.c[2] - h.c[2], (L[j][2] - L[j - 1][2]) * .8) * (L[j][2] + L[j][3]) * 3.1; } return area; });
    cupo.push({ area, pinta(n) { for (let k = 0; k < n; k++) { const o = R() * area; let j = 1; while (j < ac.length - 1 && ac[j] < o) j++; const i = Math.floor(R() * N), f = R(), g = G[j - 1].r[i], h = G[j].r[i], g2 = G[j - 1].r[(i + 1) % N], e = R(), p = g.map((v, m) => mz(mz(v, h[m], f), g2[m], e * .9)), nn = Q[(j - 1) * N + i], l = largoPelo(p, nn, G[j].t) * mz(.7, 1.2, R()); if (l < .003) continue;
      const ty = G[j].ty * flujo, tz = G[j].tz * flujo, al = zona === 'cola' ? .55 : .42; let d = [nn[0] * al + (R() - .5) * .35, nn[1] * al + ty - cae - (zona === 'torso' ? sm(.24, .32, p[2]) * .9 : 0) + (R() - .5) * .2, nn[2] * al + tz + (R() - .5) * .2]; const m = Math.hypot(...d); d = d.map(v => v / m); let s = [d[1] * nn[2] - d[2] * nn[1], d[2] * nn[0] - d[0] * nn[2], d[0] * nn[1] - d[1] * nn[0]]; const sh = Math.hypot(...s) || 1, w = .0022 + l * .075; s = s.map(v => v / sh * w);
      const w_ = peso(G[j].t, G[j].c), r = ruido(p[0] * 38, p[1] * 38, p[2] * 38), c0 = color(zona, p, nn, r), br = mz(.84, 1.16, R()), a = p.map((v, q) => v - nn[q] * .003 - s[q]), b = p.map((v, q) => v - nn[q] * .003 + s[q]), t = p.map((v, q) => v + d[q] * l), n2 = nn.map((v, q) => v * .8 + d[q] * .25), nh = Math.hypot(...n2), nt = n2.map(v => v / nh);
      const A = pon(a, nn, c0.map(v => v * br * .84), w_), B = pon(b, nn, c0.map(v => v * br * .84), w_), C = pon(t, nt, c0.map(v => v * br * 1.10 + .003), w_); V.i.push(A, B, C, B, A, C); } } });
  }
  const bola = (h, x, y, z, a, b, c, col, s = 10) => { const g = new T.SphereGeometry(1, s, Math.round(s * .7)), o = V.p.length / 3, P = g.attributes.position, k = typeof col === 'number' ? hex(col) : null; for (let i = 0; i < P.count; i++) { const n = [P.getX(i) / a, P.getY(i) / b, P.getZ(i) / c], m = Math.hypot(...n), p = [x + P.getX(i) * a, y + P.getY(i) * b, z + P.getZ(i) * c]; pon(p, n.map(v => v / m), k || col(p, n.map(v => v / m)), [ix[h], 1]); } for (let i = 0; i < g.index.count; i++) V.i.push(o + g.index.getX(i)); };
  const par = (a, b, w) => w <= 0 ? [ix[a], 1] : w >= 1 ? [ix[b], 1] : [ix[a], 1 - w, ix[b], w];

  // tronco: de la grupa al pecho
  tubo('torso', [[.505, -.385, .012, .014], [.505, -.368, .050, .052], [.497, -.335, .078, .086], [.486, -.285, .090, .104], [.478, -.21, .092, .110], [.476, -.12, .087, .102], [.464, -.02, .097, .119, -.05], [.450, .08, .106, .136, -.08], [.449, .16, .107, .140, -.10], [.462, .23, .100, .128, -.08], [.480, .285, .080, .100], [.492, .322, .046, .058], [.494, .340, .012, .014]],
    { N: 26, infla: .05, peso: (t, c) => par('pelvis', 'pecho', sm(-.17, .13, c[2])), largoPelo: (p, n) => F * (.034 + .022 * sm(.1, .28, p[2]) + .026 * sm(.2, .8, -n[1]) + .012 * sm(.6, 1, n[1]) + .028 * sm(-.27, -.36, p[2])) + .004 });
  // cuello con melena
  tubo('cuello', [[.462, .140, .082, .112], [.500, .195, .092, .120], [.552, .245, .088, .112], [.606, .288, .080, .099], [.655, .325, .073, .086], [.698, .356, .064, .070], [.716, .378, .034, .038]],
    { N: 22, infla: .15, peso: t => t < .5 ? par('pecho', 'cuello', sm(.04, .42, t)) : par('cuello', 'cabeza', sm(.72, .98, t)), largoPelo: (p, n) => F * (.052 + .018 * sm(.1, .8, -n[1])) + .005, cae: .45 });
  // cabeza: cráneo, caída de la frente y hocico
  tubo('cabeza', [[.708, .312, .022, .024], [.710, .330, .054, .048], [.714, .358, .073, .060], [.717, .392, .077, .062], [.713, .422, .069, .056], [.703, .446, .055, .0475], [.692, .467, .0435, .0405], [.687, .492, .0385, .0385], [.6835, .525, .0350, .0345], [.6815, .553, .0305, .0305], [.681, .571, .0225, .0235], [.681, .580, .007, .008]],
    { N: 24, peso: () => [ix.cabeza, 1], largoPelo: (p, n) => p[2] > .462 ? .0035 : (F * (.010 + .042 * sm(.430, .37, p[2]) * sm(.745, .69, p[1])) + .004), cae: .15 });
  tubo('boca', [[.660, .420, .036, .019], [.656, .446, .035, .019], [.6545, .482, .0300, .0165], [.6555, .518, .0250, .0140], [.6575, .546, .0180, .0105], [.659, .556, .005, .005]], { N: 14, sub: 2, peso: () => [ix.mandibula, 1], largoPelo: () => .004 + F * .004 });
  bola('cabeza', 0, .6945, .5745, .0185, .0135, .0140, 0x0b0b0c, 12); bola('mandibula', 0, .6675, .497, .0175, .004, .047, 0xb5606a, 10); bola('cabeza', 0, .6600, .500, .0235, .004, .05, 0x1a1112, 8);
  for (const s of [1, -1]) { bola('cabeza', s * .0350, .7335, .4550, .0128, .0098, .0105, 0x0d0b0a, 10); bola('cabeza', s * .0366, .7340, .4588, .0098, .0080, .0088, 0x5a3417, 10); bola('cabeza', s * .0376, .7343, .4628, .0058, .0056, .0058, 0x050404, 8); bola('cabeza', s * .0362, .7376, .4676, .0019, .0019, .0015, 0xffffff, 6);
    // oreja parada: lámina curva con dos caras
    const h = s > 0 ? 'orejaI' : 'orejaD', alto = .092, U = 10, W = 8, gi = s * .42; for (const cara of [1, -1]) { const o = V.p.length / 3; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const v = j / W, a = (i / U * 2 - 1) * mz(1.95, 1.2, v), k = Math.pow(1 - v, .78) * (1 + .16 * Math.sin(v * 3.1)), r = cara > 0 ? 1 : .88, lx = .0315 * k * r * Math.sin(a), lz = -.030 * k * r * Math.cos(a), p = [s * .049 + lx * Math.cos(gi) + lz * Math.sin(gi) + s * v * .014, .762 + v * alto, .372 - lx * Math.sin(gi) + lz * Math.cos(gi) + v * .006], n0 = [Math.sin(a) * Math.cos(gi) - Math.cos(a) * Math.sin(gi), .25, -Math.sin(a) * Math.sin(gi) - Math.cos(a) * Math.cos(gi)].map(e => e * cara), q = Math.hypot(...n0), n = n0.map(e => e / q); pon(p, n, color(cara > 0 ? 'oreja' : 'orejaIn', p, n, 0), [ix[h], 1]); } for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const a = o + j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; cara < 0 ? V.i.push(a, c, b, b, c, d) : V.i.push(a, b, c, b, d, c); } } }
  // patas: el camino pasa por las articulaciones; s = 0 hombro, 1 codo, 2 muñeca, 3 dedos
  const pata = (zona, { q, s, b }, an, lp) => { const J = [q.S, q.E, q.C, q.P], en = k => { const i = lim(Math.floor(k), 0, 2), f = k - i; return [mz(J[i][0], J[i + 1][0], f), mz(J[i][1], J[i + 1][1], f)]; }, ks = an.map(a => a[0]);
    tubo(zona, an.map(([k, a, h, dz = 0]) => { const e = en(k), g = k > .7 ? 1.17 : 1.05; return [e[0], e[1] + dz, a * g, h * g]; }), { x: s * q.x, N: 14, flujo: 1, cae: .15, largoPelo: lp, peso: t => { const f = t * (ks.length - 1), i = Math.min(ks.length - 2, Math.floor(f)), k = mz(ks[i], ks[i + 1], f - i), n = lim(Math.round(k), 1, 3), w = sm(n - .20, n + .20, k); return w <= 0 ? [b + n - 1, 1] : w >= 1 ? [b + n, 1] : [b + n - 1, 1 - w, b + n, w]; } });
    const cc = (p, n) => color(zona, p, n, 0), h = HUESOS[b + 3][0], [y, z] = q.P, k = zona === 'del' ? 1 : .92; bola(h, s * q.x, .021, z + .018, .030 * k, .0205, .042 * k, cc, 12); [-1.5, -.5, .5, 1.5].forEach(e => bola(h, s * q.x + e * .0135 * k, .0145, z + (Math.abs(e) > 1 ? .046 : .056) * k, .0092, .0125, .0165, cc, 8)); [-1.5, -.5, .5, 1.5].forEach(e => bola(h, s * q.x + e * .0135 * k, .010, z + (Math.abs(e) > 1 ? .062 : .072) * k, .0028, .0032, .006, 0x1a1816, 6)); };
  PATAS.forEach(p => p.del ? pata('del', p, [[-.32, .020, .030], [-.18, .042, .062], [.1, .046, .066], [.5, .042, .056], [.9, .034, .041], [1.1, .031, .036], [1.5, .0255, .0285], [1.85, .0225, .0245], [2.05, .0225, .0255], [2.4, .0205, .0220], [2.8, .0215, .0235], [3.02, .018, .018]], (r, n) => F * (.012 + .030 * sm(.3, .9, -n[2]) * sm(.12, .24, r[1])) + .0045)
    : pata('tra', p, [[-.35, .024, .040], [-.18, .050, .086], [.15, .057, .094], [.5, .053, .082], [.85, .043, .058], [1.1, .036, .044], [1.45, .0275, .0325], [1.8, .0205, .0255], [2.02, .0190, .0265], [2.4, .0180, .0205], [2.8, .0195, .0215], [3.02, .016, .016]], (r, n) => F * (.018 + .044 * sm(.25, .9, -n[2]) * sm(.20, .33, r[1])) + .0045));
  // cola poblada
  tubo('cola', [[.528, -.338, .024, .026], ...COLA.slice(1, 4).map(([y, z], i) => [y, z, [.027, .029, .026][i] * mz(.72, 1, F), [.028, .030, .026][i] * mz(.72, 1, F)]), [.335, -.529, .014, .014], [.318, -.529, .003, .003]], { N: 14, flujo: 1, cae: .1, peso: t => { const k = t * 4.4, i = Math.min(3, Math.floor(k)), w = i < 3 ? sm(.6, 1, k - i) * .5 : 0, u = i > 0 ? (1 - sm(0, .4, k - i)) * .5 : 0; return w > 0 ? [ix['cola' + i], 1 - w, ix['cola' + (i + 1)], w] : u > 0 ? [ix['cola' + i], 1 - u, ix['cola' + (i - 1)], u] : [ix['cola' + i], 1]; }, largoPelo: (p, n, t) => F * (.070 - .02 * t) + .010 });
  { const A = cupo.reduce((a, q) => a + q.area, 0), n = def.mechones * (MOBILE ? .5 : 1); cupo.forEach(q => q.pinta(Math.round(n * q.area / A))); }

  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(V.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(V.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(V.p.length / 3 * 2), 2)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(V.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(V.sw, 4)); g.setIndex(V.i);
  const raiz = new T.Group(), H = HUESOS.map(([n, , p]) => { const b = new T.Bone(); b.name = n; return b; }); HUESOS.forEach(([, a, p], i) => { const o = a < 0 ? [0, 0, 0] : HUESOS[a][2]; H[i].position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); if (a >= 0) H[a].add(H[i]); });
  const malla = new T.SkinnedMesh(g, M), talla = new T.Group(); talla.add(H[0], malla); raiz.add(talla); raiz.updateMatrixWorld(true); malla.bind(new T.Skeleton(H)); malla.boundingSphere = new T.Sphere(new T.Vector3(0, .4, 0), 1.1); g.boundingSphere = malla.boundingSphere.clone(); g.boundingBox = new T.Box3(new T.Vector3(-.4, 0, -.9), new T.Vector3(.4, 1.1, .9)); talla.scale.setScalar(def.talla);
  malla.userData.persona = malla.userData.noEdge = raiz.userData.persona = true; malla.receiveShadow = true; malla.castShadow = !MOBILE;   // con sombra del sol solo en la versión completa: pide rehacer la sombra en cada cuadro
  malla.raycast = () => {};
  const b = Object.fromEntries(H.map(h => [h.name, h])); ['cuello', 'cabeza', 'cola0', 'cola1', 'cola2', 'cola3', 'pecho', 'pelvis'].forEach(k => { b[k].rotation.order = 'YXZ'; });
  const E = { fase: R(), t: R() * 9, v: 0, sit: 0, juego: 0, giro: 0, mx: 0, my: 0, baja: 0, cola: .3, menea: 0, jadeo: 0 };
  /* pone el cuerpo. o: v (m/s), giro (rad/s, + a su derecha), sit, juego (reverencia), baja (olfatea), miraY / miraX (a dónde voltea: + a su izquierda / + hacia abajo), alegre, jadeo: todo de 0 a 1 */
  function anima(dt, o) {
    const k = r => 1 - Math.exp(-dt * r); E.t += dt; E.v += (o.v / def.talla - E.v) * k(14); E.giro += (o.giro - E.giro) * k(8); E.sit += lim((o.sit || 0) - E.sit, -dt * 2.6, dt * 1.9); E.juego += lim((o.juego || 0) - E.juego, -dt * 4, dt * 3.4); E.my += ((o.miraY || 0) - E.my) * k(7); E.mx += ((o.miraX || 0) - E.mx) * k(7); E.baja += ((o.baja || 0) - E.baja) * k(3.5); E.menea += ((o.alegre || 0) - E.menea) * k(3); E.jadeo += ((o.jadeo || 0) - E.jadeo) * k(2);
    const v = E.v, wT = sm(1.05, 1.7, v), wG = sm(2.9, 3.9, v), paso = .45 + .28 * v, mueve = Math.max(v, Math.min(.7, Math.abs(E.giro) * .28)); E.fase = (E.fase + dt * mueve / paso) % 1;
    const st = sm(0, 1, E.sit), jg = sm(0, 1, E.juego) * (1 - st), dp = mz(mz(.62, .46, wT), .28, wG), A = paso * dp / 2 * (v / Math.max(mueve, .01)), alza = sm(.03, .5, mueve), f2 = E.fase * 6.28319, an = Math.sin(E.t * 1.9), rem = Math.sin(jg * 3 + E.t * 9) * .02 * jg;
    // tronco: alto, cabeceo de la pelvis (+ = la nariz baja) y arqueo del lomo
    const trote = Math.cos(f2 * 2) * .010 * wT * (1 - wG), Y = .47 - .012 * wT - .025 * wG + trote + wG * .028 * Math.cos(f2 + 2.4) - st * .288 - jg * .025 + .0015 * an, Zp = -.22 - st * .055, C = wG * .13 * Math.sin(f2 + .9) - st * .78 + jg * .43, lomo = wG * .24 * Math.sin(f2 + 2.7) + st * .14 - jg * .12;
    b.pelvis.position.set(Math.sin(f2) * .006 * alza * (1 - wG) + jg * .5 * rem, Y, Zp); b.pelvis.rotation.set(C, 0, lim(E.giro, -4, 4) * .022 * sm(1.5, 4, v)); b.pecho.rotation.set(lomo, lim(-E.giro, -3.5, 3.5) * .085, 0);
    const resp = 1 + (.006 + .012 * E.jadeo) * Math.sin(E.t * mz(2.2, 15, E.jadeo)); b.pecho.scale.set(resp, 1, 1); ['delta'].forEach(() => { });
    const ct = C + lomo, cu = wG * .34 + wT * .06 + E.baja * 1.05 - st * -.42 * 0 + st * .30 - jg * .55 + .05 * Math.sin(f2 * 2) * (1 - wG) * alza * .5 + E.mx * .25, cab = E.mx + E.baja * .55 + .02 * an; b.cuello.rotation.set(cu, E.my * .45, 0); b.cabeza.rotation.set(cab - ct - cu, E.my * .55, E.my * .06 + (o.ladea || 0));
    b.mandibula.rotation.x = E.jadeo * (.26 + .05 * Math.sin(E.t * 15)) + .02; const or = -.10 * wG + (o.oreja || 0) * .15 + .03 * Math.sin(E.t * 3.1 + def.semilla) * Math.max(0, Math.sin(E.t * .7)); b.orejaI.rotation.set(-.12 + or * 2.2 * -1, 0, -.04); b.orejaD.rotation.set(-.12 + or * 2.2 * -1, 0, .04);
    // cola: en alto y meneándose si está contento, tendida al correr, en el piso si se sienta
    const sube = mz(mz(.15 + E.menea * .95, .62, wG), .45, st), dob = mz(mz(.10 + E.menea * .30, .02, wG), .10, st), me = Math.sin(E.t * mz(6, 13.5, E.menea)) * mz(.05, .55, E.menea) * (1 - .6 * wG); b.cola0.rotation.set(sube - C, me * .8 - E.giro * .05, 0); for (let i = 1; i < 4; i++) b['cola' + i].rotation.set(dob + .03 * Math.sin(f2 * 2 - i), me * .35 + .10 * Math.sin(E.t * 13.5 - i * .7) * E.menea - E.giro * .03, 0);
    // patas
    const cP = Math.cos(C), sP = Math.sin(C), cT = Math.cos(ct), sT = Math.sin(ct), px = [.20 - 0, .03]; // el pecho respecto a la pelvis en reposo: z +.20, alto +.03
    const pec = [Y + .03 * cP - .20 * sP, Zp + .03 * sP + .20 * cP], DESF = { L0: 0, R0: mz(.5, .13, wG), L1: mz(mz(.25, .5, wT), .47, wG), R1: mz(mz(.75, 1, wT), .60, wG) };
    PATAS.forEach(p => { const { q, s, del, b: B, L: l, r } = p, ph = (E.fase + DESF[(s > 0 ? 'L' : 'R') + (del ? 1 : 0)] + 1) % 1; let z, y = 0, f3, f4 = 0;
      if (ph < dp) { const u = ph / dp; z = A * (1 - 2 * u); f3 = del ? mz(-.12, .42, u * u) : mz(-.16, .62, u * u); } else { const u = (ph - dp) / (1 - dp), h = Math.sin(Math.PI * u); z = -A * Math.cos(Math.PI * u); y = h * mz(mz(.045, .075, wT), del ? .12 : .10, wG); f3 = del ? mz(.42, -.12, u) + h * mz(.7, 1.35, wT) : mz(.62, -.16, u) + h * .55; f4 = h * .9; }
      const rep = del ? r[2] : r[2]; f3 = mz(rep, f3, alza); z *= alza; y *= alza; f4 *= alza;
      // sentado y reverencia: las patas van a un lugar fijo
      if (del) { z = mz(z, -.075, st); z = mz(z, .185, jg); f3 = mz(mz(f3, -.02, st), -.95, jg); y = mz(y, 0, Math.max(st, jg)); } else { z = mz(z, .215, st); f3 = mz(f3, -1.28, st); y = mz(y, 0, Math.max(st, jg)); }
      const o_ = del ? [q.S[0] - .50, q.S[1] + .02] : [q.S[0] - .47, q.S[1] + .22], S = del ? [pec[0] + o_[0] * cT - o_[1] * sT, pec[1] + o_[0] * sT + o_[1] * cT] : [Y + o_[0] * cP - o_[1] * sP, Zp + o_[0] * sP + o_[1] * cP], P = [q.P[0] + y, q.P[1] + z], Cc = [P[0] + l[2] * Math.cos(f3), P[1] + l[2] * Math.sin(f3)];
      let dy = Cc[0] - S[0], dz = Cc[1] - S[1], d = Math.hypot(dy, dz); const mxd = (l[0] + l[1]) * .995; d = lim(d, Math.abs(l[0] - l[1]) + .01, mxd); const fd = Math.atan2(-dz, -dy), a = Math.acos(lim((l[0] * l[0] + d * d - l[1] * l[1]) / (2 * l[0] * d), -1, 1)), f1 = fd + (del ? a : -a), Ey = S[0] - l[0] * Math.cos(f1), Ez = S[1] - l[0] * Math.sin(f1), Cy = S[0] - d * Math.cos(fd), Cz = S[1] - d * Math.sin(fd), f2_ = Math.atan2(-(Cz - Ez), -(Cy - Ey)), base = del ? ct : C;
      H[B].rotation.set(f1 - r[0] - base, 0, s * (del ? -.02 + jg * .10 : -.01 + st * .22)); H[B + 1].rotation.x = (f2_ - r[1]) - (f1 - r[0]); H[B + 2].rotation.x = (f3 - r[2]) - (f2_ - r[1]); H[B + 3].rotation.x = f4 - (f3 - r[2]); });
  }
  anima(.001, { v: 0, giro: 0 }); return { raiz, malla, anima, E, def, tri: V.i.length / 3 };
}

/* ---------- la jauría ----------
   Lo libre para ellos: patio trasero, pasillo lateral, patio frontal y cochera. Nunca la calle ni adentro de la casa.
   Solos: uno guía una vuelta larga y los otros dos lo persiguen; luego descansan, huelen, se sientan y uno invita a jugar otra vez.
   Con la persona afuera: llegan corriendo, la saludan, caminan con ella y, si se queda quieta, se sientan a verla. Si está adentro, uno la espera en la puerta más cercana. */
const LIBRES = [[0, 0, 9.02, 4.16], [0, 3.6, 1.43, 17.5], [0, 17.3, 5.95, 19.86], [5.75, 13.98, 12.42, 19.80]];
const VUELTAS = {   // puntos de paso de cada vuelta (se acomodan al lugar libre más cercano)
  larga: [[1.0, 2.6], [1.0, 1.0], [2.5, .55], [4.0, 1.1], [4.8, 2.9], [8.2, 2.7], [8.35, 1.3], [8.5, 3.0], [5.4, 3.4], [2.4, 3.3], [.75, 3.7], [.72, 9], [.72, 15.5], [.62, 18.2], [3.6, 18.5], [6.3, 18.4], [6.4, 14.4], [9.3, 14.25], [11.9, 14.3], [9.3, 14.25], [6.4, 14.6], [6.2, 18.6], [3.2, 18.2], [.62, 18.0], [.72, 12], [.72, 6]],
  atras: [[1.0, 2.6], [1.0, 1.0], [2.5, .55], [4.0, 1.1], [4.8, 2.9], [8.2, 2.7], [8.35, 1.3], [8.5, 3.0], [5.4, 3.4], [2.4, 3.3]],
  frente: [[3.0, 18.4], [6.3, 18.4], [6.4, 14.4], [9.3, 14.25], [11.9, 14.3], [9.3, 14.25], [6.35, 14.6], [6.2, 18.7], [2.6, 18.2], [.7, 17.9], [.72, 13.5], [.7, 17.6]]
};
export const AREA = {};   // m² libres y largo de la vuelta, para enseñarlos

export function crearJauria({ THREE: T, M, MOBILE, CX, CZ, holgura }) {
  const raiz = new T.Group(), c = .1, nx = 126, ny = 200, R = azar(5), PISO = .024; raiz.visible = false; raiz.userData.persona = true;
  let D = null;   // holgura de cada casilla (0 = no es suyo)
  const enPatio = (x, y) => LIBRES.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
  function mapa() { D = new Float32Array(nx * ny); let n = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) * c, y = (j + .5) * c; if (!enPatio(x, y)) continue; const h = holgura(x, y); D[j * nx + i] = h; if (h > .02) n++; } AREA.m2 = n * c * c;
    // lo que no se alcanza desde el patio trasero no cuenta
    const ve = new Uint8Array(nx * ny), s = [cerca(1.2, 2.9)]; ve[s[0]] = 1; while (s.length) { const q = s.pop(); for (const d of [1, -1, nx, -nx]) { const k = q + d; if (k >= 0 && k < nx * ny && !ve[k] && D[k] >= .16) { ve[k] = 1; s.push(k); } } } for (let k = 0; k < nx * ny; k++) if (!ve[k] && D[k] >= .16) D[k] = .1; }
  const celda = (x, y) => lim(Math.floor(y / c), 0, ny - 1) * nx + lim(Math.floor(x / c), 0, nx - 1), centro = k => [(k % nx + .5) * c, (Math.floor(k / nx) + .5) * c];
  const h = (x, y) => { if (x < 0 || y < 0 || x > nx * c || y > ny * c) return 0; const u = lim(x / c - .5, 0, nx - 1.001), v = lim(y / c - .5, 0, ny - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * nx + i; return mz(mz(D[k], D[k + 1], a), mz(D[k + nx], D[k + nx + 1], a), b); };
  function cerca(x, y, m = .2) { let b = -1, bd = 1e9; const i0 = Math.floor(x / c), j0 = Math.floor(y / c); for (let r = 0; r < 200 && b < 0 || r * c < Math.sqrt(bd) && r < 200; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const u = i0 + i, v = j0 + j; if (u < 0 || v < 0 || u >= nx || v >= ny || D[v * nx + u] < m) continue; const d = (i * i + j * j) * c * c; if (d < bd) { bd = d; b = v * nx + u; } } return b; }
  const G = new Float32Array(nx * ny), DE = new Int32Array(nx * ny);
  function ruta(ax, ay, bx, by) {   // A* por lo holgado y luego se suaviza: los perros no dan vueltas en ángulo
    const A = cerca(ax, ay, .16), B = cerca(bx, by); if (A < 0 || B < 0) return null; G.fill(1e9); DE.fill(-1); G[A] = 0; const mo = [[0, A]], bi = B % nx, bj = Math.floor(B / nx), he = new Uint8Array(nx * ny);
    const mete = e => { mo.push(e); let i = mo.length - 1; while (i) { const q = (i - 1) >> 1; if (mo[q][0] <= mo[i][0]) break; [mo[q], mo[i]] = [mo[i], mo[q]]; i = q; } }, saca = () => { const r = mo[0], u = mo.pop(); if (mo.length) { mo[0] = u; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= mo.length) break; if (k + 1 < mo.length && mo[k + 1][0] < mo[k][0]) k++; if (mo[i][0] <= mo[k][0]) break; [mo[i], mo[k]] = [mo[k], mo[i]]; i = k; } } return r; };
    while (mo.length) { const q = saca()[1]; if (he[q]) continue; he[q] = 1; if (q === B) break; const i = q % nx, j = Math.floor(q / nx); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const x = i + a, y = j + b, k = y * nx + x; if (x < 0 || y < 0 || x >= nx || y >= ny || D[k] < .16 || he[k]) continue; const w = G[q] + Math.hypot(a, b) * (1 + Math.max(0, .42 - D[k]) * 5); if (w < G[k]) { G[k] = w; DE[k] = q; mete([w + Math.hypot(x - bi, y - bj), k]); } } }
    if (DE[B] < 0 && A !== B) return null; let p = []; for (let q = B; q >= 0; q = DE[q]) p.unshift(centro(q)); p = p.filter((_, i) => i % 2 === 0 || i === p.length - 1);
    for (let n = 0; n < 5; n++) p = p.map((q, i) => { if (!i || i === p.length - 1) return q; const m = [(p[i - 1][0] + p[i + 1][0]) / 4 + q[0] / 2, (p[i - 1][1] + p[i + 1][1]) / 4 + q[1] / 2]; return h(...m) > .18 ? m : q; });
    return p;
  }
  const largoDe = r => r.reduce((a, q, i) => i ? a + Math.hypot(q[0] - r[i - 1][0], q[1] - r[i - 1][1]) : 0, 0);

  // sombra de contacto: una mancha por perro
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.5, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const mS = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false }), gS = new T.PlaneGeometry(.52, 1.16).rotateX(-Math.PI / 2);
  const perros = PERROS.map((def, i) => { const q = crearPerro({ THREE: T, M, MOBILE }, def), s = new T.Mesh(gS, mS); s.position.y = .012; s.renderOrder = 5; s.raycast = () => {}; s.userData.persona = s.userData.noEdge = true; q.raiz.add(s); raiz.add(q.raiz); return Object.assign(q, { i, x: 2 + i, y: 3, a: 0, v: 0, w: 0, r: null, k: 0, tope: 0, t: 0, que: 'para', dura: 1, mira: null, sit: 0, juego: 0, baja: 0, alegre: .3, cansa: 0, plan: 0 }); });

  /* ---- lo que hacen ---- */
  const J = { modo: 'ronda', t: 0, dura: 18, lider: 0, vuelta: null, n: 0, llamada: 0, foco: 'larga', P: null, quieta: 0, salio: 0 };
  const ve = (d, x, y, v) => { d.r = ruta(d.x, d.y, x, y); d.k = 0; d.tope = v; return !!d.r; }, para = d => { d.r = null; }, dist = (a, x, y) => Math.hypot(a.x - x, a.y - y), algun = l => l[Math.floor(R() * l.length)];
  const libreAl = () => { for (let n = 0; n < 60; n++) { const r = LIBRES[J.foco === 'atras' ? 0 : J.foco === 'frente' ? 2 + (R() < .5 ? 1 : 0) : Math.floor(R() * 4)], x = mz(r[0], r[2], R()), y = mz(r[1], r[3], R()); if (h(x, y) > .3 && perros.every(p => dist(p, x, y) > 1.0)) return [x, y]; } return [1.2, 2.9]; };
  function ronda(l) { J.modo = 'ronda'; J.t = 0; J.dura = 15 + R() * 9; J.lider = l; J.n = 0; const V = VUELTAS[J.foco] || VUELTAS.larga, d = perros[l]; let b = 0, m = 1e9; V.forEach((q, i) => { const e = dist(d, ...q); if (e < m) { m = e; b = i; } }); J.vuelta = V; J.n = b; J.pos = R() < .5 && J.foco !== 'larga' ? -1 : 1; perros.forEach(p => { p.que = 'corre'; p.plan = p === d ? 0 : .5 + R() * .7; p.sit = p.juego = p.baja = 0; if (p !== d) para(p); }); }
  function calma() { J.modo = 'calma'; J.t = 0; J.dura = 9 + R() * 6; perros.forEach(p => { p.que = 'elige'; p.t = 0; p.dura = R() * 1.2; }); }
  function invita(quien) { J.modo = 'invita'; J.t = 0; J.dura = 2.6; J.lider = quien; const d = perros[quien], o = perros.filter(p => p !== d).sort((a, b) => dist(a, d.x, d.y) - dist(b, d.x, d.y))[0]; perros.forEach(p => { p.que = 'invita'; p.sit = 0; p.baja = 0; para(p); p.mira = p === d ? o : d; }); }
  const guiaRuta = d => {   // el guía encadena los puntos de la vuelta en un solo camino para no frenar en cada uno
    const V = J.vuelta; let r = [], x = d.x, y = d.y; for (let n = 0; n < 5; n++) { J.n = (J.n + J.pos + V.length) % V.length; const q = ruta(x, y, ...V[J.n]); if (!q) continue; r = r.concat(r.length ? q.slice(1) : q); [x, y] = r.at(-1); } for (let n = 0; n < 6; n++) r = r.map((q, i) => { if (!i || i === r.length - 1) return q; const m = [(r[i - 1][0] + r[i + 1][0]) / 4 + q[0] / 2, (r[i - 1][1] + r[i + 1][1]) / 4 + q[1] / 2]; return h(...m) > .2 ? m : q; }); d.r = r; d.k = 0; };

  function piensa(dt) {
    perros.forEach(p => { p.pega = false; });
    J.t += dt; const P = J.P; J.llamada = Math.max(0, J.llamada - dt); const cercaP = P && P.afuera && (J.llamada > 0 || P.d < 9);
    if (P) { J.quieta = P.vel < .25 ? J.quieta + dt : 0; if (J.salio > 0) J.salio -= dt; }
    // la persona sale o llama
    if (cercaP && J.salio <= 0 && !['saluda', 'sigue', 'junto'].includes(J.modo)) { J.modo = 'saluda'; J.t = 0; perros.forEach((p, i) => { p.que = 'va'; p.plan = i * .12; p.sit = p.juego = p.baja = 0; p.alegre = 1; }); }
    if (['saluda', 'sigue', 'junto'].includes(J.modo)) {
      if (!P || !P.afuera) { calma(); return; }
      if (J.modo === 'saluda' && J.t > 5.5) { J.modo = 'sigue'; J.t = 0; }
      if (J.modo === 'sigue' && J.quieta > 1.5) { J.modo = 'junto'; J.t = 0; }
      if (J.modo === 'junto' && P.vel > .5) { J.modo = 'sigue'; J.t = 0; }
      if (J.modo === 'junto' && J.t > 13 && J.llamada <= 0) { J.salio = 24; invita(Math.floor(R() * 3)); return; }   // se aburren y se van a correr un rato
      const fren = J.modo === 'junto' || J.modo === 'saluda' && J.quieta > .6, angosto = h(P.x, P.y) < .62, S = angosto ? (fren ? [[1.0, 0], [2.0, 0], [-1.0, 0]] : [[-1.05, 0], [-2.0, 0], [1.6, 0]]) : fren ? [[.72, .98], [.86, -.86], [1.42, .66]] : [[-.95, .75], [-1.25, -.75], [1.55, .55]];
      perros.forEach((p, i) => { p.alegre = J.modo === 'saluda' ? 1 : J.modo === 'junto' ? .75 : .7; p.mira = P; p.juego = 0; p.plan -= dt; const [f, l] = S[i], ca = Math.cos(P.cuerpo), sa = Math.sin(P.cuerpo), gx = P.x + ca * f - sa * l, gy = P.y + sa * f + ca * l, d = dist(p, gx, gy), dp = dist(p, P.x, P.y);
        const llego = d < (p.r ? .22 : fren ? .55 : .6) || dp < .66;
        if (llego && P.vel < .4) { para(p); p.t += dt; p.sit = J.modo === 'junto' && p.t > .5 + i * .45 ? 1 : 0; p.que = 'mira'; } else { p.sit = 0; if (p.E.sit < .25) { p.t = 0; if (p.plan <= 0) { p.plan = .3; ve(p, gx, gy, d > 3 ? p.def.vel * .92 : d > 1.2 ? 2.6 : Math.max(1.15, P.vel * 1.15)); } else p.tope = d > 3 ? p.def.vel * .92 : d > 1.2 ? 2.6 : Math.max(1.15, P.vel * 1.15); p.que = 'va'; } } });
      return;
    }
    if (J.modo === 'invita') { perros.forEach(p => { p.juego = p.i === J.lider && J.t > .5 ? 1 : 0; p.alegre = 1; }); if (J.t > J.dura) ronda(J.lider); return; }
    if (J.modo === 'ronda') {
      const g = perros[J.lider]; g.alegre = .5; g.mira = null; if (!g.r || g.k > g.r.length - 20) guiaRuta(g); g.tr = g.v < .6 ? (g.tr || 0) + dt : 0;
      if (g.tr > .55) {   // se estorban: guía el que tenga el paso libre y se van para el otro lado
        g.tr = 0; const fr = p => perros.reduce((a, o) => o === p ? a : a + Math.max(0, 1.5 - dist(o, p.x + Math.cos(p.a) * .8, p.y + Math.sin(p.a) * .8)), 0) - h(p.x, p.y), n = [...perros].sort((a, b) => fr(a) - fr(b))[0]; J.lider = n.i; J.pos = -J.pos; perros.forEach(p => { para(p); p.plan = p === n ? 0 : .7; }); let b = 0, m = 1e9; J.vuelta.forEach((q, i) => { const e = dist(n, ...q) + Math.abs(vuelta(Math.atan2(q[1] - n.y, q[0] - n.x) - n.a)) * .8; if (e > .8 && e < m) { m = e; b = i; } }); J.n = b - J.pos; return;
      } g.tope = g.def.vel * (.90 + .1 * Math.sin(J.t * .8));
      perros.forEach(p => { if (p === g) return; p.mira = null; p.alegre = .5; p.plan -= dt; const d = dist(p, g.x, g.y), at = .75 + .6 * ((p.i - g.i + 3) % 3 - 1); if (p.plan <= 0) { p.plan = .32 + R() * .12; if (d > .9) ve(p, g.x - Math.cos(g.a) * at * .4, g.y - Math.sin(g.a) * at * .4, 0); } p.tope = lim(g.v + (d - at - .35) * 2.6, .5, p.def.vel * 1.06); p.pega = true; });
      if (J.t > J.dura) calma(); return;
    }
    // calma: cada quien lo suyo
    perros.forEach(p => { p.t += dt; const esp = P && !P.afuera && P.abajo && P.puerta && p.i === (J.lider + 1) % 3;
      if (esp && p.que !== 'puerta' && dist(p, ...P.puerta) > .5) { p.que = 'puerta'; p.sit = p.baja = 0; p.dura = 30; p.t = 0; }
      if (p.que === 'puerta') { p.mira = P; p.alegre = .8; if (!P || P.afuera || !P.puerta) { p.que = 'elige'; p.dura = 0; } else { p.plan -= dt; if (dist(p, ...P.puerta) < .35) { para(p); p.sit = 1; } else if (p.plan <= 0) { p.plan = .6; p.sit = 0; ve(p, ...P.puerta, J.llamada > 0 ? p.def.vel * .9 : 2.4); } } return; }
      if (p.que === 'pasea') { p.baja = p.r && Math.sin(p.t * 1.1 + p.i) > -.2 ? 1 : .15; if (!p.r) { p.que = 'elige'; p.dura = p.t + .6; } return; }
      if (p.t > p.dura) { const q = R(); p.t = 0; p.mira = R() < .6 ? algun(perros.filter(o => o !== p)) : null; p.alegre = .25 + R() * .3; if (q < .45) { p.que = 'sienta'; p.sit = 1; p.baja = 0; p.dura = 4 + R() * 5; } else if (q < .85) { p.que = 'pasea'; p.sit = 0; p.dura = 9; ve(p, ...libreAl(), 1.05); } else { p.que = 'para'; p.sit = 0; p.baja = R() < .5 ? 1 : 0; p.dura = 2 + R() * 2; } } });
    if (J.t > J.dura) invita(Math.floor(R() * 3));
  }

  function mueve(d, dt) {
    let va = 0, w = 0; const listo = d.E.sit < .3 && d.E.juego < .3;
    if (d.r && listo) { const r = d.r, L = .24 + .17 * d.v; while (d.k < r.length - 1 && dist(d, ...r[d.k]) < L) d.k++; const q = r[d.k], fin = d.k >= r.length - 1, dq = dist(d, ...q);
      if (fin && dq < .16) d.r = null; else { const e = vuelta(Math.atan2(q[1] - d.y, q[0] - d.x) - d.a), ho = h(d.x + Math.cos(d.a) * d.v * .22, d.y + Math.sin(d.a) * d.v * .22); let q2 = r[Math.min(r.length - 1, d.k + Math.round(d.v * 2.2))], e2 = Math.abs(vuelta(Math.atan2(q2[1] - q[1], q2[0] - q[0]) - d.a)); if (q2 === q) e2 = 0;
        va = d.tope * lim(1.15 - Math.abs(e) * .75 - e2 * .22, .14, 1) * mz(.5, 1, sm(.16, .32, ho)); if (fin && !d.pega) va = Math.min(va, Math.sqrt(2 * 3.2 * dq) * .8 + .12); w = lim(e * 7, -1, 1) * Math.min(6.2, Math.max(2.6, 9 / Math.max(d.v, .8))) * Math.min(1, Math.abs(e) * 7 + .02); } }
    else if (!d.r && d.mira && d.E.sit < .9) { const e = vuelta(Math.atan2(d.mira.y - d.y, d.mira.x - d.x) - d.a); if (Math.abs(e) > (d.sit ? .25 : .7) && d.E.sit < .2) w = Math.sign(e) * Math.min(2.6, Math.abs(e) * 3); }
    if (d.v > .4) perros.forEach(o => { if (o === d) return; const x = o.x - d.x, y = o.y - d.y, f = x * Math.cos(d.a) + y * Math.sin(d.a), l = -x * Math.sin(d.a) + y * Math.cos(d.a); if (f > 0 && f < .7 + .34 * d.v && Math.abs(l) < .46) { const k = 1 - f / (.7 + .34 * d.v), co = Math.cos(vuelta(o.a - d.a)), lado = co < -.3 ? 1 : Math.abs(l) > .10 ? -Math.sign(l) : 1; w += lado * k * 3.2 * (1 - Math.abs(l) / .6); const ov = o.v * co; if (f < 1.15 && co > -.3 && ov < va) va = Math.max(Math.min(va, 1.1), ov * .95); } });
    d.v += lim(va - d.v, -9 * dt, 5.5 * dt); d.w += (w - d.w) * (1 - Math.exp(-dt * 14)); d.a = vuelta(d.a + d.w * dt); let nx_ = d.x + Math.cos(d.a) * d.v * dt, ny_ = d.y + Math.sin(d.a) * d.v * dt;
    // ni encimados entre ellos ni sobre la persona, ni pegados a los muros
    const empuja = (o, m, f) => { const x = nx_ - o.x, y = ny_ - o.y, q = Math.hypot(x, y) || .01; if (q < m) { const k = (m - q) * Math.min(1, dt * f) / q; nx_ += x * k; ny_ += y * k; } }; perros.forEach(o => { if (o === d) return; let m = .34, bx = 0, by = 0; for (const a of [-.34, 0, .40]) for (const b of [-.34, 0, .40]) { const x = nx_ + Math.cos(d.a) * a - o.x - Math.cos(o.a) * b, y = ny_ + Math.sin(d.a) * a - o.y - Math.sin(o.a) * b, q = Math.hypot(x, y); if (q < m) { m = q; bx = x / (q || 1); by = y / (q || 1); } } if (m < .34) { const k = (.34 - m) * Math.min(1, dt * 11); nx_ += bx * k; ny_ += by * k; } }); if (J.P && J.P.piso) empuja(J.P, .56, 9);
    const ho = h(nx_, ny_); if (ho < .22) { const g = .06, gx = h(nx_ + g, ny_) - h(nx_ - g, ny_), gy = h(nx_, ny_ + g) - h(nx_, ny_ - g), n = Math.hypot(gx, gy) || 1, k = Math.min((.22 - ho), 1.6 * dt); nx_ += gx / n * k; ny_ += gy / n * k; } if (h(nx_, ny_) >= Math.min(.12, h(d.x, d.y))) { d.x = nx_; d.y = ny_; } else d.v *= .5;
    d.cansa = lim(d.cansa + (d.v > 3 ? dt * .14 : -dt * .06), 0, 1);
    let my = 0, mx = 0, la = 0; if (d.mira && !(d.v > 3)) { const o = d.mira, al = o === J.P ? 1.5 : .62, q = Math.max(.4, dist(d, o.x, o.y)); my = -lim(vuelta(Math.atan2(o.y - d.y, o.x - d.x) - d.a), -1.15, 1.15); mx = -lim(Math.atan2(al - .70, q), -.3, .72); if (o === J.P && d.sit) la = .16 * sm(.6, 1, Math.sin(d.E.t * .55 + d.i * 2)); }
    d.anima(dt, { v: d.v, giro: d.w, sit: d.sit && d.v < .25 && Math.abs(d.w) < .4 ? 1 : 0, juego: d.juego && d.v < .2 ? 1 : 0, baja: d.v < 1.6 ? d.baja : 0, miraY: my, miraX: mx, alegre: d.alegre, jadeo: Math.max(d.cansa, d.alegre > .9 ? .6 : 0), ladea: la, oreja: d.v > 3 ? 1 : 0 });
    d.raiz.position.set(d.x - CX, PISO, d.y - CZ); d.raiz.rotation.y = Math.PI / 2 - d.a;
  }
  /* persona: { x, y, cuerpo (hacia dónde mira, en plano), vel, nivel } o null. foco: 'larga', 'atras' o 'frente' */
  function cuadro(dt, persona, foco) {
    if (!D) return; if (foco !== J.foco) { J.foco = foco; if (!persona) lleva(); }
    J.P = persona && Object.assign(persona, { afuera: persona.nivel === 0 && (enPatio(persona.x, persona.y) || persona.y > 19.8 && persona.y < 21.2), abajo: persona.nivel === 0, piso: persona.nivel === 0, d: Math.min(...perros.map(p => dist(p, persona.x, persona.y))) });
    if (J.P && !J.P.afuera && J.P.abajo) { const k = cerca(J.P.x, J.P.y, .26), q = k >= 0 && centro(k); J.P.puerta = q && Math.hypot(q[0] - J.P.x, q[1] - J.P.y) < 7.5 ? q : null; }
    for (let q = Math.min(dt, .2); q > 1e-4;) { const s = Math.min(q, 1 / 45); piensa(s); perros.forEach(d => mueve(d, s)); q -= s; }
  }
  function lleva() { const V = VUELTAS[J.foco] || VUELTAS.larga; perros.forEach((p, i) => { const k = cerca(...V[(i * 2) % V.length], .28); [p.x, p.y] = centro(k); p.a = R() * 6.28; p.v = p.w = 0; para(p); }); ronda(Math.floor(R() * 3)); }
  const llama = () => { J.llamada = 25; J.salio = 0; if (J.P && !J.P.afuera && J.P.puerta) { J.modo = 'calma'; J.t = 0; J.dura = 25; perros.forEach(p => { p.que = 'puerta'; p.sit = p.baja = p.juego = 0; p.plan = 0; }); } };
  function toca(o, d) { let b = -1, m = 14; perros.forEach((p, i) => { const x = p.x - CX - o.x, y = PISO + .42 - o.y, z = p.y - CZ - o.z, t = x * d.x + y * d.y + z * d.z; if (t > 0 && t < m && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < .40) { m = t; b = i; } }); return b < 0 ? null : { i: b, t: m }; }   // el rayo del dedo pasa junto a un perro
  function prepara() { mapa(); const V = VUELTAS.larga; let l = 0; V.forEach((q, i) => { const r = ruta(...q, ...V[(i + 1) % V.length]); if (r) l += largoDe(r); }); AREA.vuelta = l; J.foco = 'larga'; lleva(); }
  return { raiz, perros, J, prepara, cuadro, llama, toca, ruta, h, AREA, lleva, get listo() { return !!D; } };
}
