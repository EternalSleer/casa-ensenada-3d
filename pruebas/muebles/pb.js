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
  K.banca(1.53, 6.22, O, { w: 3.7, d: .46, alto: .32, e: .1, m: 'caliza', pie: false });
  K.sofaL(6.2, 4.86, 0, { a: 2.7, b: 2.42, esq: 'der', tela: 'crudo', sueltos: [['tinta', 'A', 2.12, .5], ['terracota', 'A', 1.72, .44], ['mostaza', 'A', .62, .46], ['olivo', 'B', 1.98, .5], ['tinta', 'B', 1.5, .44]] });
  K.tapete(4.62, 6.4, 3.5, 2.75); K.mesaBaja(4.2, 6.66, { w: 1.0, d: .95, alto: .29 });
  en(4.2, 6.66, 0, () => { K.charola(.2, -.16, .2905, .46, .32); K.ramas(.3, -.18, .303, .85, { tipo: 'olivo', m: 'terracotaC' }); K.vela(.1, -.12, .303, .09, .034); K.vela(.12, -.22, .303, .06, .03); K.libros(-.24, .18, .2905, ['lomo0', 'lomo1', 'lomo2'], .1); K.taza(-.22, .16, .361, 'crudoCeramica', 1); K.controlJuego(.26, .28, .2905, .4, 'negro'); });
  en(1.53, 6.22, O, () => { K.lomos(-1.75, -1.4, .3, .3205, { h: .24, sem: 3 }); K.plantita(-1.24, .2, .3205, 1.1, 'sansevieria'); K.cesta(1.6, .23, .3205, .17, .2, true); K.vela(1.2, .24, .3205, .16, .04, false); K.vela(1.3, .2, .3205, .11, .04, false); });
  K.sillon(2.95, 7.72, PI + .25, { w: .82, d: .8, tela: 'cuero', asiento: 'cuero' }); en(2.95, 7.72, PI + .25, () => decor(() => K.pluma('crudo', 0, -.12, .43, .42, .36, .14, .3, 0, 4))); K.mesita(3.62, 7.9, { r: .2, alto: .46 }); en(3.62, 7.9, 0, () => { K.libros(0, 0, .4605, ['lomo4', 'lomo3'], .3); K.taza(.02, .0, .51, 'terracotaC', 2); }); K.lamparaPie(2.3, 7.85, { alto: 1.6, giro: 2.2 });
  en(4.445, 3.99, 0, () => { [-2.35, -1.5, .1, 1.55, 2.4].forEach((x, i) => K.plantita(x, .06, F1 + .001, [1.7, 1.3, 1.6, 1.35, 1.7][i], ['sansevieria', 'poto', 'helecho', 'poto', 'sansevieria'][i], i % 2 ? 'terracotaC' : 'crudoCeramica')); tira(-3.0, .3655, 3.0, .372, F1 - .03, F1 - .015); });   // plantas sobre la repisa del ventanal
  K.planta(1.98, 4.66, 1.0, { r: .18, h: .36, sem: 3 });
  K.anillo(4.55, 6.05, { R: .78, z: 3.25 });
  K.cortinas(4.43, 4.352, 0, 5.5, H1 - .005, .3); K.cajillo(1.53, 3.75, 7.485, 8.2, 5.35, 'NE', .36); K.rejilla(4.5, 4.35, 2.4, 0, 5.35);
  spots([[2.45, 5.1, 5.35], [2.45, 6.8, 5.35], [6.3, 7.3, 5.35], [3.1, 7.5, 5.35]]);

  /* ---------- comedor ---------- */
  K.mesa(3.83, 9.4, 0, { w: 2.25, d: 1.0 }); [-.72, 0, .72].forEach(d => { K.silla(3.83 + d, 8.78, 0, { tela: 'cuero' }); K.silla(3.83 + d, 10.02, PI, { tela: 'cuero' }); }); K.silla(2.62, 9.4, O, { tela: 'cuero' }); K.silla(5.04, 9.4, P, { tela: 'cuero' }); K.tapete(3.83, 9.4, 3.3, 2.1, 'tapeteGris');
  K.lineal(3.83, 9.4, 0, { L: 1.75, z: 1.6 }); en(3.83, 9.4, 0, () => { const z = .7455; [-.72, 0, .72].forEach(d => { K.puesto(d, -.3, z, 0); K.puesto(d, .3, z, PI); }); K.ramas(0, 0, z, .95, { tipo: 'eucalipto', m: 'crudoCeramica' }); K.vela(-.3, .02, z, .13, .032, false); K.vela(-.38, -.05, z, .08, .032, false); K.frutero(.36, 0, z, .82, 'terracotaC'); });
  en(1.53, 9.4, O, () => { K.ramas(.86, .19, .7005, 1.2, { tipo: 'pampa', m: 'negro' }); K.libros(-.36, .2, .7005, ['lomo2', 'lomo6', 'lomo0'], 0); K.vela(.02, .2, .7005, .14, .036); K.botella(.42, .2, .7005, .31, 'vino'); K.botella(.53, .16, .7005, .29, 'ambar'); [-.66, -.75, -.84].forEach((q, i) => K.copa(q, .2 - .05 * (i % 2), .7005, .13)); });
 
  K.volado(1.53, 9.4, O, { w: 2.2, d: .38, z0: .3, z1: .7, n: 4 });
  K.cuadro(3.66, 10.845, PI, 1.7, 1.35, 1.42, arte(C, 1));
  K.rejilla(3.6, 8.7, 1.6); spots([[2.4, 10.35], [4.9, 10.35], [2.1, 8.7], [5.3, 8.7]]);

  /* ---------- cocina ---------- */
  // isla monolítica de caliza de 2.40, a .90 o más de todo lo que la rodea: costados en cascada, vuelo al poniente para cuatro bancos y cajones al oriente
  en(9.98, 6.45, 0, () => { const w = .62, l = 1.2, t = .06, z = .91; caja('caliza', -w, -l, w, l, z - t, z, .004); [-1, 1].forEach(s => caja('caliza', -w, s > 0 ? l - t : -l, w, s > 0 ? l : -l + t, 0, z - t - .0015, .004));
    caja('roble', -w + .34, -l + t + .001, w - .045, l - t - .001, .09, z - t - .002, .001); plana('sombra', -w + .38, -l + t, w - .1, l - t, 0, .09);
    K.sub(w - .02, 0, O, () => { const L = l - t - .003; plana('sombra', -L, -.0255, L, -.0225, .094, z - t - .004); K.frentes(-L, L, -.002, .09, .46, 4); K.frentes(-L, L, -.002, .463, z - t - .022, 4); }); });
  [5.58, 6.16, 6.74, 7.32].forEach(y => K.banco(9.43, y, O, { alto: .65, w: .38, d: .34, tela: 'cuero' })); [5.7, 6.45, 7.2].forEach(y => K.campana(9.92, y, { z: 1.66 }));
  en(9.98, 6.45, 0, () => { K.ramas(-.12, -.94, .9105, .85, { tipo: 'olivo', m: 'terracotaC' }); decor(() => K.vasija(.02, -.42, .9105, 1.0, 'crudoCeramica', 2)); decor(() => frutas(K, .02, -.42, .942)); K.libros(-.02, .3, .9105, ['lomo2', 'lomo1', 'lomo5'], .2); K.taza(-.3, .42, .9105, 'ceramica', 1); K.charola(.1, .86, .9105, .44, .3); K.botella(.02, .84, .9235, .3, 'ambar'); K.vela(.18, .88, .9235, .1, .034); });
  // muro oriente: vajillero de piso a techo y 4.27 m de barra con tarja, parrilla y campana
  en(12.39, 3.11, P, () => { const w = .45, d = .64; plana('sombra', -w + .01, .02, w - .01, d - .08, 0, .1); caja('robleV', -w, .003, w, d - .021, .098, H1 - .004, .001); K.macizo(-w + .04, .04, w - .04, d - .06); plana('sombra', -w + .003, d - .0212, w - .003, d - .0192, .102, H1 - .008); K.frentes(-w, w, d, .1, .86, 2); K.frentes(-w, w, d, .863, H1 - .004, 2); });
  K.barraMuro(12.39, 5.705, P, { w: 4.27, d: .64, n: 6, tarja: -.95, tw: .74, salpica: 1.488 });
  K.altos(12.39, 4.795, P, { w: 2.45, d: .34, n: 4 }); K.altos(12.39, 7.445, P, { w: .79, d: .34, n: 1 });
  en(12.39, 5.705, P, () => { const z = .9005, x = .83, B = (a, b, c, d, e, f, g = .004) => caja('acero', a, b, c, d, e, f, g);
    caja('caliza', x - .515, .002, x + .515, .014, 1.4885, H1 - .003, .001); B(x - .45, .016, x + .45, .5, 1.62, 1.68); B(x - .16, .016, x + .16, .3, 1.681, H1 - .004); caja('negro', x - .4, .06, x + .4, .46, 1.614, 1.6195, .001); [-.22, .22].forEach(q => disco('globeGlow', x + q, .4, 1.609, 1.6135, .03, .03, 20));
    // parrilla de gas al ras con cinco quemadores y sus perillas
    K.placa(x, .34, .88, .5, z); [[-.29, .22], [-.29, .45], [0, .33], [.29, .22], [.29, .45]].forEach(([a, b], i) => { const q = i === 2 ? .062 : .045; disco('negro', x + a, b, z + .002, z + .014, q, q * .9, 28); [0, 1].forEach(k => barra('negro', [x + a - (k ? 0 : .1), b - (k ? .1 : 0), z + .026], [x + a + (k ? 0 : .1), b + (k ? .1 : 0), z + .026], .005, 6)); });
    K.jabonera(-1.42, .12, z, 'negro'); K.plantita(-1.62, .16, z, 1.0, 'helecho', 'terracotaC'); K.tablas(-.3, .03, z); K.cafetera(-1.86, .26, z); K.cuchillos(.14, .2, z); [0, 1, 2].forEach(i => K.frasco(1.52 + i * .1, .14, z, [.22, .18, .14][i], .043, ['pasta', 'arroz', 'cafe'][i])); K.tostador(1.86, .24, z); });
  // muro sur, junto a la alacena: refrigerador de acero de dos puertas y cajón, y torre con horno y microondas
  en(10.33, 9.44, PI, () => { const w = .452; caja('grafito', -w, .02, w, .6, .02, 1.79, .004); [[-w, -.003], [.003, w]].forEach(([a, b]) => caja('acero', a, .604, b, .662, .72, 1.785, .008)); caja('acero', -w, .604, w, .662, .06, .712, .008);
    [-.05, .05].forEach(q => { barra('acero', [q, .705, .86], [q, .705, 1.62], .012, 14); [.9, 1.58].forEach(z => barra('acero', [q, .66, z], [q, .705, z], .008, 8)); }); barra('acero', [-.36, .705, .63], [.36, .705, .63], .012, 14); [-.32, .32].forEach(q => barra('acero', [q, .66, .63], [q, .705, .63], .008, 8));
    caja('pantalla', -.34, .6622, -.16, .666, 1.08, 1.42, .003); K.macizo(-w + .04, .04, w - .04, .6);
    caja('robleV', -.46, .003, .46, .6, 1.815, H1 - .004, .001); plana('sombra', -.457, .6, .457, .602, 1.82, H1 - .008); K.frentes(-.46, .46, .621, 1.815, H1 - .004, 2); });
  en(9.46, 9.44, PI, () => { const w = .38, d = .64; plana('sombra', -w + .01, .02, w - .01, d - .08, 0, .1); caja('robleV', -w, .003, w, d - .021, .098, H1 - .004, .001); K.macizo(-w + .04, .04, w - .04, d - .06); plana('sombra', -w + .003, d - .0212, w - .003, d - .0192, .102, H1 - .008);
    K.frentes(-w, w, d, .1, .37, 1); K.frentes(-w, w, d, .373, .64, 1); K.frentes(-w, w, d, 1.75, H1 - .004, 2);
    [[.65, 1.27, .15], [1.285, 1.74, .11]].forEach(([a, b, q]) => { caja('acero', -w + .006, d - .019, w - .006, d + .006, a, b, .004); caja('pantalla', -w + .05, d + .0062, w - .05, d + .01, a + .05, b - q, .002); caja('pantalla', -.12, d + .0062, .12, d + .009, b - .06, b - .025, .001); barra('acero', [-w + .07, d + .045, b - q + .03], [w - .07, d + .045, b - q + .03], .01, 12); [-1, 1].forEach(s => barra('acero', [s * (w - .1), d + .004, b - q + .03], [s * (w - .1), d + .045, b - q + .03], .007, 8)); }); });
  en(9.069, 9.44, PI, () => caja('robleV', -.009, .003, .009, .66, 0, H1 - .004, .001));
  K.rejilla(8.35, 6.0, 1.6, O); spots([[11.15, 3.2], [11.15, 4.6], [11.15, 5.9], [11.0, 7.3], [10.1, 8.3], [8.5, 4.9], [9.6, 3.3]]);

  /* ---------- alacena en esquina: cinco entrepaños blancos en L, a la vista desde la puerta en diagonal ---------- */
  { const Z = [.42, .84, 1.24, 1.64, 2.04], h = .028;
    en(11.645, 9.44, PI, () => { Z.forEach(z => { caja('laca', -.743, .002, .743, .36, z, z + h, .002); tira(-.7, .012, .7, .02, z - .006, z - .001); }); caja('laca', .725, .003, .743, .358, .002, Z[4] - .001, .001); K.macizo(-.7, .03, .7, .33); });
    en(12.39, 8.514, P, () => { Z.forEach(z => { caja('laca', -.562, .002, .562, .36, z, z + h, .002); tira(-.52, .012, .52, .02, z - .006, z - .001); }); caja('laca', -.562, .003, -.544, .358, .002, Z[4] - .001, .001); K.macizo(-.53, .03, .53, .33); });
    en(11.645, 9.44, PI, () => { [0, 1, 2, 3].forEach(i => K.despensa(-.36, .7, .3, Z[i] + h + .0005, .32, i + 1)); K.cesta(.45, .18, Z[4] + h + .0005, .15, .2, false); K.cesta(.05, .18, Z[4] + h + .0005, .15, .2, false); K.contenedor(.48, .19, .001, .4, .3, .3, 'blanco', 'grafito'); K.contenedor(.0, .19, .001, .4, .3, .3, 'blanco', 'grafito'); });
    en(12.39, 8.514, P, () => { [0, 1, 2, 3].forEach(i => K.despensa(-.52, .52, .3, Z[i] + h + .0005, .32, i + 11)); K.cesta(-.25, .18, Z[4] + h + .0005, .15, .2, false); K.licuadora(.3, .18, Z[4] + h + .0005); K.cesta(-.22, .19, .001, .16, .3, false); });
    spots([[11.55, 8.75]]); }

  /* ---------- cuarto de lavado ---------- */
  K.barraMuro(11.24, .1, 0, { w: 2.28, d: .64, alto: .92, n: 4, tarja: -.76, tw: .5, salpica: 1.488, huecos: [{ x: .125, w: .62 }, { x: .765, w: .62 }] }); en(11.24, .1, 0, () => { K.lavadora(.125, .625); K.lavadora(.765, .625); });
  K.altos(11.24, .1, 0, { w: 2.28, d: .34, n: 4 }); en(11.24, .1, 0, () => { K.detergentes(.0, .14, .9205); K.cesta(.86, .3, .9205, .17, .2, true); [0, 1, 2].forEach(i => decor(() => K.cojin(['lino', 'arena', 'terracota'][i], .46, .3, .9205 + i * .058, .34, .26, .06, { r: .03, re: .028, copa: .002, hunde: 0, arruga: .001, costura: 0, panza: .002, ns: 3 }))); K.jabonera(-1.05, .12, .9205); K.plantita(-.36, .14, .9205, .95, 'poto'); }); en(12.39, 1.75, P, () => K.cesta(-.3, .3, 0, .23, .5, true)); spots([[10.4, 1.5], [11.6, 1.5]]);

  /* ---------- escalera y vestíbulo ---------- */
  C.kBarandal(F1); for (let j = 0; j < 8; j++) C.bx(C.G(11.09 - .28 * j, 9.57), .12, .02, .01, 0, (9 + j) * F1 / 17 + .25, 0, mat.led);
  K.banca(10.15, 9.565, 0, { w: 1.9, d: .46, alto: .42, m: 'caliza' }); en(10.15, 9.565, 0, () => { K.manta(-.55, .24, .4205, .5, .36, 'terracota', .04); decor(() => { K.pluma('olivo', .62, .2, .42, .44, .4, .15, .32, .1, 3); K.pluma('crudo', .3, .22, .42, .4, .36, .14, .34, -.12, 5); }); });
  en(11.83, 10.64, 0, () => { decor(() => plana('gravel', -.54, -1.07, .55, 1.08, .006, .035)); caja('negro', -.552, -1.07, -.542, 1.08, .004, .05, .001); }); K.agave(11.85, 10.1, 1.0, .03); K.agave(11.75, 11.2, .75, .03);
  K.tapete(6.75, 12.35, 1.3, 2.3, 'tapeteGris');
  K.banca(8.0, 13.76, PI, { w: 1.5, d: .38, alto: .44, m: 'roble', cojin: 'cuero' }); K.obra(8.0, 13.76, PI, .8, 1.06, 1.55, 'arcos', 'roble');   // donde estaba la puerta a la cochera
  spots([[7.4, 8.9], [7.4, 10.6], [6.5, 12.5], [7.7, 12.5], [6.5, 13.4]]); K.rejilla(8.3, 9.4, 1.4, O);

  /* ---------- estudio de programador: puesto gamer en el muro norte y, al sur, la sala con su televisión ---------- */
  K.revestir(2.97, 10.995, 0, -1.435, 1.435, 0, H1 - .002, { m: 'carbon', g: .03, nx: 2 });
  K.escritorioGamer(2.92, 11.028, 0, { w: 2.7, d: .75 });
  en(2.92, 11.028, 0, () => { const z = .7505; K.torrePC(-1.13, .33, z); decor(() => plana('goma', -.52, .38, .5, .7, z, z + .003)); K.ultrawide(-.02, .24, z, { w: 1.12, h: .46 }); K.monitorVertical(.84, .3, z, -.42); K.teclado(-.08, .54, z + .003); K.raton(.3, .55, z + .003, .1); K.microfono(-.7, .1, z, -.46, .44, z + .3); K.audifonos(.62, .56, z); K.controlJuego(1.12, .5, z, -.4, 'blanco'); K.taza(-.72, .52, z, 'terracotaC', 2.6); K.plantita(1.2, .18, z, .9, 'suculenta', 'terracotaC'); });
  en(2.92, 11.025, 0, () => { K.paneles(-1.16, 1.56, .125, [[0, 0, 'morado'], [1, 0, 'negro'], [2, 0, 'gris'], [0, 1, 'negro'], [1, 1, 'turquesa'], [0, 2, 'gris'], [1, 2, 'morado'], [2, 2, 'negro'], [0, 3, 'negro'], [1, 3, 'gris'], [-.0, 4, 'turquesa']]);
    K.neon(-.14, 1.86, [[[-.12, .13], [-.26, 0], [-.12, -.13]], [[.055, .18], [-.055, -.18]], [[.12, .13], [.26, 0], [.12, -.13]]]);
    [1.6, 2.02].forEach((z, j) => { caja('roble', .3, .002, 1.38, .24, z, z + .03, .003); decor(() => plana(j ? 'rgbCian' : 'rgbMorado', .34, .012, 1.34, .022, z - .008, z - .001)); });
    const a = 1.6305, b = 2.0505; K.arcade(.42, .13, a); K.lomos(.54, .84, .2, a, { h: .22, d: .15, sem: 21 }); K.figura(.93, .13, a, 'rojo', 'blanco', 1.25); K.figura(1.05, .13, a, 'azul', 'amarillo', 1.1); K.plantita(1.24, .13, a, .95, 'poto', 'crudoCeramica'); K.figura(.42, .13, b, 'verde', 'blanco', 1.3); K.figura(.54, .13, b, 'naranja', 'negro', 1.1); K.consola(.72, .125, b - .0, 'cubo'); K.lomos(.86, 1.2, .2, b, { h: .23, d: .15, sem: 22 }); K.figura(1.29, .13, b, 'morado', 'blanco', 1.2); });
  K.sillaGamer(2.56, 12.22, PI - .55); K.tapete(2.75, 12.18, 1.7, .86, 'tapeteGris');
  K.sofa(1.53, 13.6, O, { w: 2.2, f: .95, tela: 'gris', n: 2, sueltos: [['morado', -.72, .48], ['turquesa', -.34, .42], ['tinta', .7, .48]] }); en(1.53, 13.6, O, () => K.manta(.98, .5, .535, .24, .6, 'mostaza', 0));
  K.tapete(3.55, 13.65, 2.5, 1.96, 'tapeteCrudo'); K.mesaRedondaBaja(3.35, 13.6, { r: .38, alto: .36 }); en(3.35, 13.6, 0, () => { K.controlJuego(.1, -.12, .3605, .6, 'negro'); K.controlJuego(-.12, .1, .3605, -.5, 'blanco'); K.libros(.12, .16, .3605, ['lomo3', 'lomo2'], .4); K.vela(-.2, -.12, .3605, .08, .034); });
  K.obra(1.53, 13.94, O, .4, .54, 1.5, 'pixel1'); K.obra(1.53, 14.44, O, .4, .54, 1.5, 'pixel2'); K.obra(1.53, 14.94, O, .4, .54, 1.5, 'pixel3');
  K.revestir(5.69, 13.84, P, -1.78, 1.79, 0, H1 - .002, { m: 'robleV', g: .024, nx: 3 }); K.teleGrande(5.69, 13.45, P, { w: 1.66, z: 1.3, y0: .0255, tx: 'scrJuego' }); K.volado(5.666, 13.45, P, { w: 2.3, d: .38, z0: .2, z1: .5, n: 4, m: 'carbon', cubierta: 'roble', luz: false });
  en(5.666, 13.45, P, () => { const z = .5005; K.barraSonido(0, .2, z, 1.0); K.consola(.82, .2, z, 'alta'); K.consola(-.98, .2, z, 'cubo'); K.plantita(-.74, .2, z, 1.0, 'sansevieria', 'negro'); K.controlJuego(.64, .28, z, .5, 'blanco'); decor(() => plana('rgbMorado', -1.05, .3, 1.05, .31, .19, .199)); });
  K.librero(3.55, 15.635, PI, { w: 2.1, d: .3, alto: 2.1, nc: 3, nr: 4, sem: 2 });
  K.lamparaPie(1.86, 12.22, { alto: 1.55, giro: .9 });
  K.rejilla(3.7, 15, 1.4); spots([[2.3, 12], [4.1, 12], [2.3, 14.5], [4.7, 14.5], [4.7, 13]]);

  /* ---------- baños ---------- */
  // baño del estudio, de muro a muro: al poniente la regadera con banca; al norte el lavabo doble; el inodoro bajo la ventana
  floor(rect(1.53, 15.785, 5.69, 17.21), C.KM('caliza'), .0085); K.regadera({ x0: 1.53, y0: 15.785, x1: 2.85, y1: 17.21, muro: 'N', muros: 'NS', vidrios: [[2.85, 16.62, 2.85, 17.198]] }); [[-.7125, .7125, 0, 1.68], [-.7125, .7125, 2.22, H1 - .002], [-.7125, -.45, 1.68, 2.22], [.45, .7125, 1.68, 2.22]].forEach(q => K.revestir(1.53, 16.4975, O, ...q, { g: .012 })); en(2.19, 17.198, PI, () => { caja('travertino', -.64, .002, .646, .34, .4, .45, .004); caja('travertino', -.64, .002, .646, .3, .017, .399, .003); decor(() => [0, 1].forEach(i => K.cojin('lino', -.4, .17, .451 + i * .058, .34, .24, .06, { r: .03, re: .028, copa: .002, hunde: 0, arruga: .001, costura: 0, panza: .002, ns: 3 }))); }); K.botes(1.95, 15.798, 0, 1.15);
  K.revestir(3.86, 15.785, 0, -.98, .98, 0, H1 - .002, { nx: 2 }); K.lavabo(3.86, 15.799, 0, { w: 1.6, d: .46, n: 2 }); K.espejo(3.86, 15.799, 0, 1.54, 1.04, 2.04); en(3.86, 15.799, 0, () => { K.jabonera(0, .12, .8605, 'negro'); K.plantita(.7, .13, .8605, .8, 'helecho', 'terracotaC'); K.vela(-.7, .13, .8605, .09, .034); });
  K.wc(4.95, 17.21, PI); K.tapeteBano(3.86, 16.55, 1.1, .5, 'gris'); K.toallero(3.35, 17.21, PI, { w: .56, z: 1.25, m: 'gris', m2: 'turquesa' }); spots([[2.2, 16.5], [3.4, 16.55], [4.7, 16.55]]);
  floor(rect(9.105, 11.895, 10.745, 13.76), C.KM('caliza'), .0085); K.revestir(10.745, 12.8275, P, -.93, .93, 0, H1 - .002, { nx: 2, nz: 1 });
  K.wc(9.95, 13.76, PI); K.lavabo(10.731, 12.5, P, { w: .9, d: .44 }); K.espejo(10.731, 12.5, P, .8, 1.02, 2.02); en(10.731, 12.5, P, () => { K.jabonera(-.38, .1, .8605); K.ramas(.36, .13, .8605, .7, { tipo: 'eucalipto', m: 'terracotaC' }); }); K.toallero(10.731, 13.35, P, { w: .4, z: 1.2 }); K.obra(9.105, 13.1, O, .5, .66, 1.5, 'ola'); spots([[9.9, 12.5], [9.9, 13.35]]);

  /* ---------- cuarto de herramientas ---------- */
  K.bancoTrabajo(10.895, 12.83, O, { w: 1.8, d: .5 }); K.tablero(10.895, 12.83, O, { w: 1.78, z0: 1.06, z1: 2.12 }); K.anaquel(11.92, 11.895, 0, { w: .9, d: .36 });
  K.escalera(12.39, 12.62, P, { alto: 1.75 }); K.escoba(12.39, 13.1, P); spots([[11.7, 12.8], [11.4, 12.4], [11.4, 13.3]]);

  /* ---------- cochera ---------- */
  C.accord(8.0, 17.08); C.crv(10.8, 17.10);   // Honda Accord y Honda CR-V (autos.js), de nariz a la casa. Libres: 1.18 al poniente (el camino a la puerta), .94 entre los dos y .66 al oriente; al portón cerrado (y 19.68) le quedan .12 y .23, y por enfrente .60 y .76: con el portón siempre cerrado, por ahí se llega a la camioneta y a herramientas
  K.cargador(9.1, 13.96, 0); K.extintor(8.72, 13.96, 0); K.tope(8.0, 15.08); K.tope(10.8, 15.28);
  en(9.73, 17.4, 0, () => { caja('acero', -.31, -.31, .31, .31, .004, .012, .002); caja('grafito', -.29, -.29, .29, .29, .006, .016, .002); [-.18, .18].forEach(q => plana('negro', q - .05, -.012, q + .05, .012, .016, .0175)); });   // registro de la cisterna (obra/casa.js, CIS.hueco)
  K.bici(10.66, 13.96, 0, { z: 1.3 }); K.repisaAlta(12.39, 17.4, P, { w: 2.0, d: .3, z: 1.98 });

  /* ---------- jardín ---------- */
  // plataforma de adoquín corrida frente al ventanal y bajo el techo; el resto es pasto con el olivo y cuatro agaves
  en(6.66, 1.29, 0, () => caja(mat.paver, -2.26, -1.21, 2.265, 1.21, -.02, .024, .003)); en(5.215, 3.02, 0, () => caja(mat.paver, -3.785, -.518, 3.71, 1.12, -.02, .024, .003));
  K.olivo(2.6, 1.42, .98); [[3.86, 1.98, 1.0], [3.5, .52, .85], [1.35, .48, .95], [4.02, 1.32, .7]].forEach(([x, y, s]) => K.agave(x, y, s));
  K.banca(5.95, .078, 0, { w: 2.8, d: .66, alto: .4, e: .4, m: 'concPot', pie: false, luz: false, cojin: 'gris' }); en(5.95, .078, 0, () => { decor(() => { K.pluma('terracota', -.95, .24, .486, .46, .44, .15, .32, .12, 2); K.pluma('lino', .98, .24, .486, .46, .44, .15, .32, -.1, 5); }); tira(-1.36, .662, 1.36, .666, .03, .04); });
  K.mesaBaja(5.75, 1.5, { w: .95, d: .6, alto: .3, piedra: 'travertino' }); en(5.75, 1.5, 0, () => { K.charola(-.12, 0, .3005, .4, .26); K.copa(-.2, .02, .313, .12); K.copa(-.08, -.04, .313, .12); K.frutero(.26, .02, .3005, .7, 'terracotaC'); }); [4.75, 7.35].forEach((x, i) => K.sillon(x, 1.75, i ? P - .2 : O + .2, { w: .78, d: .76, tela: 'arena' })); en(7.62, .36, 0, () => K.linterna(0, 0, .024, 1.4)); en(7.98, .3, 0, () => K.linterna(0, 0, .024, .95)); K.guirnalda([4.45, .12, 2.42], [8.85, .12, 2.42], { n: 10, cae: .2 }); spots([[8.25, .8], [8.25, 2.6]]);

  /* ---------- pasillo poniente ---------- */
  floor(rect(.075, 3.66, 1.33, 17.4), C.KM('gravel'), .006); for (let i = 0; i < 17; i++) en(.86, 4.1 + i * .9, 0, () => bloque('caliza', 0, 0, .66, .62, -.01, .028, .02, .004));
  [4.8, 8.2, 11.3, 15.6].forEach((y, i) => K.arbusto(.33, y, .8 + .05 * (i % 2)));
  K.aplique(1.33, 15.2, P, 1.75, .26); K.aplique(1.33, 7.4, P, 1.75, .26);

  /* ---------- frente ---------- */
  // la puerta de la calle da a un patio de piedra; de ahí, el paso techado junto al muro de madera lleva a la puerta principal, y al poniente se va al pasillo lateral
  en(3.63, 18.63, 0, () => caja(mat.paver, -2.23, -1.18, 2.225, 1.19, -.02, .022, .003)); en(2.93, 19.93, 0, () => caja(mat.paver, -.51, -.1, .51, .1, -.02, .022, .003)); en(6.39, 16.79, 0, () => caja(mat.paver, -.51, -2.82, .51, 2.82, -.02, .022, .003));
  K.jardinera(2.75, 17.69, 2.2, .42, .47); [-.78, -.26, .26, .78].forEach((d, i) => K.agave(2.75 + d, 17.69, .85 + .12 * (i % 2), .43)); K.planta(5.3, 17.78, .9, { r: .19, h: .42, sem: 7 });
  // basura contra la barda, con techo; se saca desde la calle
  en(1.68, 19.83, PI, () => { caja('concPot', -.6, .0, .6, .62, -.02, .024, .003); [-.565, .565].forEach(x => caja('blanco', x - .03, .0, x + .03, .6, .024, 1.42, .004)); caja('blanco', -.61, .0, .61, .64, 1.42, 1.48, .004);
    ['verde', 'azulC', 'naranja'].forEach((l, i) => { const x = .35 - i * .35; K.contenedor(x, .32, .05, .33, .48, .88, 'grafito', l); [-.11, .11].forEach(q => disco('goma', x + q, .12, .024, .05, .05, .05, 16)); }); });
  K.planta(5.2, 19.45, .95, { r: .2, h: .44, sem: 11 });
  C.semilla(9101, () => { C.palm(.5, 19.5, 1.9); C.palm(15.0, 22.0, 1.12); });
  [1.9, 5.2].forEach(x => K.aplique(x, 17.45, 0, 1.95, .3)); [15.2, 16.8].forEach(y => K.aplique(5.895, y, O, .32, .2));
}

