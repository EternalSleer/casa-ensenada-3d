/* Planta baja y exterior a nivel de calle. Medidas en metros de plano (ARQ-01). Ver la cabecera de kit.js */
import { materialesExterior } from './kit-terraza.js';

export function amueblarPB(K) {
  materialesExterior(K);
  const { C, PI, en, decor, caja, plana, bloque, tira, disco, barra } = K, { mat, floor, rect, H1, F1 } = C, O = PI / 2, P = -PI / 2;   // O: mira al oriente · P: mira al poniente
  const spots = L => L.forEach(([x, y, h]) => K.spot(x, y, h || H1));

  /* ---------- sala, doble altura ---------- */
  // monolito de travertino con chimenea lineal y pantalla al ras; banca de hogar corrida por delante
  en(1.53, 5.95, O, () => { const W = 1.3, D = .3, H = 5.344, F = .82, a = .5, b = .86, j = .0015;
    caja('travertino', -W, .002, W, D, .3, a, .002); [[-W, -F], [F, W]].forEach(([p, q]) => caja('travertino', p, .002, q, D, a + j, b - j, .002)); caja('travertino', -W, .002, W, D, b, 2.36, .002); caja('travertino', -W, .002, W, D, 2.363, 3.86, .002); caja('travertino', -W, .002, W, D, 3.863, H, .002);
    C.kChimenea(-F, F, .03, D, a, b); K.pantalla(0, D - .014, 1.13, 2.1, 1.72); });
  K.banca(1.53, 6.0, O, { w: 4.2, d: .46, alto: .32, e: .1, m: 'caliza', pie: false });
  K.sofaL(6.2, 4.7, 0, { a: 2.7, b: 2.42, esq: 'der', tela: 'crudo', sueltos: [['olivo', 'A', 1.95, .5], ['lino', 'B', 1.98, .5]] });
  K.tapete(4.62, 6.25, 3.5, 2.75); K.mesaBaja(4.2, 6.52, { w: 1.0, d: .95, alto: .29 });
  en(4.2, 6.52, 0, () => { K.vasija(.18, -.14, .2905, .8, 'negro', 2); });
  K.planta(2.02, 4.34, 1.12, { r: .2, h: .4, sem: 3 });
  K.anillo(4.55, 6.05, { R: .78, z: 3.25 });
  K.cortinas(4.43, 3.75, 0, 5.5, H1 - .005, .52); K.cajillo(1.53, 3.75, 7.485, 8.2, 5.35, 'NE', .36); K.rejilla(4.5, 4.35, 2.4, 0, 5.35);
  spots([[2.45, 5.1, 5.35], [2.45, 6.8, 5.35], [6.3, 7.3, 5.35], [3.1, 7.5, 5.35]]);

  /* ---------- comedor ---------- */
  K.mesa(3.83, 9.95, 0, { w: 2.25, d: 1.12 }); [-.72, 0, .72].forEach(d => { K.silla(3.83 + d, 9.27, 0); K.silla(3.83 + d, 10.63, PI); }); K.silla(2.62, 9.95, O); K.silla(5.04, 9.95, P);
  K.lineal(3.83, 9.95, 0, { L: 1.75, z: 1.6 }); en(3.83, 9.95, 0, () => K.vasija(.25, 0, .7455, 1.05, 'caliza', 2));
  K.volado(1.53, 9.85, O, { w: 2.2, d: .38, z0: .3, z1: .7, n: 4 });
  K.cuadro(3.66, 11.745, PI, 1.7, 1.35, 1.42, arte(C, 1));
  K.rejilla(3.6, 8.7, 1.6); spots([[2.4, 11.2], [4.9, 11.2], [2.1, 8.7], [5.3, 8.7]]);

  /* ---------- cocina ---------- */
  // isla monolítica de caliza: costados en cascada, vuelo al poniente para los bancos, frentes de roble y horno al oriente
  en(9.85, 5.275, 0, () => { const w = .65, l = .7, t = .06, z = .91; caja('caliza', -w, -l, w, l, z - t, z, .004); [-1, 1].forEach(s => caja('caliza', -w, s > 0 ? l - t : -l, w, s > 0 ? l : -l + t, 0, z - t - .0015, .004));
    caja('roble', -w + .34, -l + t + .001, w - .045, l - t - .001, .09, z - t - .002, .001); plana('sombra', -w + .38, -l + t, w - .1, l - t, 0, .09);
    K.sub(w - .02, 0, O, () => { const L = l - t - .003; plana('sombra', -L, -.0255, L, -.0225, .094, z - t - .004); K.frentes(-L, -.3, -.002, .09, z - t - .022, 1); K.frentes(.3, L, -.002, .09, z - t - .022, 1); K.frentes(-.297, .297, -.002, .09, .24, 1); caja('pantalla', -.297, -.022, .297, -.002, .244, z - t - .022, .002); caja('negro', -.24, -.001, .24, .018, z - t - .085, z - t - .073, .003); });
    K.placa(w - .36, 0, .5, .78, z); decor(() => K.vasija(-.4, -.5, z + .0005, .9, 'crudoCeramica', 2)); decor(() => frutas(K, -.4, -.5, z + .032)); });
  [4.85, 5.275, 5.7].forEach(y => K.banco(9.27, y, O, { alto: .65, w: .38, d: .34 }));
  en(9.95, 5.275, 0, () => { caja('sombra', -.27, -.62, .27, .62, H1 - .012, H1 - .001, .001); [[-.29, -.27], [.27, .29]].forEach(([a, b]) => caja('laca', a, -.64, b, .64, H1 - .014, H1 - .0005, .001)); [[-.64, -.62], [.62, .64]].forEach(([a, b]) => caja('laca', -.27, a, .27, b, H1 - .014, H1 - .0005, .001)); tira(-.004, -.55, .004, .55, H1 - .0145, H1 - .0122); });
  // muro oriente: torre de refrigerador panelada, barra con tarja y gabinete alto liso
  en(12.39, 3.17, P, () => { const w = .475, d = .66; plana('sombra', -w + .01, .02, w - .01, d - .08, 0, .1); caja('robleV', -w, .003, w, d - .021, .098, H1 - .004, .001); K.macizo(-w + .04, .04, w - .04, d - .06); plana('sombra', -w + .003, d - .0212, w - .003, d - .0192, .102, H1 - .008); K.frentes(-w, w, d, .1, .86, 1); K.frentes(-w, w, d, .863, H1 - .004, 2); plana('sombra', -.011, d - .0004, .011, d + .0006, 1.0, 1.7); });
  K.barraMuro(12.39, 5.325, P, { w: 3.345, d: .64, n: 5, tarja: .08, tw: .72, salpica: 1.488 }); K.altos(12.39, 5.325, P, { w: 3.345, d: .34, n: 5 });
  K.rejilla(8.35, 5.5, 1.6, O); spots([[11.15, 3.6], [11.15, 5.35], [11.15, 6.7], [8.5, 3.95], [9.55, 3.2]]);

  /* ---------- alacena ---------- */
  [[9.105, 1.0, O, .5], [12.39, 1.0, P, .42]].forEach(([x, w, g, d]) => { K.volado(x, 7.67, g, { w, d, z0: .08, z1: .88, n: 2, cubierta: 'caliza', luz: false, ranura: true }); en(x, 7.67, g, () => { [1.28, 1.68, 2.08].forEach(z => { caja('roble', -w / 2, .002, w / 2, d - .14, z, z + .028, .002); tira(-w / 2 + .03, .012, w / 2 - .03, .02, z - .006, z - .001); }); }); });
  en(12.39, 7.67, P, () => decor(() => [-.3, 0, .3].forEach((x, i) => K.vasija(x, .14, 1.3085, .52, 'crudoCeramica', 0)))); spots([[10.9, 7.67]]);

  /* ---------- cuarto de lavado ---------- */
  K.barraMuro(11.24, .1, 0, { w: 2.28, d: .64, alto: .92, n: 4, tarja: -.76, tw: .5, salpica: 1.488, huecos: [{ x: .125, w: .62 }, { x: .765, w: .62 }] }); en(11.24, .1, 0, () => { K.lavadora(.125, .625); K.lavadora(.765, .625); });
  K.altos(11.24, .1, 0, { w: 2.28, d: .34, n: 4 }); spots([[10.4, 1.5], [11.6, 1.5]]);

  /* ---------- escalera y vestíbulo ---------- */
  C.kBarandal(F1); for (let j = 0; j < 8; j++) C.bx(C.G(11.09 - .28 * j, 8.34), .12, .02, .01, 0, (9 + j) * F1 / 17 + .25, 0, mat.led);
  K.banca(10.15, 8.335, 0, { w: 1.9, d: .46, alto: .42, m: 'caliza' });
  en(11.83, 10.03, 0, () => { decor(() => plana('gravel', -.54, -1.69, .55, 1.7, .006, .035)); caja('negro', -.552, -1.69, -.542, 1.7, .004, .05, .001); }); K.agave(11.85, 9.25, 1.05, .03); K.agave(11.7, 10.75, .8, .03);
  K.closet(8.955, 13.24, P, { w: 1.0, d: .46, n: 2, m: 'robleV' });
  spots([[7.4, 8.9], [7.4, 10.6], [6.5, 12.5], [7.7, 12.5], [6.5, 13.4]]); K.rejilla(8.3, 9.4, 1.4, O);

  /* ---------- estudio ---------- */
  K.escritorioL(2.7, 13.26, 0, { l: 1.98, d: .78, wr: 1.15, dr: .7 }); en(2.12, 13.26, 0, () => K.monitor(.0, .2, .74, .86)); K.sillaTrabajo(2.24, 14.46, O, { tela: 'gris' });
  [13.62, 14.78].forEach(y => K.sillon(4.16, y, P, { w: .68, d: .66, tela: 'crudo' }));
  K.volado(2.94, 11.895, 0, { w: 2.8, d: .46, z0: .08, z1: .74, n: 6, luz: false }); K.repisa(2.94, 11.895, 0, { w: 2.8, d: .27, z: 1.46 }); en(2.94, 11.895, 0, () => { K.libros(-.82, .13, 1.4925, ['lino', 'gris', 'crudo'], .04); K.vasija(.92, .13, 1.4925, .8, 'negro', 1); });
  K.revestir(5.69, 14.74, P, -1.78, 1.79, 0, H1 - .002, { m: 'robleV', g: .024, nx: 3 }); K.tapete(3.72, 14.2, 2.7, 2.5, 'tapeteGris'); K.cuadro(3.55, 16.535, PI, 1.5, 1.1, 1.5, arte(C, 2));
  K.rejilla(3.7, 15.9, 1.4); spots([[2.3, 12.9], [4.1, 12.9], [2.3, 15.4], [4.7, 15.4], [4.7, 13.9]]);

  /* ---------- baños ---------- */
  floor(rect(3.185, 16.685, 5.69, 18.11), C.KM('caliza'), .0085); K.regadera({ x0: 3.185, y0: 16.685, x1: 4.12, y1: 18.11, muro: 'O', muros: 'NSO', vidrios: [[4.12, 17.58, 4.12, 18.098]] });
  K.revestir(5.69, 17.3975, P, -.7125, .7125, 0, H1 - .002, { nx: 1 }); K.wc(4.58, 18.11, PI); K.lavabo(5.29, 18.11, PI, { w: .74, d: .44 }); K.espejo(5.29, 18.11, PI, .66, 1.02, 1.98); spots([[4.75, 17.4], [3.65, 17.4]]);
  floor(rect(9.105, 11.895, 10.745, 13.76), C.KM('caliza'), .0085); K.revestir(10.745, 12.8275, P, -.93, .93, 0, H1 - .002, { nx: 2, nz: 1 });
  K.wc(9.95, 13.76, PI); K.lavabo(10.731, 12.5, P, { w: .9, d: .44 }); K.espejo(10.731, 12.5, P, .8, 1.02, 2.02); spots([[9.9, 12.5], [9.9, 13.35]]);

  /* ---------- servidores y herramientas ---------- */
  en(2.72, 18.11, PI, () => { caja('laca', -.3, .01, .3, .6, .02, 1.12, .006); plana('pantalla', -.27, .6002, .27, .606, .06, 1.08); [.3, .5, .7, .9].forEach(z => tira(-.22, .606, -.06, .6075, z, z + .006)); }); spots([[2.3, 17.4], [2.3, 17.0], [2.7, 17.4]]);
  en(2.3, 18.11, PI, () => { caja('roble', -.72, .002, .72, .26, 1.5, 1.53, .002); tira(-.7, .2, .7, .215, 1.492, 1.499); tira(-.7, .012, .7, .02, 2.4, 2.408); });   // repisa con luz: el cuarto no tiene ventana
  K.volado(10.895, 12.83, O, { w: 1.82, d: .4, z0: .08, z1: .9, n: 3, m: 'laca', cubierta: 'roble', luz: false }); en(10.895, 12.83, O, () => { caja('roble', -.91, .002, .91, .02, 1.12, 1.92, .002); tira(-.88, .024, .88, .032, 1.905, 1.913); }); spots([[11.7, 12.8]]);

  /* ---------- cochera ---------- */
  C.car(8.1, 17.6, C.autoA, 'sedan'); C.car(11.12, 17.36, C.autoB, 'pickup');
  en(9.6, 13.96, 0, () => { bloque('negro', 0, .055, .2, .1, 1.05, 1.38, .03, .01); K.tubo('negro', [[.06, .1, 1.1], [.1, .12, .8], [.02, .11, .62], [-.08, .1, .8], [-.05, .09, 1.05]], .009, 32, 8); tira(-.05, .1052, .05, .1066, 1.3, 1.306); });

  /* ---------- jardín ---------- */
  // plataforma de adoquín corrida frente al ventanal y bajo el techo; el resto es pasto con el olivo y cuatro agaves
  en(6.66, 1.29, 0, () => caja(mat.paver, -2.26, -1.21, 2.265, 1.21, -.02, .024, .003)); en(5.215, 3.02, 0, () => caja(mat.paver, -3.785, -.518, 3.71, .52, -.02, .024, .003));
  K.olivo(2.6, 1.42, .98); [[3.86, 1.98, 1.0], [3.5, .52, .85], [1.35, .48, .95], [4.02, 1.32, .7]].forEach(([x, y, s]) => K.agave(x, y, s));
  K.banca(5.95, .078, 0, { w: 2.8, d: .66, alto: .4, e: .4, m: 'concPot', pie: false, luz: false, cojin: 'gris' }); en(5.95, .078, 0, () => { decor(() => { K.pluma('terracota', -.95, .24, .486, .46, .44, .15, .32, .12, 2); K.pluma('lino', .98, .24, .486, .46, .44, .15, .32, -.1, 5); }); tira(-1.36, .662, 1.36, .666, .03, .04); });
  K.mesaBaja(5.75, 1.5, { w: .95, d: .6, alto: .3, piedra: 'travertino' }); spots([[8.25, .8], [8.25, 2.6]]);

  /* ---------- pasillo poniente ---------- */
  floor(rect(.075, 3.66, 1.33, 18.2), C.KM('gravel'), .006); for (let i = 0; i < 16; i++) en(.86, 4.1 + i * .9, 0, () => bloque('caliza', 0, 0, .66, .62, -.01, .028, .02, .004));
  [4.8, 8.2, 11.3, 15.6].forEach((y, i) => K.arbusto(.33, y, .8 + .05 * (i % 2)));
  K.aplique(1.33, 15.2, P, 1.75, .26); K.aplique(1.33, 7.4, P, 1.75, .26);

  /* ---------- frente ---------- */
  K.jardinera(3.07, 18.52, 3.3, .4, .47); [-1.2, -.42, .4, 1.18].forEach((d, i) => K.agave(3.07 + d, 18.52, .95 + .12 * (i % 2), .43));
  C.semilla(9101, () => { C.palm(.5, 19.5, 1.9); C.palm(15.0, 22.0, 1.12); });
  K.aplique(2.84, 18.35, 0, 1.75, .3); [1.2, 2.5, 3.8].forEach(x => K.aplique(x, 19.83, PI, .5, .3)); [15.2, 16.8, 18.4].forEach(y => K.aplique(6.895, y, P, .32, .2));
}

