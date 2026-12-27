/* Piezas de recámara y baño que faltaban en el juego (kit.js). `ampliarPA(K)` las agrega a K; mismas reglas y mismo marco K.en.
   K.camaLino    cama con plataforma flotante, sábana, edredón y embozo de lino que caen con peso, almohadas y un cojín
   K.cabecera    cabecera corrida de muro: paneles tapizados o de roble y canto hueco con luz que baña el muro
   K.colgante    globo opalino chico colgado de un cable, para el buró
   K.mesaRedonda mesa baja de piedra, de una pieza
   K.forro       placas de piedra con junta fina alrededor de un vano
   K.lluvia      regadera abierta: lluvia, monomando y dren, sin cancel
   K.nicho       nicho de toallas con gabinete liso abajo y entrepaños con luz */

export function ampliarPA(K) {
  const { C, PI, en, sub, decor, caja, plana, bloque, tira, disco, barra, pon } = K, { THREE } = C;
  const suave = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* ---------- ropa de cama ----------
     Una tela tendida sobre un bloque de w × l: arriba queda esponjada y con arrugas finas de lino, dobla en el canto con radio r, cae hx a los
     lados, hs a los pies y hn a la cabeza en pliegues anchos que se ahondan, y remata en un canto grueso vuelto hacia adentro. */
  const azar = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const ruido = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), m = (p, q, t) => p + (q - p) * t; return m(m(azar(i, j, s), azar(i + 1, j, s), u), m(azar(i, j + 1, s), azar(i + 1, j + 1, s), u), v); };
  const cresta = (x, y, s) => { const n = 1 - Math.abs(2 * ruido(x, y, s) - 1); return n * n; };
  // superficie de la tela: (u, v) en metros de paño desde el centro → [x, z, y]
  const lienzo = (w, l, { hx = .36, hs = .36, hn = .02, r = .055, sem = 1, amp = .021, loft = .03, arruga = .008, grueso = .03 } = {}) => { const q = .045, F = (u, v) => {
    const dx = Math.max(0, Math.abs(u) - w / 2), dy = Math.max(0, Math.abs(v) - l / 2), e0 = Math.hypot(dx, dy), hy = v < 0 ? hn : hs, nx = e0 ? dx / e0 * Math.sign(u) : 0, ny = e0 ? dy / e0 * Math.sign(v) : 0;
    const L0 = e0 ? 1 / Math.hypot(nx / hx, ny / hy) : 1, L1 = e0 ? 1 / Math.hypot(nx / (hx + q), ny / (hy + q)) : 1, e = Math.min(e0, L1), c = Math.min(e, L0), t = Math.min(1, Math.max(0, (e - L0) / q)), a = Math.min(c / r, PI / 2), cae = r * (1 - Math.cos(a)) + Math.max(0, c - r * PI / 2);
    const s = u * Math.abs(ny) + v * Math.abs(nx) + .5 * Math.atan2(Math.abs(ny), Math.abs(nx) + 1e-6), k = suave(c, r * .5, r + .16) * (.45 + .75 * c / Math.max(hx, .1));
    let out = r * Math.sin(a) + suave(c, r * .4, r + .12) * .034, z = -cae + .012 * Math.sin(PI * t) + .005 * Math.sin(s * 3.1 + sem) * suave(c, r, r + .2);
    out += amp * k * (.5 * Math.sin(s * 5.3 + sem * 1.3) + .32 * Math.sin(s * 12.4 + sem * 2.7 + .8 * Math.sin(s * 3)) + .5 * (cresta(s * 4.6, c * 1.6, sem) - .4)) - grueso * suave(t, 0, 1) * (hy > .1 || dx ? 1 : .5);
    const cx = Math.max(-w / 2, Math.min(w / 2, u)), cy = Math.max(-l / 2, Math.min(l / 2, v)), arriba = 1 - suave(e0, 0, r * 1.3), orilla = suave(Math.min(w / 2 - Math.abs(cx), l / 2 - Math.abs(cy)), -.01, .16);
    z += arriba * (loft * (.35 + .65 * orilla) * (.8 + .5 * ruido(u * 2.1 + 9, v * 2.1, sem)) + arruga * (cresta(u * 3.4 + v * 1.7, v * 2.2 - u * 1.1, sem + 3) - .3) + arruga * .45 * (cresta(u * 9 - v * 4, v * 7 + u * 3, sem + 7) - .3));
    return [cx + nx * out, z, cy + ny * out]; }; F.lim = [w / 2 + hx + q, -l / 2 - hn - q, l / 2 + hs + q]; return F; };
  // malla de un lienzo entre |u| ≤ U y v0..v1. alto > 0: otra tela encima, que sigue a la de abajo a esa distancia y baja a tocarla en las orillas
  const gTela = (F, { U = F.lim[0], v0 = F.lim[1], v1 = F.lim[2], alto = 0, sem = 1, paso = .027 } = {}) => { const nu = Math.ceil(2 * U / paso), nv = Math.max(4, Math.ceil((v1 - v0) / paso)), g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv, h = .012;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i; let u = -U + i / nu * 2 * U, v = v0 + j / nv * (v1 - v0);
      if (alto) v += .006 * Math.sin(u * 4 + sem) * (1 - 2 * j / nv); const P = F(u, v);
      if (alto) { const A = F(u + h, v), B = F(u, v + h), a = [A[0] - P[0], A[1] - P[1], A[2] - P[2]], b = [B[0] - P[0], B[1] - P[1], B[2] - P[2]], n = [b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]], m = Math.hypot(...n) || 1, o = suave(Math.min(U - Math.abs(u), v - v0, v1 - v), -.006, .03), d = .004 + alto * o * (.8 + .4 * ruido(u * 5, v * 5, sem)); for (let q = 0; q < 3; q++) P[q] += n[q] / m * d; }
      p.setXYZ(k, ...P); uv.setXY(k, u, v); }
    g.computeVertexNormals(); return g; };
  K.lienzo = lienzo; K.gTela = gTela;

  // cama sobre plataforma flotante. Origen: centro de la cabecera en el paño del muro; y hacia los pies. y0: dónde empieza el colchón (deja lugar a K.cabecera).
  // edredon, embozo, manta: materiales; cojin: el acento (una sola pieza). Ocupa w + .12 por y0 + l + .06
  K.camaLino = (x, y, giro, { w = 1.6, l = 2.0, y0 = .12, base = 'roble', edredon = 'lino', embozo = 'lino', funda = 'lino', manta = null, cojin = null, sem = 1 } = {}) => en(x, y, giro, () => {
    const zP = .25, zC = .5, X = w / 2, Y = y0 + l;
    plana('sombra', -X + .2, y0 + .1, X - .2, Y - .22, 0, .13); caja(base, -X - .055, y0 - .015, X + .055, Y + .055, .13, zP, .012); tira(-X + .16, Y - .122, X - .16, Y - .119, .125, .1285); [-1, 1].forEach(s => tira(s * (X - .12) - .0015, y0 + .5, s * (X - .12) + .0015, Y - .13, .125, .1285));
    K.cojin('lino', 0, y0 + l / 2, zP - .006, w, l, zC - zP, { r: .08, re: .055, copa: .006, hunde: 0, ns: 6, costura: .002 });
    const a = y0 + .74, L = Y - a, F = lienzo(w + .02, L, { sem }), pone = (m, o) => pon(C.kMatTwo(m), gTela(F, o), 0, a + L / 2, zC + .02); pone(edredon, {});
    pone(embozo, { U: w / 2 + .31, v0: -L / 2 - .03, v1: -L / 2 + .33, alto: .015, sem: sem + 4 }); if (manta) pone(manta, { U: w / 2 + .345, v0: L / 2 - .78, v1: L / 2 - .24, alto: .009, sem: sem + 9 });
    const b = Math.min(.8, X - .03); [-1, 1].forEach(s => { K.pluma(funda, s * (X / 2 + .003), y0 + .13, zC - .012, b, .5, .2, .24, 0, sem + s + 3); K.pluma(edredon === funda ? 'arena' : edredon, s * (X / 2 + .006), y0 + .32, zC - .008, b - .06, .44, .18, .44, s * .03, sem + s + 6); });
    if (cojin) decor(() => K.pluma(cojin, .03, y0 + .5, zC + .004, Math.min(.72, w * .46), .3, .14, .6, .03, sem + 2)); });

  // cabecera corrida. Origen: eje de la cama en el paño del muro; va de x0 a x1. n paneles; m material; tapizada o lisa. Fondo .10
  K.cabecera = (x, y, giro, { x0 = -1.4, x1 = 1.4, h = 1.02, n = 4, m = 'arena', marco = 'roble', tapizada = true } = {}) => en(x, y, giro, () => { const u = (x1 - x0) / n;
    caja(marco, x0, .003, x1, .048, .1, h - .055, .001); caja(marco, x0, .052, x1, .066, .1, h, .002); [x0, x1 - .018].forEach(a => caja(marco, a, .003, a + .018, .0665, .1, h + .0005, .001)); tira(x0 + .05, .02, x1 - .05, .0255, h - .054, h - .051);
    for (let i = 0; i < n; i++) { const a = x0 + i * u, w = u - .005; if (tapizada) pon(m, K.gCojin(w, h - .125, .055, { r: .025, re: .025, copa: .006, hunde: 0, arruga: .0008, costura: 0, panza: .001, ns: 5, sem: i + 1, recta: true }), a + u / 2, .062, .115 + (h - .125) / 2, PI / 2, 0, 0, new THREE.BoxGeometry(w, .055, h - .125).translate(0, .0275, 0)); else caja(m, a + .0015, .0665, a + u - .0015, .085, .1, h, .0015); } });

  // globo colgado. z: centro del globo; techo: de dónde cuelga
  K.colgante = (x, y, { z = 1.12, techo = C.H1, r = .07 } = {}) => en(x, y, 0, () => { disco('negro', 0, 0, techo - .012, techo - .001, .035, .035, 28); barra('negro', [0, 0, z + r + .05], [0, 0, techo - .012], .0016, 6); disco('bronce', 0, 0, z + r * .8, z + r + .055, .021, .013, 24); decor(() => pon('globeGlow', new THREE.SphereGeometry(r, 30, 20), 0, 0, z)); });

  K.mesaRedonda = (x, y, { r = .42, alto = .32, piedra = 'travertino' } = {}) => en(x, y, 0, () => { bloque('sombra', 0, 0, 2 * r - .1, 2 * r - .1, 0, .03, r - .05, .001, { nc: 12 }); bloque(piedra, 0, 0, 2 * r, 2 * r, .025, alto, r, .014, { nc: 14 }); });

  // muro forrado de x0 a x1 y de z0 a z1 dejando libre un vano [a, b, za, zb]; g grueso
  K.forro = (x, y, giro, x0, x1, z0, z1, [a, b, za, zb], { m = 'travertino', g = .014 } = {}) => en(x, y, giro, () => { const j = .0015; [[x0, a - j, z0, z1], [b + j, x1, z0, z1], [a + j, b - j, z0, za], [a + j, b - j, zb, z1]].forEach(([p, q, r, s]) => { if (q - p > .02 && s - r > .02) caja(m, p, .001, q, g, r, s, .0005); }); });

  // nicho de w × d: gabinete liso hasta zg, entrepaños de roble con luz. Origen: centro del fondo; frente a +y
  K.nicho = (x, y, giro, { w = .9, d = .42, zg = .86, h = 2.2, repisas = [1.28, 1.7] } = {}) => { K.volado(x, y, giro, { w, d, z0: .08, z1: zg, n: 2, luz: false, cubierta: 'travertino' }); en(x, y, giro, () => { caja('roble', -w / 2, .002, w / 2, .016, zg + .002, h, .001); repisas.forEach(z => caja('roble', -w / 2 + .001, .017, w / 2 - .001, d - .05, z, z + .026, .002)); [...repisas, h].forEach(z => tira(-w / 2 + .03, .022, w / 2 - .03, .032, z - .007, z - .001)); }); };
  // regadera abierta (sin cancel ni charola): lluvia, monomando y dren lineal de largo L. Origen: eje de la regadera en el paño del muro, z sobre el piso terminado
  K.lluvia = (x, y, giro, { vuelo = .46, L = 1.2, alto = 2.12 } = {}) => en(x, y, giro, () => { K.tubo('bronce', [[0, 0, alto], [0, vuelo, alto]], .011, 2, 12); disco('bronce', 0, vuelo, alto - .025, alto - .013, .145, .145, 48); barra('bronce', [0, vuelo, alto - .014], [0, vuelo, alto + .005], .013, 14); caja('bronce', -.05, .0005, .05, .008, .98, 1.16, .003); barra('bronce', [0, .008, 1.1], [0, .05, 1.1], .02, 24); barra('bronce', [0, .042, 1.1], [.06, .046, 1.1], .005, 8); plana('sombra', -L / 2, .08, L / 2, .13, .0005, .0018); });
  // pila de toallas dobladas; dentro de un K.en
  K.toallas = (x, y, z, n = 3, m = 'lino', w = .34, d = .26) => decor(() => { for (let i = 0; i < n; i++) K.cojin(m, x + .004 * (i % 2), y, z + i * .058, w - .006 * i, d, .06, { r: .03, re: .028, copa: .002, hunde: 0, arruga: .001, costura: 0, panza: .002, ns: 3, sem: i + 1 }); });
  return K;
}
