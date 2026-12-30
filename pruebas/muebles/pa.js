/* Propuesta de planta alta (estudio aparte): máster a todo el frente, dos recámaras y un baño compartido */
import { ampliarPA } from './kit-pa.js';
export function amueblarPA(K, grupo) {
  ampliarPA(K);
  const { C, PI, en, decor, caja, plana } = K, { F1, H2 } = C, O = PI / 2, P = -PI / 2, Z = H2 - .002;
  const spots = L => L.forEach(([x, y, h]) => K.spot(x, y, h || H2));
  const placa = (tx, w, h, x, d, z) => K.pon(tx, new C.THREE.PlaneGeometry(w, h), x, d, z);

  /* ---------- llegada y galería ---------- */
  K.volado(6.75, 11.74, PI, { w: 1.7, d: .32, z0: .48, z1: .72, n: 3 }); K.cuadro(6.75, 11.74, PI, 1.35, 1.0, 1.6, lienzo(C, 1, true));
  en(6.75, 11.74, PI, () => { K.ramas(-.6, .16, .7205, 1.05, { tipo: 'olivo', m: 'terracotaC' }); K.libros(.1, .16, .7205, ['lomo2', 'lomo6', 'lomo0'], .1); K.vela(.55, .16, .7205, .12, .036); });
  K.planta(7.18, 8.72, .95, { r: .18, h: .36, sem: 13 });
  [['cerros', 5.75], ['arcos', 6.32], ['costa', 6.89]].forEach(([k, y]) => K.obra(8.74, y, P, .44, .58, 1.5, k, 'roble'));
  spots([[8.1, 5.9], [8.1, 7.4], [7.7, 9.4], [7.7, 10.9], [6.4, 10.4]]);

  /* ---------- blancos y guardado (y 8.29–9.44): entrepaños a la izquierda y, al fondo, lo alto ---------- */
  en(10.45, 8.29, 0, () => { const W = 1.15, Zs = [.36, .78, 1.2, 1.62, 2.04]; [-W, -.39, .37, W - .022].forEach(x => caja('robleV', x, .004, x + .022, .4, 0, 2.3, .002)); Zs.forEach(z => { caja('roble', -W + .001, .004, W - .001, .398, z, z + .024, .002); K.tira(-W + .05, .02, W - .05, .028, z - .006, z - .001); });
    [[-.95, .384, 4, 'lino'], [-.57, .384, 3, 'arena'], [-.2, .384, 4, 'gris'], [.18, .384, 3, 'lino'], [-.95, .804, 5, 'crudo'], [-.57, .804, 4, 'olivo'], [-.2, .804, 3, 'lino'], [.18, .804, 5, 'arena'], [.6, .804, 4, 'terracota'], [.94, .804, 3, 'lino'], [-.76, 1.224, 3, 'arena'], [.0, 1.224, 4, 'lino'], [.76, 1.224, 3, 'gris']].forEach(([x, z, n, m]) => K.toallas(x, .2, z, n, m, .34, .3));
    [[-.76, 1.644], [0, 1.644], [.76, 1.644], [-.76, .0], [0, .0]].forEach(([x, z]) => { K.bloque('mimbre', x, .21, .6, .32, z + .002, z + .27, .03, .008); K.plana('negro', x - .06, .3702, x + .06, .3712, z + .17, z + .2); });
    [[.6, .55, 'azulC'], [.93, .4, 'terracota']].forEach(([x, h, m]) => K.bloque(m === 'azulC' ? 'grafito' : 'arena', x, .2, .3, .22, .386, .386 + h * .66, .03, .01)); });
  en(12.39, 8.865, P, () => { K.bloque('grafito', -.36, .16, .42, .26, .05, .72, .05, .014); K.bloque('terracotaC', .06, .15, .34, .22, .05, .58, .05, .014); [[-.36, .72, .05], [.06, .58, .04]].forEach(([x, z]) => K.barra('negro', [x - .08, .15, z + .04], [x + .08, .15, z + .04], .008, 8)); caja('robleV', -.56, .004, .56, .4, 1.62, 1.644, .002); [-.3, .28].forEach(x => K.bloque('mimbre', x, .2, .48, .34, 1.646, 1.92, .03, .008)); });
  K.escoba(12.05, 9.44, PI); spots([[9.9, 8.95], [11.5, 8.95]]);

  /* ---------- sala de TV sobre la doble altura ---------- */
  K.sofaL(1.56, 8.335, 0, { a: 2.52, b: 2.6, f: .92, esq: 'izq', tela: 'crudo', sueltos: [['tinta', 'A', 2.0, .5], ['mostaza', 'A', 1.6, .44], ['terracota', 'B', 2.2, .5], ['olivo', 'B', 1.75, .44]] });
  K.tapete(3.35, 10.0, 2.9, 2.0); K.mesaRedonda(3.3, 9.95, { r: .42, alto: .3 }); en(3.3, 9.95, 0, () => { K.charola(.08, -.08, .3005, .36, .26); K.ramas(.14, -.1, .313, .7, { tipo: 'olivo', m: 'crudoCeramica' }); K.vela(0, -.05, .313, .08, .032); K.libros(-.2, .12, .3005, ['lomo2', 'lomo6'], .3); });
  K.revestir(3.05, 11.74, PI, -1.52, 1.52, 0, Z, { m: 'robleV', g: .024, nx: 3 }); K.muroTV(3.15, 11.716, PI, { w: 2.3, d: .36, tv: 1.65, z: 1.24, panel: null, n: 4 });
  en(3.15, 11.716, PI, () => { placa('scrSerie', 1.62, .911, 0, .0275, 1.24); K.barraSonido(0, .2, .5005, .9); K.lomos(-1.08, -.74, .3, .5005, { h: .24, sem: 31 }); K.plantita(-.62, .19, .5005, .95, 'poto'); K.vasija(.94, .18, .5005, .8, 'terracotaC', 1); });
  K.lamparaPie(4.42, 8.62, { alto: 1.6, giro: -.6 }); K.rejilla(2.8, 8.95, 1.6, 0, H2); K.obra(1.53, 10.0, O, 1.1, .8, 1.55, 'costa', 'roble');
  K.mesaPie(6.05, 9.3, { w: .95, redonda: true, cubierta: 'roble', base: 'negro' }); K.silla(6.05, 8.72, 0, { tela: 'cuero' }); K.silla(6.68, 9.3, P, { tela: 'cuero' }); K.silla(5.42, 9.3, O, { tela: 'cuero' }); en(6.05, 9.3, 0, () => { K.laptop(.02, .14, .7405, PI); K.taza(.3, -.1, .7405, 'terracotaC', 1); K.libros(-.25, -.16, .7405, ['lomo5', 'lomo1'], .5); });
  K.campana(6.05, 9.3, { z: 1.62, techo: H2 }); spots([[2.9, 10.9], [4.6, 10.9], [5.9, 8.75]]);

  /* ---------- recámara 2 ---------- */
  K.cabecera(3.0, 15.54, PI, { x0: -1.29, x1: 1.29, h: 1.06, n: 3, m: 'robleV', tapizada: false }); K.camaLino(3.0, 15.54, PI, { w: 1.5, l: 1.95, edredon: 'arena', cojin: 'terracota', sem: 2 });
  [-1.05, 1.05].forEach(d => K.buro(3.0 + d, 15.54, PI, { w: .42, d: .46, z: .36, h: .16, m: 'roble' })); K.obra(2.65, 15.54, PI, .52, .7, 1.62, 'cactus', 'roble'); K.obra(3.35, 15.54, PI, .52, .7, 1.62, 'faro', 'roble');
  K.closet(5.73, 14.2, P, { w: 2.64, h: H2 - .004, d: .6, n: 5, m: 'laca', abierto: [1, 3] }); K.tapete(3.0, 13.85, 2.3, 1.9); escritorio(K, 2.75, 11.86, 0, 1.7); K.sillaTrabajo(2.75, 12.62, PI, { tela: 'gris' });
  en(2.75, 11.86, 0, () => { K.monitor(0, .16, .742, .72); K.lomos(-.8, -.45, .14, .742, { h: .22, sem: 33 }); K.plantita(.7, .16, .742, 1.0, 'sansevieria', 'terracotaC'); K.lamparita(-.62 + 1.0, .2, .742, .8); });
  K.repisa(2.75, 11.86, 0, { w: 1.7, d: .22, z: 1.62 }); en(2.75, 11.86, 0, () => { K.lomos(-.75, -.2, .11, 1.653, { h: .22, d: .15, sem: 41 }); K.figura(.1, .11, 1.653, 'turquesa', 'blanco', 1.2); K.plantita(.6, .11, 1.653, .9, 'poto'); });
  K.obra(1.53, 13.2, O, 1.3, .9, 1.5, 'cerros', 'roble'); K.rejilla(4.75, 12.7, 1.2, 0, H2); spots([[4.4, 12.3], [2.0, 14.4], [4.55, 14.8]]);

  /* ---------- recámara 3 ---------- */
  K.cabecera(12.39, 2.55, P, { x0: -1.42, x1: 1.42, h: 1.02, n: 4, m: 'arena' }); K.camaLino(12.39, 2.55, P, { w: 1.52, l: 1.95, edredon: 'gris', cojin: 'olivo', sem: 8 }); [-1.12, 1.12].forEach(d => K.buro(12.39, 2.55 + d, P, { w: .5, d: .46, z: .36, h: .16, lampara: true }));
  K.cuadro(12.39, 2.55, P, 1.5, .8, 1.62, lienzo(C, 2)); K.tapete(10.9, 2.55, 2.1, 2.5, 'tapeteCrudo'); K.closet(10.6, 5.17, PI, { w: 3.5, h: H2 - .004, d: .6, n: 7, m: 'laca', abierto: [2, 4] });
  escritorio(K, 9.3, .1, 0, 1.8); K.sillaTrabajo(9.3, .9, PI, { tela: 'gris' }); en(9.3, .1, 0, () => { K.laptop(0, .26, .742, 0); K.lomos(.42, .8, .14, .742, { h: .23, sem: 37 }); K.lamparita(-.72, .18, .742, .85); });
  K.banca(7.637, 1.9, O, { w: 2.66, d: .5, alto: .43, m: 'roble', cojin: 'olivo', luz: true, pie: false }); en(7.637, 1.9, O, () => { decor(() => { K.pluma('terracota', -1.05, .2, .53, .42, .36, .14, .3, 0, 4); K.pluma('crudo', 1.05, .2, .53, .42, .36, .14, .3, 0, 7); }); K.libros(.35, .26, .54, ['lomo5', 'lomo4'], .2); });
  K.cortinas(7.637, 1.9, O, 3.2, H2 - .005, .26); K.planta(11.95, .55, .95, { r: .18, h: .36, sem: 15 }); K.obra(9.3, .1, 0, 1.0, .7, 1.62, 'ola', 'roble'); K.rejilla(10.45, 4.2, 1.4, 0, H2); spots([[8.9, 3.9], [10.8, 3.9], [10.2, 1.2]]);

  /* ---------- baño compartido: un solo espacio con lavabo doble y regadera abierta; el inodoro, en su gabinete ---------- */
  const loza = (x, y, g, x0, x1, z1) => { K.revestir(x, y, g, x0, x1, 0, z1, { m: 'lozaJunta', g: .009 }); K.revestir(x, y, g, x0, x1, 0, z1, { m: 'lozaOlivo', g: .012, nx: Math.round((x1 - x0) / .2), nz: Math.round(z1 / .42), junta: .006 }); };   // azulejo de 20 × 42 con junta clara
  loza(8.86, 5.29, 0, 0, 2.34, Z);   // de la esquina de la puerta hasta el vidrio de la regadera
  K.lavabo(10.0, 5.303, 0, { w: 2.0, d: .5, n: 2, piedra: 'caliza', mueble: 'roble' }); [-.5, .5].forEach(d => K.espejo(10.0 + d, 5.303, 0, .74, 1.12, 1.86, { redondo: true }));
  [-.98, 0, .98].forEach(d => K.colgante(10.0 + d, 5.5, { z: 1.62, techo: H2, r: .055 })); en(10.0, 5.303, 0, () => { K.jabonera(0, .13, .8605); K.plantita(-.9, .15, .8605, .9, 'helecho', 'terracotaC'); K.vela(.9, .14, .8605, .1, .034); });
  K.regadera({ x0: 11.2, y0: 5.29, x1: 12.39, y1: 7.08, muro: 'E', vidrios: [[11.2, 5.31, 11.2, 6.4]], alto: H2, lluvia: .5 }); loza(11.2, 5.29, 0, 0, 1.19, Z); loza(12.39, 6.185, P, -.895, .895, Z); K.revestir(11.795, 7.08, PI, -.595, .595, 0, Z, { m: 'caliza' });
  K.botes(11.75, 5.29, 0, 1.1, .014); K.toallero(8.86, 6.45, O, { w: .5, m: 'lino', m2: 'arena' }); K.tapeteBano(10.0, 6.12, 1.5, .5, 'crudo'); K.tapeteBano(10.8, 6.78, .6, .45, 'crudo');
  K.nicho(10.24, 8.17, PI, { w: 1.02, d: .36 }); en(10.24, 8.17, PI, () => { K.toallas(.25, .18, 1.3065, 3); K.toallas(-.2, .18, 1.3065, 2, 'olivo'); K.toallas(.1, .18, 1.7265, 3, 'arena'); K.vasija(-.3, .18, 1.7265, .62, 'crudoCeramica', 0); });
  K.revestir(12.39, 7.685, P, -.485, .485, 0, 1.2, { m: 'caliza' }); K.wc(12.375, 7.6, P); K.obra(12.39, 7.6, P, .42, .56, 1.55, 'ola', 'roble');
  spots([[9.6, 7.0], [10.6, 7.0], [11.8, 5.75], [11.5, 7.65]]);

  /* ================== MÁSTER ================== */
  /* ---------- antesala y tocador ---------- */
  escritorio(K, 10.75, 11.86, 0, 1.7, .44); K.espejo(10.75, 11.86, 0, .8, .98, 1.98); K.banco(10.75, 12.42, PI, { alto: .45, w: .46, d: .36, tela: 'crudo' }); en(10.75, 11.86, 0, () => { K.lamparita(-.66, .2, .742, .85); K.ramas(.66, .2, .742, .8, { tipo: 'eucalipto', m: 'crudoCeramica' }); K.charola(.1, .22, .742, .3, .18, 'roble'); });

  /* ---------- dormitorio ---------- */
  K.revestir(11.89, 14.03, P, -2.165, 2.16, 0, Z, { m: 'nogalV', g: .012, nx: 4 }); en(11.878, 14.03, P, () => { for (let i = 0; i < 72; i++) { const a = -2.15 + i * .06; caja('nogalV', a, .0005, a + .034, .026, .004, Z - .002, .002); } });   // muro de listones de nogal de lado a lado
  en(10.0, 14.26, 0, () => { caja('nogalV', -1.56, -2.05, 1.56, 2.07, H2 - .03, H2 - .003, .002); for (let i = 1; i < 10; i++) plana('sombra', -1.56, -2.05 + i * .412 - .003, 1.56, -2.05 + i * .412 + .003, H2 - .032, H2 - .0301); });   // plafón de madera dentro del cajillo
  K.cabecera(11.851, 14.5, P, { x0: -1.72, x1: 1.6, h: 1.16, n: 6, m: 'crudo' }); K.camaLino(11.851, 14.5, P, { w: 1.95, l: 2.05, edredon: 'lino', embozo: 'lino', manta: 'arena', cojin: 'tinta', sem: 5 });
  [-1.33, 1.33].forEach((d, i) => { K.buro(11.851, 14.5 + d, P, { w: .52, d: .46, z: .36, h: .16, lampara: false }); K.colgante(11.55, 14.5 + d, { z: 1.02, techo: H2 - .13, r: .068 }); en(11.851, 14.5 + d, P, () => { K.libros(.04, .26, .5205, i ? ['lomo2', 'lomo5'] : ['lomo0', 'lomo4'], .2); }); });
  K.tapete(10.2, 14.5, 2.7, 3.1);
  K.muroTV(8.11, 14.42, O, { w: 2.44, d: .28, tv: 1.65, z: 1.3, panel: 'travertino', alto: H2 - .14, n: 4 }); en(8.11, 14.42, O, () => { placa('scrCosta', 1.62, .911, 0, .0462, 1.3); K.ramas(-.98, .14, .5005, 1.1, { tipo: 'pampa', m: 'terracotaC' }); K.libros(.55, .13, .5005, ['lomo0', 'lomo6'], .05); K.vela(.9, .13, .5005, .1, .034); });
  K.banca(9.76, 14.5, P, { w: 1.6, d: .42, alto: .44, m: 'roble', luz: false, cojin: 'cuero' }); en(9.76, 14.5, P, () => K.manta(-.45, .21, .5, .42, .34, 'crudo', .05));
  K.cajillo(8.11, 11.86, 11.866, 16.66, H2, 'NSOE', .3);  spots([[8.75, 12.0 + .5, H2 - .03], [10.75, 12.6, H2 - .03], [9.2, 15.8, H2 - .03], [11.2, 13.2, H2 - .03], [11.2, 15.8, H2 - .03]]);

  /* ---------- estancia de cristal ---------- */
  en(6.95, 16.76, 0, () => { const W = 1.02, D = .3, F = .8, a = .42, b = .78, j = .0015; caja('travertino', -W, .002, W, D, 0, a, .002); [[-W, -F], [F, W]].forEach(([p, q]) => caja('travertino', p, .002, q, D, a + j, b - j, .002)); caja('travertino', -W, .002, W, D, b, H2 - .14, .002); C.kChimenea(-F, F, .03, D, a, b); });
  K.obra(6.95, 17.062, 0, 1.2, .84, 1.6, 'formas', 'roble');
  K.sofa(9.35, 17.12, 0, { w: 2.35, f: .95, n: 2, tela: 'crudo', sueltos: [['tinta', -.72, .5], ['terracota', .72, .46]] }); K.tapete(9.0, 18.45, 3.6, 2.2); K.mesaRedonda(9.25, 18.74, { r: .46, alto: .31 }); en(9.25, 18.74, 0, () => { K.charola(.08, -.08, .3105, .36, .26); K.ramas(.14, -.1, .323, .75, { tipo: 'olivo', m: 'crudoCeramica' }); K.libros(-.2, .12, .3105, ['lomo2', 'lomo6'], .3); K.taza(-.05, -.24, .3105, 'terracotaC', 1); });
  K.sillon(7.3, 18.2, O, { w: .84, d: .82, tela: 'cuero' }); K.sillon(7.3, 19.16, O, { w: .84, d: .82, tela: 'cuero' }); K.lamparaPie(10.75, 17.35, { alto: 1.65, giro: 2.6 }); K.planta(6.28, 19.4, 1.25, { r: .22, h: .44, sem: 9 }); K.planta(12.02, 19.42, 1.05, { r: .2, h: .4, sem: 21 });
  K.barraMuro(12.39, 17.55, P, { w: 2.3, d: .5, alto: .9, n: 4, cubierta: 'caliza' }); K.revestir(12.39, 17.55, P, -1.15, 1.15, .902, H2 - .14, { nx: 2 }); K.repisa(12.375, 17.55, P, { w: 2.1, d: .24, z: 1.5 }); K.repisa(12.375, 17.55, P, { w: 2.1, d: .24, z: 1.88 });
  en(12.375, 17.55, P, () => { const z = .9005; K.cafetera(-.82, .22, z); K.charola(-.32, .22, z, .4, .26); [0, 1, 2].forEach(i => K.taza(-.42 + i * .11, .2, z + .0125, i % 2 ? 'terracotaC' : 'ceramica', i)); K.plantita(.9, .2, z, 1.1, 'helecho', 'terracotaC'); K.botella(.3, .16, z, .31, 'vino'); K.botella(.41, .18, z, .29, 'ambar'); [0, 1, 2].forEach(i => K.copa(.56 + i * .09, .2, z, .14)); K.lomos(-.98, -.3, .12, 1.533, { h: .24, sem: 51 }); K.vasija(.1, .12, 1.533, .7, 'crudoCeramica', 0); K.lomos(.35, .95, .12, 1.533, { h: .22, sem: 52 }); K.plantita(-.8, .12, 1.913, .9, 'poto'); K.libros(0, .12, 1.913, ['lomo1', 'lomo3'], .1); K.vasija(.7, .12, 1.913, .75, 'terracotaC', 1); });
  K.cajillo(5.85, 16.76, 12.39, 19.83, H2, 'NSOE', .28); K.cortinas(9.1, 19.79, PI, 4.1, H2 - .14, .5); K.rejilla(9.1, 17.6, 2.2, 0, H2); spots([[7.0, 18.1], [9.3, 18.9], [11.4, 18.9], [11.4, 17.2]]);

  /* ---------- vestidor ---------- */
  K.closet(5.85, 13.72, O, { w: 3.7, h: H2 - .004, d: .58, n: 7, m: 'robleV', abierto: [0, 1, 3, 5] }); K.closet(7.99, 13.72, P, { w: 3.7, h: H2 - .004, d: .58, n: 7, m: 'robleV', abierto: [1, 3, 4, 6] }); K.espejo(6.92, 11.86, 0, .84, .1, 2.2); K.tapete(6.92, 13.9, .8, 2.9);
  K.obra(6.92, 16.64, PI, .8, .56, 1.6, 'cerros', 'roble'); spots([[6.92, 12.15], [6.92, 15.5], [6.92, 16.3]]);

  /* ---------- baño principal ---------- */
  K.regadera({ x0: 1.53, y0: 15.66, x1: 2.75, y1: 16.98, muro: 'O', muros: 'NO', vidrios: [[1.545, 16.98, 2.75, 16.98]], alto: H2 }); K.botes(2.35, 15.66, 0, 1.1);
  K.revestir(3.87, 15.66, 0, -1.115, 1.05, 0, Z, { nx: 1 }); K.lavabo(3.87, 15.674, 0, { w: 1.95, d: .5, n: 2 }); K.espejo(3.87, 15.674, 0, 1.88, 1.04, 2.06); en(3.87, 15.674, 0, () => { K.jabonera(0, .13, .8605); K.ramas(.86, .15, .8605, .8, { tipo: 'eucalipto', m: 'terracotaC' }); K.vela(-.86, .14, .8605, .1, .034); });
  K.revestir(3.63, 18.11, PI, -2.095, 2.095, 0, .965, { nx: 3 }); K.tina(3.1, 17.6, 0, { w: 1.72, d: .8 }); en(4.3, 17.62, 0, () => bloqueB(K)); K.planta(1.86, 17.62, 1.0, { r: .19, h: .38, sem: 17 });
  en(4.76, 17.6, 0, () => caja('travertino', -.045, -.5, .045, .508, 0, 1.35, .003)); K.wc(5.26, 18.095, PI); K.toallero(5.73, 17.1, P, { w: .5 }); K.tapeteBano(3.1, 16.85, 1.1, .5, 'lino'); spots([[2.15, 16.3], [3.9, 16.5], [3.1, 17.6], [5.25, 17.3]]);
}
// escritorio ligero: cubierta de roble, cajón y patas negras. Origen: centro en el paño del muro
const escritorio = (K, x, y, giro, w, d = .58) => K.en(x, y, giro, () => { K.caja('roble', -w / 2, .004, w / 2, d, .702, .74, .004); K.caja('robleV', -w / 2 + .1, .03, w / 2 - .1, d - .05, .6, .7005, .003); [-1, 1].forEach(s => [.05, d - .06].forEach(q => K.barra('negro', [s * (w / 2 - .06), q, 0], [s * (w / 2 - .06), q, .7], .014, 10))); });
const bloqueB = K => { K.disco('roble', 0, 0, .4, .43, .17, .17, 40); [0, 1, 2].forEach(i => { const a = i * 2.094 + .5; K.barra('roble', [Math.cos(a) * .15, Math.sin(a) * .15, 0], [Math.cos(a) * .11, Math.sin(a) * .11, .4], .013, 10); }); K.toallas(0, -.03, .4305, 2, 'terracota', .24, .2); K.vela(.02, .12, .4305, .08, .03); };
// lienzos abstractos
function lienzo(C, k, ancho) { const R = C.kRng(1900 + k * 23), W = k === 1 && !ancho ? 600 : 960, H = k === 1 ? (ancho ? 700 : 812) : 512; return C.ctex(W, H, (g, w, h) => { const f = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? g.bezierCurveTo(...p.map((v, q) => v * (q % 2 ? h : w))) : g.lineTo(p[0] * w, p[1] * h)) : g.moveTo(p[0] * w, p[1] * h)); g.closePath(); g.fill(); };
  if (k === 1) { f('#e0d8c9', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#b9a88f', [[.14, 1], [.14, .52], [.14, .3, .3, .2, .5, .2], [.7, .2, .86, .3, .86, .52], [.86, 1]]); f('#efe8db', [[.3, 1], [.3, .62], [.3, .48, .38, .4, .5, .4], [.62, .4, .7, .48, .7, .62], [.7, 1]]); }
  else { f('#dfd8ca', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#a9ab98', [[0, .62], [.2, .42, .34, .44, .52, .6], [.7, .74, .86, .66, 1, .56], [1, 1], [0, 1]]); f('#6f735c', [[0, .84], [.24, .72, .44, .78, .6, .86], [.76, .94, .88, .88, 1, .82], [1, 1], [0, 1]]); f('#c9b79c', [[.68, .3], [.68, .18, .82, .18, .82, .3], [.82, .42, .68, .42, .68, .3]]); }
  for (let i = 0; i < 4600; i++) { const a = R() * w, b = R() * h, L = 14 + R() * 60; g.strokeStyle = R() < .5 ? `rgba(255,250,238,${.035 * R()})` : `rgba(60,44,30,${.04 * R()})`; g.lineWidth = 1 + R() * 5; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + L * .5, b + (R() - .5) * 8, a + L, b + (R() - .5) * 6); g.stroke(); } }); }
