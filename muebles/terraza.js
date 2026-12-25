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
  en(5.92, 4.73, 0, () => K.vasija(0, .5, 1.0505, .9, 'negro', 2));
  en(1.86, 8.2, 0, () => K.maceta(0, 0, .29, .46)); K.agave(1.86, 8.2, 1.05, .42);

  /* ---------- jacuzzi: un solo monolito de piedra con el vaso, la jardinera en L y el escalón ---------- */
  T.jacuzzi({ i: [8.135, 4.355, 9.605, 5.795], o: [7.53, 3.74, 9.89, 6.205], k: [7.795, 5.415] });
  K.jardinera(7.605, 6.0, .36, 1.17, .45, 0, 'travertino'); K.jardinera(8.41, 6.4, 1.24, .37, .45, 0, 'travertino');
  [[7.6, 5.72, .74], [7.62, 6.28, .86], [8.2, 6.41, .72], [8.72, 6.4, .8]].forEach(([x, y, s]) => K.agave(x, y, s, .4));
  T.escalon(9.46, 6.39, .82, .34);
  en(7.8, 4.02, 0, () => decor(() => { [0, 1].forEach(i => K.tapiz('lino', 0, 0, .4505 + i * .062, .51 + i * .062, .36 - i * .01, .26, .026)); }));
  [11.16, 11.96].forEach(x => K.camastro(x, 4.8, 0, { tela: 'lino', base: 'maderaExt', w: .72, l: 1.95 }));

  /* ---------- comedor exterior ---------- */
  K.mesaPie(3.1, 10.3, { w: 1.0, alto: .74 }); K.silla(3.1, 9.6, 0, { madera: 'negro' }); K.silla(3.1, 11.0, PI, { madera: 'negro' }); K.silla(2.4, 10.3, O, { madera: 'negro' }); K.silla(3.8, 10.3, P, { madera: 'negro' });
  en(3.1, 10.3, 0, () => K.vasija(0, 0, .7405, .85, 'caliza', 2));

  /* ---------- sala exterior ---------- */
  T.sofaTarima(1.52, 18.12, PI, { a: 3.15, b: 2.52, esq: 'der', sueltos: [['terracota', 'A', 2.28, .5], ['gris', 'B', 2.1, .5]] });
  K.mesaBaja(3.62, 16.27, { w: 1.1, d: .7, alto: .3 }); en(3.62, 16.27, 0, () => K.vasija(.22, -.08, .3005, .8, 'crudoCeramica', 2));
  [3.12, 4.18].forEach(x => K.sillon(x, 14.66, 0, { w: .8, d: .78, tela: 'gris' }));
  en(5.12, 17.74, 0, () => K.maceta(0, 0, .31, .5)); K.olivo(5.12, 17.74, .6, .45);

  /* ---------- luz de los paños exteriores ---------- */
  [[5.69, 12.35], [5.69, 14.4]].forEach(([x, y]) => K.aplique(x, y, P, 1.75, .26)); K.aplique(8.6, 16.72, 0, 1.75, .3); K.aplique(10.4, 8.16, PI, 1.75, .3);

  /* ---------- vestíbulo ---------- */
  K.volado(8.97, 11.0, P, { w: 1.8, d: .32, z0: .44, z1: .68, n: 3 }); K.cuadro(8.97, 11.0, P, 1.5, 1.05, 1.5, arte(C, 3)); en(8.97, 11.0, P, () => K.vasija(.62, .16, .6805, .85, 'negro', 1));
  K.cajillo(5.89, 8.36, 8.97, 13.4, HT, 'NSO', .28); K.rejilla(8.72, 9.95, 1.0, O, HT); spots([[7.6, 9.6], [7.6, 11.6]]);

  /* ---------- lavandería ---------- */
  K.barraMuro(10.47, 11.812, 0, { w: 2.74, d: .62, alto: .92, n: 5, tarja: -.92, tw: .5, salpica: 1.488, huecos: [{ x: .12, w: .62 }, { x: .76, w: .62 }] }); en(10.47, 11.812, 0, () => { K.lavadora(.12, .605); K.lavadora(.76, .605); });
  K.altos(10.47, 11.812, 0, { w: 2.74, d: .34, z1: HT - .003, n: 5 }); spots([[9.8, 12.95], [11.1, 12.95]]);

  /* ---------- baño ---------- */
  K.revestir(7.5, 14.24, P, -.715, .715, 0, HT - .002, { nx: 1 }); K.lavabo(7.486, 13.9, P, { w: .7, d: .4 }); K.espejo(7.486, 13.9, P, .6, 1.02, 1.95); K.wc(7.486, 14.62, P); spots([[6.5, 14.2]]);

  /* ---------- oficina ---------- */
  K.volado(12.39, 15.22, P, { w: 2.5, d: .45, z0: .08, z1: .7, n: 5, luz: false }); K.repisa(12.39, 15.22, P, { w: 2.5, d: .24, z: 1.42 }); en(12.39, 15.22, P, () => { K.libros(-.8, .12, 1.4525, ['lino', 'gris', 'crudo'], .04); K.vasija(.85, .12, 1.4525, .75, 'negro', 1); });
  en(11.36, 15.4, 0, () => { K.bloque('roble', 0, 0, 2.02, .68, .704, .742, .02, .006); K.bloque('robleV', -.94, 0, .05, .6, 0, .7035, .012, .004); plana('negro', -.9, -.02, .55, .02, .68, .7035); K.monitor(.12, -.17, .742, .8); });
  K.sillaTrabajo(11.5, 16.0, PI, { tela: 'gris' }); [10.88, 11.57].forEach(x => K.sillon(x, 14.56, 0, { w: .66, d: .64, tela: 'crudo' }));
  K.cuadro(10.9, 13.922, 0, 1.3, .95, 1.46, arte(C, 4)); K.cortinas(11.265, 16.515, PI, 2.4, 2.34, .28); K.cajillo(9.13, 13.92, 12.39, 14.24, HT, 'S', .1); spots([[8.3, 14.45], [9.8, 14.9], [9.8, 15.9], [11.2, 15.9]]);

  /* ---------- archivo ---------- */
  K.closet(7.662, 15.82, O, { w: 1.39, h: HT - .004, d: .45, n: 3, m: 'robleV' }); spots([[8.55, 15.82]]);
}
