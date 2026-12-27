/* Planta alta. Medidas en metros de plano (ARQ-02). Recibe el juego de muebles con el nivel (F1) y su grupo ya puestos. Ver la cabecera de kit.js;
   las piezas de recámara y baño que faltaban están en kit-pa.js */
import { ampliarPA } from './kit-pa.js';

export function amueblarPA(K, grupo) {
  ampliarPA(K);
  const { C, PI, en, decor, caja, plana } = K, { F1, H2 } = C, O = PI / 2, P = -PI / 2;   // O: mira al oriente · P: mira al poniente
  const spots = L => L.forEach(([x, y, h]) => K.spot(x, y, h || H2));

  /* ---------- pasillo: vacío; remata en un muro de travertino bañado desde el cajillo ---------- */
  K.revestir(7.7875, 13.78, PI, -.8575, .8575, 0, 2.416, { g: .026, nx: 2, nz: 1 }); K.cajillo(5.87, 13.32, 8.64, 13.775, H2, 'S', .3); spots([[7.6, 9.4], [7.6, 11.2], [6.35, 12.6]]);

  /* ---------- sala TV ---------- */
  K.sofaL(1.56, 8.335, 0, { a: 2.52, b: 2.6, f: .92, esq: 'izq', tela: 'crudo', sueltos: [['tinta', 'A', 2.0, .5], ['mostaza', 'A', 1.6, .44], ['terracota', 'B', 2.2, .5], ['olivo', 'B', 1.75, .44]] });
  K.tapete(3.45, 10.0, 3.0, 2.1); K.mesaRedonda(3.35, 10.0, { r: .42, alto: .3 }); en(3.35, 10.0, 0, () => { K.charola(.08, -.08, .3005, .36, .26); K.ramas(.14, -.1, .313, .7, { tipo: 'olivo', m: 'crudoCeramica' }); K.vela(-.0, -.05, .313, .08, .032); K.libros(-.16, .16, .3005, ['lomo4', 'lomo0'], .3); K.controlJuego(.12, .22, .3005, .5, 'negro'); });
  [['arcos', 9.0], ['costa', 9.72], ['cerros', 10.44]].forEach(([k, y]) => K.obra(1.507, y, O, .6, .44, 1.45, k)); K.lamparaPie(4.42, 8.62, { alto: 1.6, giro: -.6 });
  en(3.68, 11.716, PI, () => { K.pon('scrSerie', new C.THREE.PlaneGeometry(1.62, .911), 0, .0275, 1.24); K.barraSonido(0, .2, .5005, .9); K.lomos(-1.08, -.74, .3, .5005, { h: .24, sem: 31 }); K.plantita(-.62, .19, .5005, .95, 'poto'); K.vasija(.74, .18, .5005, .95, 'terracotaC', 1); K.vasija(.94, .2, .5005, .7, 'negro', 0); });
  K.revestir(3.689, 11.74, PI, -2.157, 2.157, 0, H2 - .002, { m: 'robleV', g: .024, nx: 4 }); K.muroTV(3.68, 11.716, PI, { w: 2.3, d: .36, tv: 1.65, z: 1.24, panel: null, n: 4 });
  K.planta(1.8, 11.46, .92, { r: .18, h: .36, sem: 5 }); K.rejilla(4.0, 8.95, 1.8, 0, H2); spots([[2.9, 10.9], [4.6, 10.9], [4.9, 8.9]]);

  /* ---------- recámara 2 ---------- */
  K.cabecera(2.95, 11.86, 0, { x0: -1.29, x1: 1.29, h: 1.06, n: 3, m: 'robleV', tapizada: false }); K.camaLino(2.95, 11.86, 0, { w: 1.5, l: 1.95, edredon: 'arena', cojin: 'terracota', sem: 2 });
  [-1.075, 1.075].forEach(d => { K.buro(2.95 + d, 11.86, 0, { w: .42, d: .46, z: .36, h: .16, m: 'roble' }); });
  K.muroTV(2.85, 16.08, PI, { w: 1.9, d: .35, tv: 1.3, z: 1.22, panel: 'travertino', n: 3 }); K.tapete(2.95, 13.25, 2.5, 2.1);
  K.sillon(5.31, 14.35, P, { w: .8, d: .76, tela: 'crudo' }); K.mesita(5.42, 15.08, { r: .2, alto: .44 }); K.cuadro(5.73, 14.35, P, .85, 1.15, 1.52, lienzo(C, 1)); K.obra(2.6, 11.86, 0, .52, .7, 1.62, 'cactus', 'roble'); K.obra(3.3, 11.86, 0, .52, .7, 1.62, 'faro', 'roble');
  K.banca(2.95, 13.95, 0, { w: 1.2, d: .4, alto: .44, m: 'roble', luz: false, cojin: 'arena' }); en(5.31, 14.35, P, () => decor(() => K.pluma('mostaza', 0, -.1, .43, .42, .36, .14, .3, 0, 4))); en(5.42, 15.08, 0, () => { K.libros(0, 0, .4405, ['lomo2', 'lomo1'], .2); K.taza(0, 0, .491, 'ceramica', 1); });
  en(2.85, 16.08, PI, () => { K.lomos(-.88, -.56, .29, .5005, { h: .23, sem: 33 }); K.plantita(.76, .18, .5005, 1.1, 'sansevieria', 'terracotaC'); K.vela(.5, .2, .5005, .09, .035); });
  K.cortinas(1.507, 13.01, O, 2.24, H2 - .005, .28); K.espejo(5.73, 17.05, P, .8, .12, 2.1); K.rejilla(4.3, 13.4, 1.4, 0, H2); spots([[4.75, 12.9], [2.1, 15.2], [4.6, 15.2], [4.85, 17.1]]);

  /* ---------- vestidor 2 ---------- */
  K.closet(2.69, 16.2, 0, { w: 2.316, h: H2 - .004, d: .6, n: 5, m: 'laca', abierto: [1, 2, 4] }); spots([[2.69, 17.35]]);

  /* ---------- baño completo ---------- */
  K.regadera({ x0: 10.93, y0: 11.86, x1: 11.91, y1: 13.78, muro: 'S', muros: 'NSE', vidrios: [[10.93, 12.76, 10.93, 13.768]], alto: H2 });
  K.revestir(10.107, 13.78, PI, -.836, .836, 0, H2 - .002, { nx: 1 }); K.lavabo(9.73, 13.766, PI, { w: .76, d: .44 }); K.espejo(9.73, 13.766, PI, .7, 1.02, 2.02); K.wc(10.5, 13.766, PI); en(9.73, 13.766, PI, () => { K.jabonera(-.32, .1, .8605); K.plantita(.31, .12, .8605, .75, 'suculenta', 'terracotaC'); }); K.tapeteBano(10.45, 12.5, .5, .8, 'arena'); K.botes(11.42, 13.78, PI, 1.15);
  K.nicho(8.77, 13.32, O, { w: .916, d: .42 }); en(8.77, 13.32, O, () => { K.toallas(.16, .2, 1.3065, 3); K.vasija(-.22, .2, 1.7265, .62, 'crudoCeramica', 0); }); spots([[10.1, 12.6], [11.42, 12.5]]);

  /* ---------- recámara principal ---------- */
  K.cabecera(9.77, 16.68, P, { x0: -1.86, x1: 1.72, h: 1.04, n: 6, m: 'crudo' }); K.camaLino(9.77, 16.68, P, { w: 1.86, l: 2.0, edredon: 'lino', embozo: 'lino', manta: 'arena', cojin: 'tinta', sem: 5 });
  [-1.3, 1.3].forEach(d => { K.buro(9.77, 16.68 + d, P, { w: .52, d: .46, z: .36, h: .16, lampara: false }); K.colgante(9.5, 16.68 + d + (d < 0 ? -.05 : .05), { z: 1.02, techo: 2.42, r: .068 }); });
  K.muroTV(5.85, 16.68, O, { w: 2.4, d: .25, tv: 1.65, z: 1.24, panel: 'travertino', alto: 2.416, n: 4 }); K.tapete(8.2, 16.68, 2.5, 2.9);
  en(5.85, 16.68, O, () => { K.ramas(-.98, .13, .5005, 1.1, { tipo: 'pampa', m: 'terracotaC' }); K.libros(-.62, .13, .5005, ['lomo0', 'lomo6'], .05); K.lomos(.7, 1.05, .2, .5005, { h: .22, d: .14, sem: 35 }); K.vela(.52, .13, .5005, .1, .034); });
  K.banca(7.7, 16.68, P, { w: 1.5, d: .42, alto: .44, m: 'roble', luz: false, cojin: 'cuero' }); en(7.7, 16.68, P, () => K.manta(-.45, .21, .5, .42, .34, 'crudo', .05)); [-1.3, 1.3].forEach((d, i) => en(9.77, 16.68 + d, P, () => { K.libros(.04, .26, .5205, i ? ['lomo2', 'lomo3'] : ['lomo5', 'lomo1'], .1); if (i) K.taza(-.17, .3, .5205, 'crudoCeramica', 1); else K.plantita(-.17, .22, .5205, .7, 'suculenta'); }));
  K.obra(9.77, 16.18, P, .8, .56, 1.68, 'costa', 'roble'); K.obra(9.77, 17.18, P, .8, .56, 1.68, 'cerros', 'roble'); K.planta(6.12, 18.2, .85, { r: .17, h: .34, sem: 13 });
  K.cajillo(5.865, 13.87, 9.755, 18.612, H2, 'NSOE', .3); K.cortinas(7.79, 18.612, PI, 3.62, 2.415, .46); K.rejilla(7.0, 14.6, 1.6, 0, H2); spots([[7.2, 15.2], [7.2, 17.8]]);

  /* ---------- vestidor principal: escuadra de roble ---------- */
  K.closet(12.39, 14.69, P, { w: 1.56, h: H2 - .004, d: .6, n: 3, m: 'robleV', abierto: [0, 1] }); K.closet(11.305, 16.08, PI, { w: .966, h: H2 - .004, d: .6, n: 2, m: 'robleV' }); en(12.09, 15.775, 0, () => K.macizo(-.28, -.28, .28, .28));
  K.espejo(11.2, 13.9, 0, .8, .12, 2.1); spots([[10.85, 14.75]]);

  /* ---------- baño principal: tarima de caliza con tina exenta y regadera abierta tras un muro de travertino ---------- */
  K.lavabo(11.56, 16.2, 0, { w: 1.62, d: .5, n: 2 }); K.espejo(11.56, 16.2, 0, 1.56, 1.04, 2.04); K.wc(12.39, 17.52, P); en(11.56, 16.2, 0, () => { K.jabonera(-.04, .12, .8605); K.ramas(.72, .14, .8605, .75, { tipo: 'eucalipto', m: 'terracotaC' }); K.vela(-.72, .14, .8605, .1, .034); }); K.tapeteBano(11.1, 17.75, .9, .5, 'arena');
  en(11.14, 19.015, 0, () => { caja('caliza', -1.248, -.815, 1.248, .814, .004, .15, .004); K.tira(-1.2, -.8165, 1.2, -.8155, .018, .024); });
  en(11.92, 18.25, 0, () => { caja('travertino', -.42, -.045, .468, .045, .1505, H2 - .002, .002); });
  K.nivel(F1 + .15, grupo); { const h = H2 - .15;
    K.revestir(12.39, 19.057, P, -.76, .759, 0, h - .002, { nx: 1 }); K.lluvia(12.376, 19.057, P); K.botes(12.376, 18.6, P, 1.05, .002); en(11.02, 19.45, 0, () => { bloqueB(K); });
    K.forro(11.14, 19.83, PI, -1.234, 1.164, 0, h - .002, [-.75, .65, 1.25, 2.05]); en(9.89, 19.015, O, () => caja('travertino', -.8, .001, .815, .085, 0, h - .002, .002));   // el muro del fondo sale 7 cm a media tina: la placa lo empareja
    K.tina(10.34, 19.06, O, { w: 1.46, d: .69, h: .56, llave: false }); en(9.975, 19.06, O, () => { caja('bronce', -.1, 0, .1, .006, .78, .85, .002); K.tubo('bronce', [[.045, .006, .815], [.045, .19, .815], [.045, .215, .79]], .0125, 16, 12); K.barra('bronce', [-.05, .006, .815], [-.05, .05, .815], .018, 24); K.barra('bronce', [-.05, .046, .815], [-.05, .05, .87], .005, 8); }); }
  K.nivel(F1, grupo); spots([[10.8, 17.3], [10.4, 19.0], [11.95, 19.05]]);

  /* ---------- balcón ---------- */
  en(6.13, 19.6, 0, () => K.maceta(0, 0, .25, .46)); K.agave(6.13, 19.6, .82, .4); [8.35, 9.4].forEach(x => K.sillon(x, 19.38, 0, { w: .66, d: .64, tela: 'arena' })); K.mesita(8.875, 19.42, { r: .18, alto: .44 }); en(8.875, 19.42, 0, () => { K.taza(.05, .03, .4405, 'terracotaC', 1); K.plantita(-.06, -.04, .4405, .7, 'suculenta'); });

  /* ---------- recámara 3 y salita ---------- */
  K.cabecera(12.39, 5.75, P, { x0: -1.42, x1: 1.42, h: 1.02, n: 4, m: 'arena' }); K.camaLino(12.39, 5.75, P, { w: 1.52, l: 1.95, edredon: 'gris', cojin: 'olivo', sem: 8 });
  [-1.12, 1.12].forEach(d => K.buro(12.39, 5.75 + d, P, { w: .5, d: .46, z: .36, h: .16, lampara: true })); K.cuadro(12.39, 5.75, P, 1.5, .8, 1.62, lienzo(C, 2));
  K.muroTV(7.635, 5.75, O, { w: 2.0, d: .28, tv: 1.45, z: 1.22, panel: 'robleV', n: 3 }); K.tapete(10.95, 5.75, 2.1, 2.5, 'tapeteCrudo');
  K.banca(10.36, 5.75, P, { w: 1.25, d: .4, alto: .44, m: 'roble', luz: false, cojin: 'olivo' }); en(7.635, 5.75, O, () => { K.lomos(-.92, -.6, .24, .5005, { h: .22, sem: 37 }); K.ramas(.8, .14, .5005, .95, { tipo: 'olivo', m: 'crudoCeramica' }); K.figura(.56, .15, .5005, 'turquesa', 'blanco', 1.2); });
  K.closet(10.58, 8.17, PI, { w: 3.616, h: H2 - .004, d: .6, n: 8, m: 'laca' }); K.rejilla(10.45, 4.35, 1.4, 0, H2); spots([[8.9, 4.4], [8.9, 6.9], [11.0, 7.0]]);
  K.sillon(9.0, 2.42, 0, { w: .8, d: .78, tela: 'crudo' }); K.mesita(9.72, 2.35, { r: .22, alto: .44 }); en(9.72, 2.35, 0, () => { K.libros(0, 0, .4405, ['lomo5', 'lomo4'], .2); K.taza(0, .0, .491, 'ceramica', 2); }); en(9.0, 2.42, 0, () => decor(() => K.pluma('terracota', 0, -.12, .43, .42, .36, .14, .3, 0, 4))); K.tapete(9.2, 2.75, 1.7, 1.5, 'tapeteGris'); K.planta(7.9, 4.2, .85, { r: .17, h: .34, sem: 15 }); K.colgante(9.72, 2.35, { z: 1.32 }); K.cortinas(7.637, 2.8, O, 1.66, H2 - .005, .28); spots([[9.3, 2.9]]);

  /* ---------- vestidor 3 ---------- */
  K.closet(12.39, 2.715, P, { w: 1.706, h: H2 - .004, d: .6, n: 4, m: 'laca', abierto: [1, 2] }); K.espejo(11.0, 1.86, 0, .8, .12, 2.1); spots([[11.05, 2.75]]);

  /* ---------- baño de la recámara 3 ---------- */
  K.regadera({ x0: 10.44, y0: .1, x1: 12.39, y1: 1.74, muro: 'E', muros: 'NSE', vidrios: [[10.44, .9, 10.44, 1.728]], alto: H2 });
  K.revestir(9.512, 1.74, PI, -.941, .941, 0, H2 - .002, { nx: 1 }); K.lavabo(9.08, 1.726, PI, { w: .9, d: .46 }); K.espejo(9.08, 1.726, PI, .84, 1.02, 2.02); K.wc(9.92, 1.726, PI); en(9.08, 1.726, PI, () => { K.jabonera(-.38, .1, .8605, 'negro'); K.plantita(.37, .12, .8605, .8, 'helecho'); }); K.tapeteBano(9.95, .72, .5, .8, 'olivo'); K.botes(11.4, 1.74, PI, 1.15); spots([[8.9, .85], [11.4, .9]]);
}

