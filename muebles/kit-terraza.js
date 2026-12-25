/* Casa Ensenada · piezas que solo usa la terraza, hechas con las primitivas de kit.js, y los dos pisos de exterior.
   materialesExterior(K) se llama antes de amueblar (lo hace pb.js): registra `losa` (piedra clara de patio, balcón y terraza) y `deckClaro`; index.html los pone
   en mat.paver y mat.deck. kitTerraza(K) devuelve las piezas; los marcos son los de K.en. */

export function materialesExterior(K) {
  const S = K.C.KSIMPLE;
  S.losa = () => K.tono('travP', [1.62, 1.86, 2.4], .62, [.59, .515, .415], .5);         // la misma loseta de antes, con la veta apenas insinuada
  S.deckClaro = () => K.tono('oak', [1.85, 1.95, 2.0], .9, [.56, .425, .285], .72);     // duela ancha de encino asoleado, sin rojos
  S.maderaExt = () => K.tono('cabinet', [1.5, 1.8, 2.1], .74, [.43, .35, .265], .55);    // pérgola y celosía: veta calmada, así los listones no centellean de lejos
}

export function kitTerraza(K) {
  const { C, PI, caja, plana, bloque, tira, barra, cojin, respaldo, disco } = K, { mat } = C, T = {};

  // sofá de exterior en L: tarima corrida de madera clara que flota sobre un zoclo hundido, respaldo bajo de tabla y colchones sueltos.
  // Origen: esquina exterior de los dos respaldos, como K.sofaL. El tramo A (largo a) sale hacia +x ('izq') o -x ('der') y remata en una repisa de madera; el B (largo b) corre en +y.
  T.sofaTarima = (x, y, giro, { a = 3.15, b = 2.5, f = .92, esq = 'der', tela = 'lino', madera = 'maderaExt', repisa = .5, nA = 2, nB = 2, sueltos = [] } = {}) => K.en(x, y, giro, () => {
    const s = esq === 'izq' ? 1 : -1, X = (p, q) => [Math.min(s * p, s * q), Math.max(s * p, s * q)], cj = (m, x0, y0, x1, y1, z0, z1, r) => { const [p, q] = X(x0, x1); caja(m, p, y0, q, y1, z0, z1, r); }, g = .05, zT = .2, zA = .405, zR = .6, j = .012;
    { const [p, q] = X(.14, a - .14); plana('sombra', p, .14, q, f - .16, 0, .13); const [u, v] = X(.14, f - .16); plana('sombra', u, f - .159, v, b - .14, 0, .13); }
    cj(madera, 0, 0, a, f, .13, zT, .008); cj(madera, 0, f + .003, f, b, .13, zT, .008);
    cj(madera, 0, 0, a - repisa, g, zT + .001, zR, .006); cj(madera, 0, g + .001, g, b, zT + .001, zR, .006);
    { const [p, q] = X(.2, a - .2); tira(p, f - .15, q, f - .14, .121, .129); const [u, v] = X(f - .15, f - .14); tira(u, f + .1, v, b - .2, .121, .129); }
    const mx = (p, q) => s * (p + q) / 2, wa = (a - repisa - f) / nA, wb = (b - f) / nB, C0 = { r: .06, re: .045, copa: .012, panza: .006 }, h = zA - zT + .012;
    cojin(tela, mx(g, f), (g + f) / 2, zT, f - g - j, f - g - j, h, { ...C0, sem: 2 });
    for (let i = 0; i < nA; i++) cojin(tela, mx(f + i * wa, f + (i + 1) * wa), (g + f) / 2, zT, wa - j, f - g - j, h, { ...C0, sem: 4 + i });
    for (let i = 0; i < nB; i++) cojin(tela, mx(g, f), f + (i + .5) * wb, zT, f - g - j, wb - j, h, { ...C0, sem: 8 + i });
    const zC = zA + .01, R = (px, py, w, gi, k) => K.sub(px, py, gi, () => respaldo(tela, 0, 0, zC, w, .42, .17, .17, { sem: k, cae: .014 }));
    R(mx(g + .17, f), g, f - g - .19, 0, 3); for (let i = 0; i < nA; i++) R(mx(f + i * wa, f + (i + 1) * wa), g, wa - .03, 0, 5 + i);
    R(s * g, (g + .02 + f) / 2, f - g - .04, s * PI / 2, 9); for (let i = 0; i < nB; i++) R(s * g, f + (i + .5) * wb, wb - .03, s * PI / 2, 11 + i);
    sueltos.forEach(([m, t, d, w = .5], i) => K.decor(() => t === 'A' ? K.pluma(m, s * d, g + .29, zC, w, w * .9, .16, .3, .1 * (i % 2 ? 1 : -1), i + 1) : K.sub(s * (g + .29), d, s * PI / 2, () => K.pluma(m, 0, 0, zC, w, w * .9, .16, .3, .1, i + 2))));
  });

  // barra de piedra con costados en cascada, frentes de la misma piedra, tarja, parrilla y plancha al ras de la cubierta. Origen: centro del paño; tarja / parrilla / frio: x en el marco
  T.barraAsador = (x, y, giro, { w = 3.64, d = .62, alto = .9, piedra = 'travertino', tarja = .95, parrilla = -.98, frio = .12 } = {}) => K.en(x, y, giro, () => {
    const e = .045, zt = alto - e, c = .05, W = w / 2, gw = .92, gd = .44, gy = d * .53, H = [{ x: tarja, y: d * .52, w: .52, d: .36, r: .02 }, { x: parrilla, y: gy, w: gw, d: gd, r: .012 }];
    K.losaHuecos(piedra, -W, .002, W, d, zt, alto, H, .003); [-1, 1].forEach(s => caja(piedra, s > 0 ? W - c : -W, .002, s > 0 ? W : -W + c, d, 0, zt - .001, .003));
    plana('sombra', -W + c + .001, .02, W - c - .001, d - .1, 0, .09); caja('sombra', -W + c + .001, .004, W - c - .001, d - .05, .09, .6, .001);
    const F = (a, b, n, m = piedra) => K.frentes(a, b, d - .022, .09, zt - .026, n, m), f0 = frio - .3, f1 = frio + .3; F(-W + c + .002, f0, 2); F(f1, W - c - .002, 2);
    caja('pantalla', f0 + .002, d - .041, f1 - .002, d - .022, .09, zt - .026, .002); caja('negro', f0 + .06, d - .021, f1 - .06, d - .006, zt - .1, zt - .088, .003); plana('sombra', -W + c + .001, d - .05, W - c - .001, d - .044, .09, zt - .002);
    tira(-W + c + .04, d - .034, W - c - .04, d - .026, zt - .006, zt - .001);
    K.vaso('negro', H[0].x, H[0].y, H[0].w, H[0].d, alto - .008, .2, .02); K.grifo(H[0].x, .075, alto, .32, .19, 'negro');
    // cuba negra; a la izquierda la parrilla de barra ancha, a la derecha la plancha lisa
    const x0 = parrilla - gw / 2, x1 = parrilla + gw / 2, y0 = gy - gd / 2, y1 = gy + gd / 2, m = x0 + gw * .56; plana('sombra', x0 + .002, y0 + .002, x1 - .002, y1 - .002, zt - .06, zt - .05);
    [[x0 + .001, y0 + .001, x1 - .001, y0 + .014], [x0 + .001, y1 - .014, x1 - .001, y1 - .001], [x0 + .001, y0 + .0145, x0 + .014, y1 - .0145], [x1 - .014, y0 + .0145, x1 - .001, y1 - .0145], [m - .006, y0 + .0145, m + .006, y1 - .0145]].forEach(q => plana('negro', ...q, zt - .05, alto + .002));
    const n = 13, p = (m - .012 - x0 - .02) / n; for (let i = 0; i < n; i++) caja('negro', x0 + .02 + (i + .16) * p, y0 + .015, x0 + .02 + (i + .84) * p, y1 - .015, alto - .02, alto - .002, .002);
    caja('bronce', m + .007, y0 + .015, x1 - .015, y1 - .015, alto - .012, alto - .001, .002);
  });

  // barra alta de piedra para bancos: cubierta y costados en cascada, vuelo hacia el frente (+y) y gabinete de madera por detrás. Origen: centro del canto de atrás
  T.barraBar = (x, y, giro, { w = 1.94, d = .58, alto = 1.05, piedra = 'travertino', madera = 'robleV', nucleo = .3 } = {}) => K.en(x, y, giro, () => {
    const W = w / 2, e = .05, zt = alto - e; caja(piedra, -W, 0, W, d, zt, alto, .004); [-1, 1].forEach(s => caja(piedra, s > 0 ? W - e : -W, 0, s > 0 ? W : -W + e, d, 0, zt - .0015, .004));
    caja(madera, -W + e + .001, .022, W - e - .001, nucleo, .08, zt - .002, .001); plana('sombra', -W + e + .001, .06, W - e - .001, nucleo - .04, 0, .08);
    K.sub(0, .003, PI, () => { plana('sombra', -W + e + .002, -.0205, W - e - .002, -.0185, .084, zt - .004); K.frentes(-W + e + .002, W - e - .002, 0, .08, zt - .024, 3, madera); });
    tira(-W + e + .04, nucleo + .02, W - e - .04, nucleo + .03, zt - .006, zt - .001); });

  // Jacuzzi en un monolito de piedra a 45 cm del deck. i: espejo de agua [x0, y0, x1, y1]; o: contorno; k: [x, y] del recorte de la esquina suroeste, donde entra la jardinera. En coordenadas del plano
  T.jacuzzi = ({ i, o, k, z = .45, agua = .36, piedra = 'travertino' }) => { const cx = (i[0] + i[2]) / 2, cy = (i[1] + i[3]) / 2; K.en(cx, cy, 0, () => {
    const [ix0, iy0, ix1, iy1] = [i[0] - cx, i[1] - cy, i[2] - cx, i[3] - cy], [ox0, oy0, ox1, oy1] = [o[0] - cx, o[1] - cy, o[2] - cx, o[3] - cy], kx = k[0] - cx, ky = k[1] - cy, zt = z - .05, r = .014, u = .018, j = .0015;
    // cuerpo, retranqueado bajo la cubierta; zoclo hundido
    const cu = (a, b, c, d) => caja(piedra, a, b, c, d, .045, zt - .0015, .003), so = (a, b, c, d) => plana('sombra', a, b, c, d, 0, .045);
    cu(ox0 + r, oy0, ox1 - r, iy0 - u); cu(kx + r, iy1 + u, ox1 - r, oy1 - r); cu(ix1 + u, iy0 - u + .002, ox1 - r, iy1 + u - .002); cu(ox0 + r, iy0 - u + .002, ix0 - u, ky); cu(kx + r, ky + .002, ix0 - u, iy1 + u - .002);
    so(ox0 + .06, oy0, ox1 - .06, iy0 - u); so(kx + .06, iy1 + u, ox1 - .06, oy1 - .06); so(ix1 + u, iy0 - u + .001, ox1 - .06, iy1 + u - .001); so(ox0 + .06, iy0 - u + .001, ix0 - u, iy1 + u - .001);
    // cubierta de losas grandes a junta mínima
    const lo = (a, b, c, d) => caja(piedra, a + j, b + j, c - j, d - j, zt, z, .006); lo(ox0, oy0, ox1, iy0); lo(kx, iy1, ox1, oy1); lo(ix1, iy0, ox1, iy1); lo(ox0, iy0, ix0, ky); lo(kx, ky, ix0, iy1);
    // vaso: lo que asoma sobre el agua, con luz escondida bajo el labio, y el espejo de agua
    [[ix0 - u, iy0 - u + .001, ix1 + u, iy0 - .006], [ix0 - u, iy1 + .006, ix1 + u, iy1 + u - .001], [ix0 - u + .001, iy0 - .005, ix0 - .006, iy1 + .005], [ix1 + .006, iy0 - .005, ix1 + u - .001, iy1 + .005]].forEach(q => plana('caliza', ...q, -.19, zt - .002));
    plana('sombra', ix0 - .005, iy0 - .005, ix1 + .005, iy1 + .005, -.2, -.19); plana(mat.water, ix0 - .005, iy0 - .005, ix1 + .005, iy1 + .005, agua - .01, agua);
    tira(ix0 + .05, iy0 - .0055, ix1 - .05, iy0 - .001, zt - .01, zt - .003); tira(ix0 + .05, iy1 + .001, ix1 - .05, iy1 + .0055, zt - .01, zt - .003); tira(ox1 - .075, iy0 - .4, ox1 - .061, oy1 - .1, .036, .044);
  }); };
  // escalón de piedra que flota, con luz debajo. Origen: centro
  T.escalon = (x, y, w, d, h = .22, piedra = 'travertino') => K.en(x, y, 0, () => { plana('sombra', -w / 2 + .05, -d / 2, w / 2 - .05, d / 2 - .06, 0, .06); caja(piedra, -w / 2, -d / 2, w / 2, d / 2, .06, h, .006); tira(-w / 2 + .1, d / 2 - .07, w / 2 - .1, d / 2 - .061, .05, .059); });

  // luminaria lineal de sobreponer bajo una viga: perfil negro y difusor angosto. z = cara de abajo de la viga
  T.lineaViga = (x, y, giro, L, z) => K.en(x, y, giro, () => { plana('negro', -L / 2, -.016, L / 2, .016, z - .022, z - .001); K.decor(() => plana('globeGlow', -L / 2 + .01, -.0075, L / 2 - .01, .0075, z - .0245, z - .0221)); });
  return T;
}
