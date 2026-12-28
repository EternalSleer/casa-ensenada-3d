/* La persona de la caminata en tercera persona: 1.66 m, complexión delgada, con las articulaciones que hacen falta para caminar.
   Mira hacia +z; la raíz está entre los pies. Un solo material con el color en los vértices. */
export const ESTATURA = 1.66;
export function crearPersona({ THREE: T, mergeGeometries, M }) {
  const PIEL = 0xc08a68, PELO = 0x1d1714, PLAYERA = 0x7d868c, CUELLO = 0x6b747a, MEZCLA = 0x2f3b52, SUELA = 0xe9e7e2, TENIS = 0xf4f2ee, OJO = 0x15110f, LABIO = 0xa5684f;
  const m = M({ vertexColors: true, roughness: .82 }), col = new T.Color();
  const tinta = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); col.setHex(c); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
  // piel de anillos elípticos [y, ancho/2, fondo/2, x, z], cerrada en las puntas; e < 1 los hace más cuadrados
  const funda = (an, c, e = 1, N = 22) => {
    const L = [[an[0][0], .0005, .0005, an[0][3], an[0][4]], ...an, [an.at(-1)[0], .0005, .0005, an.at(-1)[3], an.at(-1)[4]]], p = [], uv = [], id = [];
    L.forEach(([y, a, b, x = 0, z = 0], j) => { for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, s = Math.sin(t), k = Math.cos(t); p.push(x + a * Math.sign(s) * Math.abs(s) ** e, y, z + b * Math.sign(k) * Math.abs(k) ** e); uv.push(i / N, j / L.length); } });
    for (let j = 0; j + 1 < L.length; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; id.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(L[0][0] < L.at(-1)[0] ? id : id.reverse()); g.computeVertexNormals();
    const n = g.attributes.normal; for (let j = 0; j < L.length; j++) { const a = j * (N + 1), b = a + N, v = [0, 1, 2].map(q => n.getComponent(a, q) + n.getComponent(b, q)), h = Math.hypot(...v) || 1; [a, b].forEach(r => n.setXYZ(r, v[0] / h, v[1] / h, v[2] / h)); }
    return tinta(g, c);
  };
  const bola = (x, y, z, a, b, c, k, s = 18) => tinta(new T.SphereGeometry(1, s, Math.round(s * .7)).scale(a, b, c).translate(x, y, z), k);
  const pieza = (padre, x, y, z, l) => { const j = new T.Group(); j.position.set(x, y, z); const q = new T.Mesh(mergeGeometries(l), m); q.userData.persona = q.userData.noEdge = true; q.receiveShadow = true; q.raycast = () => {}; j.add(q); padre.add(j); return j; };
  const raiz = new T.Group(), cuerpo = new T.Group(); raiz.add(cuerpo); raiz.userData.persona = true;
  const CAD = .85, MUS = .40, PAN = .375;   // cadera, muslo y pantorrilla; el tobillo queda a .075
  pieza(cuerpo, 0, CAD, 0, [funda([[-.085, .125, .088], [-.05, .152, .101], [.02, .157, .104], [.09, .143, .096], [.13, .138, .092]], MEZCLA, .92)]);
  const torso = pieza(cuerpo, 0, CAD + .07, 0, [
    funda([[-.045, .162, .110], [.02, .157, .106], [.10, .150, .100], [.20, .158, .106], [.30, .170, .112], [.355, .178, .106], [.395, .176, .094], [.425, .155, .084], [.452, .115, .074], [.476, .066, .060]], PLAYERA, .9),
    funda([[.462, .064, .059], [.482, .057, .055]], CUELLO), funda([[.45, .054, .052], [.50, .047, .050, 0, .003], [.57, .049, .054, 0, .008]], PIEL)]);
  // cabello corto: la misma forma de la cabeza, crecida solo donde hay pelo; la línea baja a la nuca, rodea la oreja y sube a la frente
  const CAB = [[-.02, .030, .034, .040], [0, .045, .056, .026], [.03, .060, .078, .012], [.07, .069, .090, .004], [.11, .073, .095, 0], [.15, .072, .094, -.002], [.18, .061, .081, -.004], [.196, .036, .050, -.004], [.201, .001, .001, -.004]];
  const pelo = () => { const N = 48, R = 44, p = [], uv = [], id = [], en = y => { let i = 0; while (i < CAB.length - 2 && CAB[i + 1][0] < y) i++; const a = CAB[i], b = CAB[i + 1], k = (y - a[0]) / (b[0] - a[0]); return a.map((v, q) => v + (b[q] - v) * k); };
    for (let j = 0; j <= R; j++) { const y = .012 + .189 * Math.sin(j / R * Math.PI / 2), [, a, b, z] = en(y); for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, s = Math.sin(t), k = Math.cos(t), at = Math.max(0, -k), fr = Math.max(0, k);
      const linea = .112 - .088 * at ** .8 + .044 * Math.min(1, fr * 1.7) + .005 * Math.sin(t * 9) * fr, w = Math.max(0, Math.min(1, (y - linea) / .022)), h = -.006 + w * (.0125 + .006 * fr * (y / .2) + .0014 * Math.sin(t * 23 + y * 160) + .0012 * Math.sin(t * 37 - y * 90));
      p.push((a + h) * s, y + w * .008 * (y / .2), z + (b + h) * k); uv.push(i / N, j / R); } }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; id.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return tinta(g, PELO); };
  const cabeza = pieza(torso, 0, .54, .012, [
    funda([[-.02, .030, .034, 0, .040], [.0, .045, .056, 0, .026], [.03, .060, .078, 0, .012], [.07, .069, .090, 0, .004], [.11, .073, .095, 0, 0], [.15, .072, .094, 0, -.002], [.18, .061, .081, 0, -.004], [.196, .036, .050, 0, -.004]], PIEL, 1, 30),
    pelo(),
    ...[-1, 1].flatMap(s => [bola(s * .073, .085, -.004, .010, .027, .017, PIEL, 12), bola(s * .027, .096, .085, .0095, .0062, .006, OJO, 10), bola(s * .028, .114, .086, .017, .0036, .007, PELO, 10)]),
    bola(0, .075, .090, .0085, .019, .011, PIEL, 12), bola(0, .030, .080, .021, .0052, .007, LABIO, 12)]);
  const brazo = s => { const h = pieza(torso, s * .166, .372, 0, [funda([[.040, .018, .030, -s * .020], [.030, .034, .044, -s * .012], [.008, .046, .050, -s * .003], [-.04, .049, .051], [-.12, .047, .049], [-.185, .047, .049]], PLAYERA), funda([[-.17, .037, .038], [-.22, .035, .036], [-.28, .032, .034]], PIEL)]);
    const c = pieza(h, 0, -.268, 0, [funda([[.012, .031, .033], [-.05, .034, .035], [-.14, .028, .028], [-.225, .021, .024], [-.24, .021, .026]], PIEL), funda([[-.232, .019, .027], [-.265, .018, .038], [-.305, .017, .040], [-.35, .014, .034], [-.392, .009, .020]], PIEL), funda([[-.25, .011, .012, 0, .030], [-.29, .011, .012, 0, .046], [-.325, .008, .009, 0, .052]], PIEL, 1, 10), ...(s > 0 ? [funda([[-.205, .0265, .029], [-.224, .0265, .029]], OJO)] : [])]); return [h, c]; };
  const pierna = s => { const h = pieza(cuerpo, s * .082, CAD, 0, [funda([[.02, .070, .082], [-.05, .080, .090], [-.16, .073, .083], [-.30, .061, .068], [-.40, .056, .062]], MEZCLA)]);
    const r = pieza(h, 0, -MUS, 0, [funda([[.035, .054, .059], [-.03, .056, .061], [-.10, .056, .062, 0, -.004], [-.22, .050, .055], [-.335, .048, .055], [-.352, .049, .056]], MEZCLA)]);
    const t = pieza(r, 0, -PAN, 0, [funda([[.045, .036, .042], [.0, .037, .048, 0, .004], [-.02, .040, .070, 0, .022]], TENIS), funda([[-.050, .043, .124, 0, .050], [-.030, .044, .124, 0, .050], [-.012, .041, .108, 0, .040], [.008, .036, .070, 0, .018]], TENIS, .85), funda([[-.075, .045, .130, 0, .050], [-.050, .046, .131, 0, .050]], SUELA, .85)]); return [h, r, t]; };
  const B = [brazo(1), brazo(-1)], P = [pierna(1), pierna(-1)];
  // sombra de contacto: el sol y los mapas de luz no saben de alguien que se mueve
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const g = cv.getContext('2d'), d = g.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,.62)'); d.addColorStop(.45, 'rgba(0,0,0,.30)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }
  const sombra = new T.Mesh(new T.PlaneGeometry(.80, .66).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false })); sombra.position.y = .034; sombra.renderOrder = 5; sombra.raycast = () => {}; sombra.userData.persona = sombra.userData.noEdge = true; raiz.add(sombra);
  let fase = 0, amp = 0, t = 0;
  // vel: metros por segundo. Un ciclo (dos pasos) mide 1.30 m caminando y se alarga al correr
  const anima = (dt, vel) => {
    t += dt; amp += (Math.min(1.35, vel / 1.35) - amp) * (1 - Math.exp(-dt * 9)); fase += vel * dt / (1.30 + .45 * Math.max(0, vel - 1.4)) * 2 * Math.PI; const corre = Math.max(0, Math.min(1, (vel - 1.7) / .8)), pasos = [];
    P.forEach(([h, r, f], i) => { const q = fase + i * Math.PI, a = amp * .43 * Math.sin(q) + amp * .05, k = amp * (.10 + (.85 + .5 * corre) * Math.max(0, Math.cos(q)) ** 1.3); h.rotation.x = -a; r.rotation.x = k; f.rotation.x = (a - k) * .72 - amp * .22 * Math.max(0, -Math.sin(q)) * Math.max(0, -Math.cos(q)); pasos.push(MUS * Math.cos(a) + PAN * Math.cos(k - a)); });
    B.forEach(([h, c], i) => { const q = fase + i * Math.PI; h.rotation.x = amp * .40 * Math.sin(q); h.rotation.z = (i ? -1 : 1) * (.085 + .012 * Math.sin(t * 1.5)); c.rotation.x = -(.16 + amp * (.18 + .9 * corre) + amp * .16 * Math.max(0, -Math.sin(q))); });
    cuerpo.position.y = Math.max(...pasos) - MUS - PAN; torso.rotation.set(.02 + amp * .035 + corre * .07, -amp * .09 * Math.sin(fase), 0); cabeza.rotation.set(-amp * .03, amp * .08 * Math.sin(fase), 0); torso.scale.z = 1 + .008 * Math.sin(t * 1.5);
  };
  anima(0, 0); return { raiz, anima, sombra };
}