const frutas = (K, x, y, z) => [[0, 0, 0], [.072, .02, .4], [-.045, .06, 1], [.01, -.07, 2]].forEach(([a, b, g], i) => K.torno('fruta', x + a, y + b, z - .004, [[0, .004], [.02, 0], [.036, .02], [.037, .042], [.02, .064], [0, .06]], 20));

// lienzos abstractos: dos o tres masas quietas con textura de pigmento a la cal
export function arte(C, k) { const R = C.kRng(900 + k * 17); return C.ctex(768, 600, (g, w, h) => { const f = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? g.bezierCurveTo(...p.map((v, q) => v * (q % 2 ? h : w))) : g.lineTo(p[0] * w, p[1] * h)) : g.moveTo(p[0] * w, p[1] * h)); g.closePath(); g.fill(); };
  if (k === 1) { f('#ddd3c1', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#c3b39b', [[0, .3], [.2, .27, .4, .34, .56, .52], [.7, .68, .84, .72, 1, .69], [1, 1], [0, 1]]); f('#8d6a5a', [[.0, .74], [.2, .7, .34, .62, .5, .66], [.68, .71, .8, .86, 1, .84], [1, 1], [0, 1]]); f('#e8dfd0', [[.66, .16], [.66, .16, .9, .13, .9, .13], [.92, .3, .9, .42, .88, .5], [.8, .53, .72, .5, .67, .47], [.65, .36, .65, .26, .66, .16]]); }
  else if (k === 3) { f('#e2d9c9', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#cfc1aa', [[.0, .56], [.3, .5, .62, .6, 1, .5], [1, 1], [0, 1]]); f('#6f7257', [[.16, 1], [.17, .62, .3, .36, .5, .35], [.7, .36, .81, .62, .82, 1], [.6, 1, .36, 1, .16, 1]]); f('#a9a27f', [[.44, 1], [.45, .74, .58, .56, .72, .57], [.9, .6, .97, .8, .98, 1], [.8, 1, .6, 1, .44, 1]]); }
  else if (k === 4) { f('#dcd3c3', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#c9b99f', [[0, .62], [.34, .56, .66, .68, 1, .6], [1, 1], [0, 1]]); f('#a4674c', [[.2, .62], [.2, .3, .36, .16, .5, .16], [.64, .16, .8, .3, .8, .63], [.6, .67, .4, .59, .2, .62]]); }
  else { f('#ddd5c6', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#38424c', [[0, .72], [.25, .5, .4, .52, .58, .7], [.72, .82, .86, .78, 1, .7], [1, 1], [0, 1]]); f('#8f9495', [[.38, .62], [.55, .4, .75, .42, 1, .56], [1, .7], [.86, .78, .72, .82, .58, .7], [.5, .63, .45, .6, .38, .62]]); }
  for (let i = 0; i < 5200; i++) { const a = R() * w, b = R() * h, L = 14 + R() * 60; g.strokeStyle = R() < .5 ? `rgba(255,250,238,${.035 * R()})` : `rgba(60,44,30,${.04 * R()})`; g.lineWidth = 1 + R() * 5; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + L * .5, b + (R() - .5) * 8, a + L, b + (R() - .5) * 6); g.stroke(); } }); }
