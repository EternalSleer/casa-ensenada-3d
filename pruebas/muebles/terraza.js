/* Terraza (ARQ-03, N.P.T. 5.60). Medidas en metros de plano; plafón interior a 2.35. Ver la cabecera de kit.js */
import { kitTerraza } from './kit-terraza.js';
import { arte } from './pb.js';

export function amueblarTerraza(K) {
  const { C, PI, en, decor, plana } = K, { mat, F2 } = C, O = PI / 2, P = -PI / 2, HT = 2.35, T = kitTerraza(K);   // O: mira al oriente · P: mira al poniente
  const spots = L => L.forEach(([x, y]) => K.spot(x, y, HT)), g0 = C.G(0, 0), tF = g0.parent, up2 = tF.parent; tF.remove(g0);

  /* ---------- pérgola y celosía: madera clara en lugar del rojizo, y luz lineal bajo dos vigas ---------- */
  const perg = up2.children.find(o => o.isGroup && o.children.some(q => q.material === mat.wood)); up2.traverse(o => { if (o.material === mat.wood) o.material = C.KM('maderaExt'); });
  K.nivel(F2, perg); T.lineaViga(4.51, 5.8, 0, 5.2, 2.416); T.lineaViga(1.56, 5.76, O, 3.2, 2.413); K.nivel(F2, tF);

  /* ---------- asador y bar ---------- */
  T.barraAsador(1.5, 5.765, O, { w: 3.64 });
  T.barraBar(6.2, 4.73, P, { w: 1.94 }); [4.13, 4.73, 5.33].forEach(y => K.banco(5.55, y, O, { alto: .74, w: .38, d: .34 }));
  en(5.92, 4.73, 0, () => { const z = 1.0505; K.botella(.1, .7, z, .31, 'vino'); K.botella(.1, .58, z, .28, 'ambar'); K.botella(.02, .66, z, .24, 'ambar', 'mostaza'); K.charola(.0, .22, z, .24, .36); [[-.05, .12], [.05, .2], [-.04, .3]].forEach(([a, b]) => K.copa(a, b, z + .0125, .12)); K.frutero(.02, -.42, z, .85, 'terracotaC'); K.plantita(.08, -.8, z, .9, 'suculenta'); });
  en(1.5, 5.765, O, () => { const z = .9005; K.tablas(.42, .03, z); K.cuchillos(.62, .14, z); K.botella(1.42, .14, z, .27, 'ambar'); K.botella(1.52, .16, z, .24, 'vino'); K.plantita(1.68, .2, z, 1.0, 'helecho', 'terracotaC'); K.jabonera(1.27, .1, z, 'negro'); });
  K.guirnalda([1.62, 4.35, 2.38], [5.75, 7.1, 2.38], { n: 11, cae: .18 }); K.guirnalda([1.62, 7.1, 2.38], [5.75, 4.35, 2.38], { n: 11, cae: .18 });
  en(1.86, 8.2, 0, () => K.maceta(0, 0, .29, .46)); K.agave(1.86, 8.2, 1.05, .42);

  /* ---------- jacuzzi: un solo monolito de piedra con el vaso, la jardinera en L y el escalón ---------- */
  T.jacuzzi({ i: [8.135, 4.355, 9.605, 5.795], o: [7.53, 3.74, 9.89, 6.205], k: [7.795, 5.415] });
  K.jardinera(7.605, 6.0, .36, 1.17, .45, 0, 'travertino'); K.jardinera(8.41, 6.4, 1.24, .37, .45, 0, 'travertino');
  [[7.6, 5.72, .74], [7.62, 6.28, .86], [8.2, 6.41, .72], [8.72, 6.4, .8]].forEach(([x, y, s]) => K.agave(x, y, s, .4));
  T.escalon(9.46, 6.39, .82, .34);
  en(7.8, 4.02, 0, () => decor(() => { [0, 1].forEach(i => K.tapiz('lino', 0, 0, .4505 + i * .062, .51 + i * .062, .36 - i * .01, .26, .026)); }));
  [11.16, 11.96].forEach(x => K.camastro(x, 4.8, 0, { tela: 'lino', base: 'maderaExt', w: .72, l: 1.95 })); en(11.96, 4.8, 0, () => K.manta(0, .62, .285, .5, .34, 'turquesa', .05)); en(10.4, 4.3, 0, () => { K.linterna(0, 0, 0, 1.5); K.linterna(.24, .12, 0, 1); });

  /* ---------- comedor exterior ---------- */
  K.mesaPie(3.1, 10.3, { w: 1.0, alto: .74 }); K.silla(3.1, 9.6, 0, { madera: 'negro' }); K.silla(3.1, 11.0, PI, { madera: 'negro' }); K.silla(2.4, 10.3, O, { madera: 'negro' }); K.silla(3.8, 10.3, P, { madera: 'negro' });
  en(3.1, 10.3, 0, () => { const z = .7405; [[0, -.32, 0], [0, .32, PI], [-.32, 0, -O], [.32, 0, O]].forEach(([a, b, g]) => K.sub(a, b, g, () => { K.torno('ceramica', 0, 0, z, [[0, .002], [.08, 0], [.112, .012], [.125, .02], [.12, .02], [.09, .009], [0, .008]], 32); K.torno('terracotaC', 0, 0, z + .009, [[0, 0], [.03, 0], [.056, .02], [.064, .04], [.06, .04], [.04, .013], [0, .01]], 26); })); K.vela(0, 0, z, .12, .04); K.plantita(.13, .13, z, .55, 'suculenta'); }); K.tapete(3.1, 10.3, 2.4, 2.4, 'tapeteGris');

  /* ---------- sala exterior ---------- */
  T.sofaTarima(1.52, 18.12, PI, { a: 3.15, b: 2.52, esq: 'der', sueltos: [['terracota', 'A', 2.28, .5], ['mostaza', 'A', 1.85, .44], ['tinta', 'B', 2.1, .5], ['gris', 'B', 1.62, .46]] }); K.tapete(3.55, 16.0, 2.9, 2.9, 'tapeteGris');
  K.mesaBaja(3.62, 16.27, { w: 1.1, d: .7, alto: .3 }); en(3.62, 16.27, 0, () => { K.charola(.24, -.06, .3005, .42, .3); K.copa(.14, -.1, .313, .12); K.copa(.24, .0, .313, .12); K.botella(.36, -.08, .313, .29, 'vino'); K.linterna(-.3, .02, .3005, .8); K.libros(-.02, .16, .3005, ['lomo2', 'lomo0'], .2); });
  [3.12, 4.18].forEach(x => K.sillon(x, 14.66, 0, { w: .8, d: .78, tela: 'gris' })); [3.12, 4.18].forEach((x, i) => en(x, 14.66, 0, () => decor(() => K.pluma(i ? 'mostaza' : 'terracota', 0, -.11, .43, .42, .36, .14, .3, 0, 3 + i))));
  [[1.64, 13.55], [1.64, 18.2], [5.5, 18.2]].forEach(([x, y]) => en(x, y, 0, () => { K.barra('negro', [0, 0, 0], [0, 0, 2.55], .018, 12); K.disco('negro', 0, 0, 0, .012, .09, .09, 24); }));
  [[[5.66, 14.3, 2.3], [1.64, 13.55, 2.52]], [[5.66, 14.5, 2.3], [1.64, 18.2, 2.52]], [[5.5, 18.2, 2.52], [1.64, 13.55, 2.52]], [[5.5, 18.2, 2.52], [1.64, 18.2, 2.52]]].forEach(([a, b]) => K.guirnalda(a, b, { n: 10, cae: .3 })); en(5.3, 14.95, 0, () => { K.linterna(0, 0, 0, 1.5); K.linterna(-.05, .3, 0, 1); });
  en(5.12, 17.74, 0, () => K.maceta(0, 0, .31, .5)); K.olivo(5.12, 17.74, .6, .45);

  /* ---------- luz de los paños exteriores ---------- */
  [[5.69, 12.35], [5.69, 14.4]].forEach(([x, y]) => K.aplique(x, y, P, 1.75, .26)); K.aplique(8.6, 16.72, 0, 1.75, .3); K.aplique(10.4, 8.16, PI, 1.75, .3);

  /* ---------- vestíbulo ---------- */
  K.closet(9.7, 8.9, P, { w: 1.07, d: .6, h: HT - .004, n: 2, m: 'robleV' });   // cierra lo que soltó la escalera
  K.volado(8.97, 11.0, P, { w: 1.8, d: .32, z0: .44, z1: .68, n: 3 }); K.cuadro(8.97, 11.0, P, 1.5, 1.05, 1.5, arte(C, 3)); en(8.97, 11.0, P, () => { K.ramas(.62, .16, .6805, 1.15, { tipo: 'eucalipto', m: 'terracotaC' }); K.libros(-.5, .16, .6805, ['lomo0', 'lomo2', 'lomo6'], .05); K.vela(-.1, .16, .6805, .12, .036); K.vela(.02, .16, .6805, .08, .036); }); K.tapete(7.35, 11.0, 1.3, 2.4, 'tapeteCrudo');
  K.cajillo(5.89, 8.36, 8.97, 13.4, HT, 'NSO', .28); K.rejilla(8.72, 9.95, 1.0, O, HT); spots([[7.6, 9.6], [7.6, 11.6]]);

  /* ---------- lavandería ---------- */
  K.barraMuro(10.47, 11.812, 0, { w: 2.74, d: .62, alto: .92, n: 5, tarja: -.92, tw: .5, salpica: 1.488, huecos: [{ x: .12, w: .62 }, { x: .76, w: .62 }] }); en(10.47, 11.812, 0, () => { K.lavadora(.12, .605); K.lavadora(.76, .605); });
  K.altos(10.47, 11.812, 0, { w: 2.74, d: .34, z1: HT - .003, n: 5 }); en(10.47, 11.812, 0, () => { K.detergentes(-.28, .14, .9205); K.cesta(.95, .3, .9205, .16, .2, true); K.toallas(.5, .3, .9205, 3); K.jabonera(-1.22, .12, .9205); K.plantita(-.52, .14, .9205, .8, 'poto'); }); spots([[9.8, 12.95], [11.1, 12.95]]);

  /* ---------- baño ---------- */
  K.revestir(7.5, 14.24, P, -.715, .715, 0, HT - .002, { nx: 1 }); K.lavabo(7.486, 13.9, P, { w: .7, d: .4 }); K.espejo(7.486, 13.9, P, .6, 1.02, 1.95); K.wc(7.486, 14.62, P); en(7.486, 13.9, P, () => { K.jabonera(-.29, .09, .8605); K.plantita(.28, .1, .8605, .7, 'suculenta', 'terracotaC'); }); spots([[6.5, 14.2]]);

  /* ---------- oficina ---------- */
  K.volado(12.39, 15.22, P, { w: 2.5, d: .45, z0: .08, z1: .7, n: 5, luz: false }); K.repisa(12.39, 15.22, P, { w: 2.5, d: .24, z: 1.42 }); en(12.39, 15.22, P, () => { K.libros(-.8, .12, 1.4525, ['lino', 'gris', 'crudo'], .04); K.vasija(.85, .12, 1.4525, .75, 'negro', 1); K.lomos(-.5, .1, .2, 1.4525, { h: .24, d: .16, sem: 41 }); K.plantita(.4, .13, 1.4525, 1.0, 'poto'); K.lomos(.55, .75, .2, 1.4525, { h: .2, d: .15, sem: 42 }); K.cesta(-.9, .22, .7005, .16, .2, false); K.lomos(.3, .95, .36, .7005, { h: .28, d: .2, sem: 43 }); K.ramas(-.3, .22, .7005, 1.05, { tipo: 'olivo', m: 'crudoCeramica' }); });
  en(11.36, 15.4, 0, () => { K.bloque('roble', 0, 0, 2.02, .68, .704, .742, .02, .006); K.bloque('robleV', -.94, 0, .05, .6, 0, .7035, .012, .004); plana('negro', -.9, -.02, .55, .02, .68, .7035); K.monitor(.12, -.17, .742, .8); K.pon('scrPanel', new C.THREE.PlaneGeometry(.78, .324), .12, -.1636, 1.029); K.teclado(.1, .12, .7425); K.raton(.38, .13, .7425); K.laptop(-.58, .02, .7425, .35, 'scrLog'); K.taza(.62, .1, .7425, 'terracotaC', 1); K.plantita(.8, -.18, .7425, .9, 'suculenta'); K.lamparita(-.86, -.2, .7425, .9); });
  K.sillaTrabajo(11.5, 16.0, PI, { tela: 'gris' }); [10.88, 11.57].forEach(x => K.sillon(x, 14.56, 0, { w: .66, d: .64, tela: 'crudo' }));
  K.cuadro(10.9, 13.922, 0, 1.3, .95, 1.46, arte(C, 4)); K.cortinas(11.265, 16.515, PI, 2.4, 2.34, .28); K.cajillo(9.13, 13.92, 12.39, 14.24, HT, 'S', .1); spots([[8.3, 14.45], [9.8, 14.9], [9.8, 15.9], [11.2, 15.9]]);

  /* ---------- archivo ---------- */
  K.closet(7.662, 15.82, O, { w: 1.39, h: HT - .004, d: .45, n: 3, m: 'robleV' }); spots([[8.55, 15.82]]);
}