// banquito de roble junto a la tina, con toalla, vela y planta
const bloqueB = K => { K.disco('roble', 0, 0, .4, .43, .17, .17, 40); [0, 1, 2].forEach(i => { const a = i * 2.094 + .5; K.barra('roble', [Math.cos(a) * .15, Math.sin(a) * .15, 0], [Math.cos(a) * .11, Math.sin(a) * .11, .4], .013, 10); }); K.toallas(-.0, -.03, .4305, 2, 'terracota', .24, .2); K.vela(.02, .12, .4305, .08, .03); };

// lienzos abstractos de dos o tres masas quietas, con textura de pigmento a la cal
function lienzo(C, k) { const R = C.kRng(1900 + k * 23), W = k === 1 ? 600 : 960, H = k === 1 ? 812 : 512; return C.ctex(W, H, (g, w, h) => { const f = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? g.bezierCurveTo(...p.map((v, q) => v * (q % 2 ? h : w))) : g.lineTo(p[0] * w, p[1] * h)) : g.moveTo(p[0] * w, p[1] * h)); g.closePath(); g.fill(); };
  if (k === 1) { f('#e0d8c9', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#b9a88f', [[.14, 1], [.14, .52], [.14, .3, .3, .2, .5, .2], [.7, .2, .86, .3, .86, .52], [.86, 1]]); f('#efe8db', [[.3, 1], [.3, .62], [.3, .48, .38, .4, .5, .4], [.62, .4, .7, .48, .7, .62], [.7, 1]]); }
  else { f('#dfd8ca', [[0, 0], [1, 0], [1, 1], [0, 1]]); f('#a9ab98', [[0, .62], [.2, .42, .34, .44, .52, .6], [.7, .74, .86, .66, 1, .56], [1, 1], [0, 1]]); f('#6f735c', [[0, .84], [.24, .72, .44, .78, .6, .86], [.76, .94, .88, .88, 1, .82], [1, 1], [0, 1]]); f('#c9b79c', [[.68, .3], [.68, .18, .82, .18, .82, .3], [.82, .42, .68, .42, .68, .3]]); }
  for (let i = 0; i < 4600; i++) { const a = R() * w, b = R() * h, L = 14 + R() * 60; g.strokeStyle = R() < .5 ? `rgba(255,250,238,${.035 * R()})` : `rgba(60,44,30,${.04 * R()})`; g.lineWidth = 1 + R() * 5; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + L * .5, b + (R() - .5) * 8, a + L, b + (R() - .5) * 6); g.stroke(); } }); }
