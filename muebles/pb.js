/* Planta baja y exterior a nivel de calle. Medidas en metros de plano (ARQ-01). Ver la cabecera de kit.js */
import { materialesExterior } from './kit-terraza.js';
import { ampliarVida } from './kit-vida.js';

export function amueblarPB(K) {
  materialesExterior(K); ampliarVida(K);
  const { C, PI, en, decor, caja, plana, bloque, tira, disco, barra } = K, { mat, floor, rect, H1, F1 } = C, O = PI / 2, P = -PI / 2;   // O: mira al oriente · P: mira al poniente
  const spots = L => L.forEach(([x, y, h]) => K.spot(x, y, h || H1));

  /* ---------- sala, doble altura ---------- */
  // monolito de travertino con chimenea lineal y pantalla al ras; banca de hogar corrida por delante
  en(1.53, 5.95, O, () => { const W = 1.3, D = .3, H = 5.344, F = .82, a = .5, b = .86, j = .0015;
    caja('travertino', -W, .002, W, D, .3, a, .002); [[-W, -F], [F, W]].forEach(([p, q]) => caja('travertino', p, .002, q, D, a + j, b - j, .002)); caja('travertino', -W, .002, W, D, b, 2.36, .002); caja('travertino', -W, .002, W, D, 2.363, 3.86, .002); caja('travertino', -W, .002, W, D, 3.863, H, .002);
    C.kChimenea(-F, F, .03, D, a, b); K.pantalla(0, D - .014, 1.13, 2.1, 1.72); K.pon('scrCosta', new C.THREE.PlaneGeometry(1.7, .95), 0, D + .0094, 1.615); });
  K.banca(1.53, 6.0, O, { w: 4.2, d: .46, alto: .32, e: .1, m: 'caliza', pie: false });
  K.sofaL(6.2, 4.7, 0, { a: 2.7, b: 2.42, esq: 'der', tela: 'crudo', sueltos: [['tinta', 'A', 2.12, .5], ['terracota', 'A', 1.72, .44], ['mostaza', 'A', .62, .46], ['olivo', 'B', 1.98, .5], ['tinta', 'B', 1.5, .44]] });
  K.tapete(4.62, 6.25, 3.5, 2.75); K.mesaBaja(4.2, 6.52, { w: 1.0, d: .95, alto: .29 });
  en(4.2, 6.52, 0, () => { K.charola(.2, -.16, .2905, .46, .32); K.ramas(.3, -.18, .303, .85, { tipo: 'olivo', m: 'terracotaC' }); K.vela(.1, -.12, .303, .09, .034); K.vela(.12, -.22, .303, .06, .03); K.libros(-.24, .18, .2905, ['lomo0', 'lomo1', 'lomo2'], .1); K.taza(-.22, .16, .361, 'crudoCeramica', 1); K.controlJuego(.26, .28, .2905, .4, 'negro'); });
  en(1.53, 6.0, O, () => { K.lomos(-1.95, -1.55, .3, .3205, { h: .24, sem: 3 }); K.plantita(-1.4, .2, .3205, 1.15, 'sansevieria'); K.cesta(1.62, .23, .3205, .17, .2, true); K.vela(1.2, .24, .3205, .16, .04, false); K.vela(1.3, .2, .3205, .11, .04, false); });
  K.sillon(3.05, 8.02, PI + .25, { w: .82, d: .8, tela: 'cuero', asiento: 'cuero' }); en(3.05, 8.02, PI + .25, () => decor(() => K.pluma('crudo', 0, -.12, .43, .42, .36, .14, .3, 0, 4))); K.mesita(3.82, 8.08, { r: .2, alto: .46 }); en(3.82, 8.08, 0, () => { K.libros(0, 0, .4605, ['lomo4', 'lomo3'], .3); K.taza(.02, .0, .51, 'terracotaC', 2); }); K.lamparaPie(2.42, 8.15, { alto: 1.6, giro: 2.2 });
  K.planta(6.95, 4.2, .95, { r: .19, h: .36, sem: 11 });
  K.planta(2.02, 4.34, 1.12, { r: .2, h: .4, sem: 3 });
  K.anillo(4.55, 6.05, { R: .78, z: 3.25 });
  K.cortinas(4.43, 3.75, 0, 5.5, H1 - .005, .52); K.cajillo(1.53, 3.75, 7.485, 8.2, 5.35, 'NE', .36); K.rejilla(4.5, 4.35, 2.4, 0, 5.35);
  spots([[2.45, 5.1, 5.35], [2.45, 6.8, 5.35], [6.3, 7.3, 5.35], [3.1, 7.5, 5.35]]);

  /* ---------- comedor ---------- */
  K.mesa(3.83, 9.95, 0, { w: 2.25, d: 1.12 }); [-.72, 0, .72].forEach(d => { K.silla(3.83 + d, 9.27, 0, { tela: 'cuero' }); K.silla(3.83 + d, 10.63, PI, { tela: 'cuero' }); }); K.silla(2.62, 9.95, O, { tela: 'cuero' }); K.silla(5.04, 9.95, P, { tela: 'cuero' }); K.tapete(3.83, 9.95, 3.3, 2.5, 'tapeteGris');
  K.lineal(3.83, 9.95, 0, { L: 1.75, z: 1.6 }); en(3.83, 9.95, 0, () => { const z = .7455; [-.72, 0, .72].forEach(d => { K.puesto(d, -.36, z, 0); K.puesto(d, .36, z, PI); }); K.ramas(0, 0, z, .95, { tipo: 'eucalipto', m: 'crudoCeramica' }); K.vela(-.3, .02, z, .13, .032, false); K.vela(-.38, -.05, z, .08, .032, false); K.frutero(.36, 0, z, .82, 'terracotaC'); });
  en(1.53, 9.85, O, () => { K.ramas(.86, .19, .7005, 1.2, { tipo: 'pampa', m: 'negro' }); K.libros(-.36, .2, .7005, ['lomo2', 'lomo6', 'lomo0'], 0); K.vela(.02, .2, .7005, .14, .036); K.botella(.42, .2, .7005, .31, 'vino'); K.botella(.53, .16, .7005, .29, 'ambar'); [-.66, -.75, -.84].forEach((q, i) => K.copa(q, .2 - .05 * (i % 2), .7005, .13)); });
 
  K.volado(1.53, 9.85, O, { w: 2.2, d: .38, z0: .3, z1: .7, n: 4 });
  K.cuadro(3.66, 11.745, PI, 1.7, 1.35, 1.42, arte(C, 1));
  K.rejilla(3.6, 8.7, 1.6); spots([[2.4, 11.2], [4.9, 11.2], [2.1, 8.7], [5.3, 8.7]]);

  /* ---------- cocina ---------- */
  // isla monolítica de caliza: costados en cascada, vuelo al poniente para los bancos, frentes de roble y horno al oriente
  en(9.85, 5.275, 0, () => { const w = .65, l = .7, t = .06, z = .91; caja('caliza', -w, -l, w, l, z - t, z, .004); [-1, 1].forEach(s => caja('caliza', -w, s > 0 ? l - t : -l, w, s > 0 ? l : -l + t, 0, z - t - .0015, .004));
    caja('roble', -w + .34, -l + t + .001, w - .045, l - t - .001, .09, z - t - .002, .001); plana('sombra', -w + .38, -l + t, w - .1, l - t, 0, .09);
    K.sub(w - .02, 0, O, () => { const L = l - t - .003; plana('sombra', -L, -.0255, L, -.0225, .094, z - t - .004); K.frentes(-L, -.3, -.002, .09, z - t - .022, 1); K.frentes(.3, L, -.002, .09, z - t - .022, 1); K.frentes(-.297, .297, -.002, .09, .24, 1); caja('pantalla', -.297, -.022, .297, -.002, .244, z - t - .022, .002); caja('negro', -.24, -.001, .24, .018, z - t - .085, z - t - .073, .003); });
    K.placa(w - .36, 0, .5, .78, z); decor(() => K.vasija(-.4, -.5, z + .0005, .9, 'crudoCeramica', 2)); decor(() => frutas(K, -.4, -.5, z + .032)); });
  [4.85, 5.275, 5.7].forEach(y => K.banco(9.27, y, O, { alto: .65, w: .38, d: .34, tela: 'cuero' }));
  [4.85, 5.7].forEach(y => K.campana(9.62, y, { z: 1.66 }));
  en(9.85, 5.275, 0, () => { K.ramas(-.42, .5, .9105, .8, { tipo: 'olivo', m: 'terracotaC' }); K.libros(-.42, .06, .9105, ['lomo2', 'lomo1'], .2); K.taza(-.42, .06, .962, 'ceramica', 1); });
  en(9.95, 5.275, 0, () => { caja('sombra', -.27, -.62, .27, .62, H1 - .012, H1 - .001, .001); [[-.29, -.27], [.27, .29]].forEach(([a, b]) => caja('laca', a, -.64, b, .64, H1 - .014, H1 - .0005, .001)); [[-.64, -.62], [.62, .64]].forEach(([a, b]) => caja('laca', -.27, a, .27, b, H1 - .014, H1 - .0005, .001)); tira(-.004, -.55, .004, .55, H1 - .0145, H1 - .0122); });
  // muro oriente: torre de refrigerador panelada, barra con tarja y gabinete alto liso
  en(12.39, 3.17, P, () => { const w = .475, d = .66; plana('sombra', -w + .01, .02, w - .01, d - .08, 0, .1); caja('robleV', -w, .003, w, d - .021, .098, H1 - .004, .001); K.macizo(-w + .04, .04, w - .04, d - .06); plana('sombra', -w + .003, d - .0212, w - .003, d - .0192, .102, H1 - .008); K.frentes(-w, w, d, .1, .86, 1); K.frentes(-w, w, d, .863, H1 - .004, 2); plana('sombra', -.011, d - .0004, .011, d + .0006, 1.0, 1.7); });
  K.barraMuro(12.39, 5.325, P, { w: 3.345, d: .64, n: 5, tarja: .08, tw: .72, salpica: 1.488 }); K.altos(12.39, 5.325, P, { w: 3.345, d: .34, n: 5 });
  en(12.39, 5.325, P, () => { const z = .9005; K.cafetera(-1.4, .24, z); K.cuchillos(-1.0, .2, z); K.tablas(-.78, .03, z); K.jabonera(.58, .12, z, 'negro'); K.plantita(.86, .16, z, 1.0, 'helecho', 'terracotaC'); [0, 1, 2].forEach(i => K.frasco(1.06 + i * .1, .14, z, [.22, .18, .14][i], .043, ['pasta', 'arroz', 'cafe'][i])); K.tostador(1.48, .2, z); });
  K.rejilla(8.35, 5.5, 1.6, O); spots([[11.15, 3.6], [11.15, 5.35], [11.15, 6.7], [8.5, 3.95], [9.55, 3.2]]);

  /* ---------- alacena ---------- */
  [[9.105, 1.0, O, .5], [12.39, 1.0, P, .42]].forEach(([x, w, g, d]) => { K.volado(x, 7.67, g, { w, d, z0: .08, z1: .88, n: 2, cubierta: 'caliza', luz: false, ranura: true }); en(x, 7.67, g, () => { [1.28, 1.68, 2.08].forEach(z => { caja('roble', -w / 2, .002, w / 2, d - .14, z, z + .028, .002); tira(-w / 2 + .03, .012, w / 2 - .03, .02, z - .006, z - .001); }); }); });
  en(12.39, 7.67, P, () => { K.despensa(-.48, .48, .27, 1.3085, .32, 1); K.despensa(-.48, .48, .27, 1.7085, .32, 2); K.despensa(-.48, .48, .27, 2.1085, .3, 3); K.cesta(-.3, .22, .8805, .14, .18, false); K.despensa(-.1, .48, .38, .8805, .3, 4); }); en(9.105, 7.67, O, () => { K.despensa(-.48, .48, .35, 1.3085, .32, 5); K.despensa(-.48, .48, .35, 1.7085, .32, 6); K.despensa(-.48, .48, .35, 2.1085, .3, 7); K.licuadora(-.32, .25, .8805); K.despensa(-.16, .48, .44, .8805, .3, 8); }); spots([[10.9, 7.67]]);

  /* ---------- cuarto de lavado ---------- */
  K.barraMuro(11.24, .1, 0, { w: 2.28, d: .64, alto: .92, n: 4, tarja: -.76, tw: .5, salpica: 1.488, huecos: [{ x: .125, w: .62 }, { x: .765, w: .62 }] }); en(11.24, .1, 0, () => { K.lavadora(.125, .625); K.lavadora(.765, .625); });
  K.altos(11.24, .1, 0, { w: 2.28, d: .34, n: 4 }); en(11.24, .1, 0, () => { K.detergentes(.0, .14, .9205); K.cesta(.86, .3, .9205, .17, .2, true); [0, 1, 2].forEach(i => decor(() => K.cojin(['lino', 'arena', 'terracota'][i], .46, .3, .9205 + i * .058, .34, .26, .06, { r: .03, re: .028, copa: .002, hunde: 0, arruga: .001, costura: 0, panza: .002, ns: 3 }))); K.jabonera(-1.05, .12, .9205); K.plantita(-.36, .14, .9205, .95, 'poto'); }); en(12.39, 1.75, P, () => K.cesta(-.3, .3, 0, .23, .5, true)); spots([[10.4, 1.5], [11.6, 1.5]]);

  /* ---------- escalera y vestíbulo ---------- */
  C.kBarandal(F1); for (let j = 0; j < 8; j++) C.bx(C.G(11.09 - .28 * j, 8.34), .12, .02, .01, 0, (9 + j) * F1 / 17 + .25, 0, mat.led);
  K.banca(10.15, 8.335, 0, { w: 1.9, d: .46, alto: .42, m: 'caliza' }); en(10.15, 8.335, 0, () => { K.manta(-.55, .24, .4205, .5, .36, 'terracota', .04); decor(() => { K.pluma('olivo', .62, .2, .42, .44, .4, .15, .32, .1, 3); K.pluma('crudo', .3, .22, .42, .4, .36, .14, .34, -.12, 5); }); });
  en(11.83, 10.03, 0, () => { decor(() => plana('gravel', -.54, -1.69, .55, 1.7, .006, .035)); caja('negro', -.552, -1.69, -.542, 1.7, .004, .05, .001); }); K.agave(11.85, 9.25, 1.05, .03); K.agave(11.7, 10.75, .8, .03);
  K.closet(8.955, 13.24, P, { w: 1.0, d: .46, n: 2, m: 'robleV' }); K.tapete(6.75, 12.35, 1.3, 2.3, 'tapeteGris');
  spots([[7.4, 8.9], [7.4, 10.6], [6.5, 12.5], [7.7, 12.5], [6.5, 13.4]]); K.rejilla(8.3, 9.4, 1.4, O);

  /* ---------- estudio de programador: puesto gamer en el muro norte y, al sur, la sala con su televisión ---------- */
  K.revestir(2.97, 11.895, 0, -1.435, 1.435, 0, H1 - .002, { m: 'carbon', g: .03, nx: 2 });
  K.escritorioGamer(2.92, 11.928, 0, { w: 2.7, d: .75 });
  en(2.92, 11.928, 0, () => { const z = .7505; K.torrePC(-1.13, .33, z); decor(() => plana('goma', -.52, .38, .5, .7, z, z + .003)); K.ultrawide(-.02, .24, z, { w: 1.12, h: .46 }); K.monitorVertical(.84, .3, z, -.42); K.teclado(-.08, .54, z + .003); K.raton(.3, .55, z + .003, .1); K.microfono(-.7, .1, z, -.46, .44, z + .3); K.audifonos(.62, .56, z); K.controlJuego(1.12, .5, z, -.4, 'blanco'); K.taza(-.72, .52, z, 'terracotaC', 2.6); K.plantita(1.2, .18, z, .9, 'suculenta', 'terracotaC'); });
  en(2.92, 11.925, 0, () => { K.paneles(-1.16, 1.56, .125, [[0, 0, 'morado'], [1, 0, 'negro'], [2, 0, 'gris'], [0, 1, 'negro'], [1, 1, 'turquesa'], [0, 2, 'gris'], [1, 2, 'morado'], [2, 2, 'negro'], [0, 3, 'negro'], [1, 3, 'gris'], [-.0, 4, 'turquesa']]);
    K.neon(-.14, 1.86, [[[-.12, .13], [-.26, 0], [-.12, -.13]], [[.055, .18], [-.055, -.18]], [[.12, .13], [.26, 0], [.12, -.13]]]);
    [1.6, 2.02].forEach((z, j) => { caja('roble', .3, .002, 1.38, .24, z, z + .03, .003); decor(() => plana(j ? 'rgbCian' : 'rgbMorado', .34, .012, 1.34, .022, z - .008, z - .001)); });
    const a = 1.6305, b = 2.0505; K.arcade(.42, .13, a); K.lomos(.54, .84, .2, a, { h: .22, d: .15, sem: 21 }); K.figura(.93, .13, a, 'rojo', 'blanco', 1.25); K.figura(1.05, .13, a, 'azul', 'amarillo', 1.1); K.plantita(1.24, .13, a, .95, 'poto', 'crudoCeramica'); K.figura(.42, .13, b, 'verde', 'blanco', 1.3); K.figura(.54, .13, b, 'naranja', 'negro', 1.1); K.consola(.72, .125, b - .0, 'cubo'); K.lomos(.86, 1.2, .2, b, { h: .23, d: .15, sem: 22 }); K.figura(1.29, .13, b, 'morado', 'blanco', 1.2); });
  K.sillaGamer(2.56, 13.12, PI - .55); K.tapete(2.75, 13.08, 1.7, .86, 'tapeteGris');
  K.sofa(1.53, 14.5, O, { w: 2.2, f: .95, tela: 'gris', n: 2, sueltos: [['morado', -.72, .48], ['turquesa', -.34, .42], ['tinta', .7, .48]] }); en(1.53, 14.5, O, () => K.manta(.98, .5, .535, .24, .6, 'mostaza', 0));
  K.tapete(3.55, 14.55, 2.5, 1.96, 'tapeteCrudo'); K.mesaRedondaBaja(3.35, 14.5, { r: .38, alto: .36 }); en(3.35, 14.5, 0, () => { K.controlJuego(.1, -.12, .3605, .6, 'negro'); K.controlJuego(-.12, .1, .3605, -.5, 'blanco'); K.libros(.12, .16, .3605, ['lomo3', 'lomo2'], .4); K.vela(-.2, -.12, .3605, .08, .034); });
  K.obra(1.53, 14.84, O, .4, .54, 1.5, 'pixel1'); K.obra(1.53, 15.34, O, .4, .54, 1.5, 'pixel2'); K.obra(1.53, 15.84, O, .4, .54, 1.5, 'pixel3');
  K.revestir(5.69, 14.74, P, -1.78, 1.79, 0, H1 - .002, { m: 'robleV', g: .024, nx: 3 }); K.teleGrande(5.69, 14.35, P, { w: 1.66, z: 1.3, y0: .0255, tx: 'scrJuego' }); K.volado(5.666, 14.35, P, { w: 2.3, d: .38, z0: .2, z1: .5, n: 4, m: 'carbon', cubierta: 'roble', luz: false });
  en(5.666, 14.35, P, () => { const z = .5005; K.barraSonido(0, .2, z, 1.0); K.consola(.82, .2, z, 'alta'); K.consola(-.98, .2, z, 'cubo'); K.plantita(-.74, .2, z, 1.0, 'sansevieria', 'negro'); K.controlJuego(.64, .28, z, .5, 'blanco'); decor(() => plana('rgbMorado', -1.05, .3, 1.05, .31, .19, .199)); });
  K.librero(3.55, 16.535, PI, { w: 2.1, d: .3, alto: 2.1, nc: 3, nr: 4, sem: 2 });
  K.lamparaPie(1.86, 13.12, { alto: 1.55, giro: .9 });
  K.rejilla(3.7, 15.9, 1.4); spots([[2.3, 12.9], [4.1, 12.9], [2.3, 15.4], [4.7, 15.4], [4.7, 13.9]]);

  /* ---------- baños ---------- */
  floor(rect(3.185, 16.685, 5.69, 18.11), C.KM('caliza'), .0085); K.regadera({ x0: 3.185, y0: 16.685, x1: 4.12, y1: 18.11, muro: 'O', muros: 'NSO', vidrios: [[4.12, 17.58, 4.12, 18.098]] });
  K.revestir(5.69, 17.3975, P, -.7125, .7125, 0, H1 - .002, { nx: 1 }); K.wc(4.58, 18.11, PI); K.lavabo(5.29, 18.11, PI, { w: .74, d: .44 }); K.espejo(5.29, 18.11, PI, .66, 1.02, 1.98); en(5.29, 18.11, PI, () => { K.jabonera(-.3, .1, .8605, 'negro'); K.plantita(.29, .12, .8605, .75, 'suculenta'); }); K.tapeteBano(4.95, 17.36, .7, .45, 'gris'); K.toallero(5.675, 17.3, P, { w: .42, z: 1.25, m: 'gris', m2: 'turquesa' }); K.botes(3.62, 18.11, PI, 1.15); spots([[4.75, 17.4], [3.65, 17.4]]);
  floor(rect(9.105, 11.895, 10.745, 13.76), C.KM('caliza'), .0085); K.revestir(10.745, 12.8275, P, -.93, .93, 0, H1 - .002, { nx: 2, nz: 1 });
  K.wc(9.95, 13.76, PI); K.lavabo(10.731, 12.5, P, { w: .9, d: .44 }); K.espejo(10.731, 12.5, P, .8, 1.02, 2.02); en(10.731, 12.5, P, () => { K.jabonera(-.38, .1, .8605); K.ramas(.36, .13, .8605, .7, { tipo: 'eucalipto', m: 'terracotaC' }); }); K.toallero(10.731, 13.35, P, { w: .4, z: 1.2 }); K.obra(9.105, 12.8, O, .5, .66, 1.5, 'ola'); spots([[9.9, 12.5], [9.9, 13.35]]);

  /* ---------- servidores: gabinete de red de piso a techo ---------- */
  en(2.7, 18.11, PI, () => { caja('negro', -.31, .01, .31, .6, .03, 1.98, .006); K.pon(mat.rack, new C.THREE.PlaneGeometry(.52, 1.84), 0, .6012, 1.0); [[-.31, -.27], [.27, .31]].forEach(([p, q]) => caja('grafito', p, .6005, q, .622, .04, 1.97, .003)); caja('acero', .235, .6015, .25, .63, .95, 1.12, .004); [-.24, .24].forEach(q => [.08, .52].forEach(r => disco('goma', q, r, .0, .03, .025, .025, 14))); decor(() => plana('rgbCian', -.265, .6015, .265, .605, 1.945, 1.952)); K.tubo('negro', [[-.1, .2, 1.98], [-.1, .12, 2.2], [-.1, .06, H1 - .01]], .022, 16, 10); K.tubo('azul', [[.02, .2, 1.98], [.02, .1, 2.2], [.02, .05, H1 - .01]], .012, 16, 8); });
  en(1.95, 18.11, PI, () => { caja('roble', -.36, .002, .36, .28, .98, 1.01, .003); K.laptop(.02, .15, 1.0105, 0, 'scrLog'); caja('roble', -.36, .002, .36, .24, 1.56, 1.59, .002); tira(-.34, .2, .34, .215, 1.552, 1.559); K.contenedor(-.17, .125, 1.5905, .32, .22, .2, 'azulC', 'negro'); K.contenedor(.18, .125, 1.5905, .32, .22, .2, 'grafito', 'naranja'); tira(-.7, .012, .36, .02, 2.4, 2.408); }); spots([[2.3, 17.4], [2.3, 17.0], [2.7, 17.4]]);

  /* ---------- cuarto de herramientas ---------- */
  K.bancoTrabajo(10.895, 12.83, O, { w: 1.8, d: .5 }); K.tablero(10.895, 12.83, O, { w: 1.78, z0: 1.06, z1: 2.12 }); K.anaquel(11.92, 11.895, 0, { w: .9, d: .36 });
  K.escalera(12.39, 12.62, P, { alto: 1.75 }); K.escoba(12.39, 13.1, P); spots([[11.7, 12.8], [11.4, 12.4], [11.4, 13.3]]);

  /* ---------- cochera ---------- */
  C.accord(8.2, 17.33); C.crv(11.15, 17.2);   // Honda Accord y Honda CR-V (autos.js), de nariz a la casa; libran 90 cm frente a las puertas
  K.cargador(9.1, 13.96, 0); K.extintor(8.72, 13.96, 0); K.tope(8.2, 15.33); K.tope(11.15, 15.38); K.bici(10.66, 13.96, 0, { z: 1.3 }); K.repisaAlta(12.39, 17.4, P, { w: 2.0, d: .3, z: 1.98 });

  /* ---------- jardín ---------- */
  // plataforma de adoquín corrida frente al ventanal y bajo el techo; el resto es pasto con el olivo y cuatro agaves
  en(6.66, 1.29, 0, () => caja(mat.paver, -2.26, -1.21, 2.265, 1.21, -.02, .024, .003)); en(5.215, 3.02, 0, () => caja(mat.paver, -3.785, -.518, 3.71, .52, -.02, .024, .003));
  K.olivo(2.6, 1.42, .98); [[3.86, 1.98, 1.0], [3.5, .52, .85], [1.35, .48, .95], [4.02, 1.32, .7]].forEach(([x, y, s]) => K.agave(x, y, s));
  K.banca(5.95, .078, 0, { w: 2.8, d: .66, alto: .4, e: .4, m: 'concPot', pie: false, luz: false, cojin: 'gris' }); en(5.95, .078, 0, () => { decor(() => { K.pluma('terracota', -.95, .24, .486, .46, .44, .15, .32, .12, 2); K.pluma('lino', .98, .24, .486, .46, .44, .15, .32, -.1, 5); }); tira(-1.36, .662, 1.36, .666, .03, .04); });
  K.mesaBaja(5.75, 1.5, { w: .95, d: .6, alto: .3, piedra: 'travertino' }); en(5.75, 1.5, 0, () => { K.charola(-.12, 0, .3005, .4, .26); K.copa(-.2, .02, .313, .12); K.copa(-.08, -.04, .313, .12); K.frutero(.26, .02, .3005, .7, 'terracotaC'); }); [4.75, 7.35].forEach((x, i) => K.sillon(x, 1.75, i ? P - .2 : O + .2, { w: .78, d: .76, tela: 'arena' })); en(7.62, .36, 0, () => K.linterna(0, 0, .024, 1.4)); en(7.98, .3, 0, () => K.linterna(0, 0, .024, .95)); K.guirnalda([4.45, .12, 2.42], [8.85, .12, 2.42], { n: 10, cae: .2 }); spots([[8.25, .8], [8.25, 2.6]]);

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