const frutas = (K, x, y, z) => [[0, 0, 0], [.072, .02, .4], [-.045, .06, 1], [.01, -.07, 2]].forEach(([a, b, g], i) => K.torno('fruta', x + a, y + b, z - .004, [[0, .004], [.02, 0], [.036, .02], [.037, .042], [.02, .064], [0, .06]], 20));

// lienzos abstractos: dos o tres masas quietas con textura de pigmento a la cal
export function arte(C, k) { const R = C.kRng(900 + k * 17); return C.ctex(768, 600, (g, w, h) => { const f = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? g.bezierCurveTo(...p.map((v, q) => v * (q % 2 ? h : w))) : g.lineTo(p[0] * w, p[1] * h)) : g.moveTo(p[0] * w, p[1] * h)); g.closePath(); g.fill(); };
  if (k === 1) { f('#ddd3c1', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#c3b39b', [[0, .3], [.2, .27, .4, .34, .56, .52], [.7, .68, .84, .72, 1, .69], [1, 1], [0, 1]]); f('#8d6a5a', [[.0, .74], [.2, .7, .34, .62, .5, .66], [.68, .71, .8, .86, 1, .84], [1, 1], [0, 1]]); f('#e8dfd0', [[.66, .16], [.66, .16, .9, .13, .9, .13], [.92, .3, .9, .42, .88, .5], [.8, .53, .72, .5, .67, .47], [.65, .36, .65, .26, .66, .16]]); }
  else if (k === 3) { f('#e2d9c9', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#cfc1aa', [[.0, .56], [.3, .5, .62, .6, 1, .5], [1, 1], [0, 1]]); f('#6f7257', [[.16, 1], [.17, .62, .3, .36, .5, .35], [.7, .36, .81, .62, .82, 1], [.6, 1, .36, 1, .16, 1]]); f('#a9a27f', [[.44, 1], [.45, .74, .58, .56, .72, .57], [.9, .6, .97, .8, .98, 1], [.8, 1, .6, 1, .44, 1]]); }
  else if (k === 4) { f('#dcd3c3', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#c9b99f', [[0, .62], [.34, .56, .66, .68, 1, .6], [1, 1], [0, 1]]); f('#a4674c', [[.2, .62], [.2, .3, .36, .16, .5, .16], [.64, .16, .8, .3, .8, .63], [.6, .67, .4, .59, .2, .62]]); }
  else { f('#ddd5c6', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#38424c', [[0, .72], [.25, .5, .4, .52, .58, .7], [.72, .82, .86, .78, 1, .7], [1, 1], [0, 1]]); f('#8f9495', [[.38, .62], [.55, .4, .75, .42, 1, .56], [1, .7], [.86, .78, .72, .82, .58, .7], [.5, .63, .45, .6, .38, .62]]); }
  for (let i = 0; i < 5200; i++) { const a = R() * w, b = R() * h, L = 14 + R() * 60; g.strokeStyle = R() < .5 ? `rgba(255,250,238,${.035 * R()})` : `rgba(60,44,30,${.04 * R()})`; g.lineWidth = 1 + R() * 5; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + L * .5, b + (R() - .5) * 8, a + L, b + (R() - .5) * 6); g.stroke(); } }); }
