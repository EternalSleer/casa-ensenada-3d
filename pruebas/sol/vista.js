/* Estudio solar dentro del visor: panel, sol real sobre la luz de siempre, cámara que gira alrededor de la casa, trayectoria, brújula y mapa de calor.
   Los números los hace analisis.js; aquí solo se piden y se pintan. index.html llama: mira (luz del cuadro), camara, encima (capa sobre la imagen), paso. */
import { Estudio, celdas, mundo, azimutDe, rumbo, sol, aUTC, dia, estaciones, SITIO, horizonte, CX, CZ, ALBEDO, PASO } from './analisis.js';
import { VECINOS } from './sitio.js';

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], EST = ['Primavera', 'Verano', 'Otoño', 'Invierno'], EST_M = [[2, 3, 4], [5, 6, 7], [8, 9, 10], [11, 0, 1]];
const QUE = ['Equinoccio de primavera', 'Solsticio de verano', 'Equinoccio de otoño', 'Solsticio de invierno'];
const hora = m => { if (m === null) return '—'; const t = ((Math.round(m) % 1440) + 1440) % 1440; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }, dur = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const PALETA = [[0, 0x2b4ea8], [.22, 0x4f9bd6], [.45, 0xf6e27a], [.7, 0xf39a35], [1, 0xc9261b]];
const lerp = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), $ = s => document.querySelector(s);

export function crearSol(ctx) {
  const { THREE: T, scene, renderer, camera, LOOKS, LK_KEYS, LK_COLS, mkLook, MOBILE, LZ } = ctx, E = new Estudio(), hoy = new Date();
  const S = { on: false, f: { a: hoy.getFullYear(), m: hoy.getMonth() + 1, d: hoy.getDate() }, min: 12 * 60, vel: 0, rapidez: 1, s: null, D: null, sombras: true, tray: true, brujula: true, mapa: null, luces: true, T: { tipo: 'sol', ext: true, lv: 0, i: 0, fund: 0, u0: 0, u1: 1 }, vecinos: VECINOS.map(v => ({ ...v })) };
  let sucia = true, listo = null, sup = [], turno = 0, ult = null;

  /* ---------- sol y luz ---------- */
  const EQ = LOOKS && { alto: mkLook(LOOKS.mediodia), bajo: mkLook(LOOKS.dorada), noche: mkLook({ ...LOOKS.noche, zen: 0x565c68, fog: 0x7d7f86, fogS: 0x8a8580 }) };
  /* cuánta luz da cada cosa, en la misma escala (5 = 127 500 lux de sol fuera de la atmósfera, IES): sol según el espesor de aire, cielo despejado
     según la altura del sol, crepúsculo y, de noche, el resplandor de la ciudad. LUCES lleva los cuartos a unos 150 lux de noche */
  const LUX = 5 / 127500, LUCES = .011, luz = { sol: 0, dir: [0, 1, 0], cielo: 0, luces: 0, noche: 0, nivel: 1, encendidas: true };
  const cieloLux = e => e >= 0 ? 800 + 15500 * Math.sqrt(Math.sin(e * Math.PI / 180)) : Math.max(5, 800 * 10 ** (.09 * e - .052 * e * e));
  function calcula() {
    S.s = sol(aUTC(S.f, S.min, SITIO.zona), SITIO.lat, SITIO.lon); S.tapado = S.s.el <= horizonte(S.s.az); S.v = new T.Vector3(...mundo(S.s.az, S.s.el, E.azJ)); renderer.shadowMap.needsUpdate = true;
    pintaSol(); lee();
  }
  function mira(L) {   // sustituye la hora de catálogo por el sol de esa fecha: dirección exacta; color y cielo, mezcla de las horas que ya existen
    const e = S.s.el, k = cl((e - 9) / 28), n = cl(-e / 8), { alto, bajo, noche } = EQ; ctx.stepExtra && ctx.stepExtra();
    LK_KEYS.forEach(q => { L[q] = lerp(lerp(bajo[q], alto[q], k), noche[q], n); }); LK_COLS.forEach(q => { L[q].copy(bajo[q]).lerp(alto[q], k).lerp(noche[q], n); });
    L.az = Math.atan2(S.v.z, S.v.x) * 180 / Math.PI; L.el = e; const am = 1 / Math.max(.03, Math.sin(Math.max(e, .5) * Math.PI / 180) + .0506 * (Math.max(e, .5) + 6.08) ** -1.6364);
    L.sun = S.tapado ? 0 : 5.0 * .72 ** (am ** .678) * cl(e / 1.5);   // atenuación de cielo despejado según el espesor de aire
    const E = cieloLux(e) * LUX; Object.assign(luz, { sol: L.sun, dir: [S.v.x, S.v.y, S.v.z], cielo: E, luces: S.luces ? LUCES : 0, noche: n, nivel: E / .63, encendidas: S.luces });
    L.hemi = .85 * E; L.env = .25 * E; if (!S.luces) L.lamps = .35; ['fog', 'fogS', 'zen'].forEach(q => L[q].multiplyScalar(luz.nivel));
  }

  /* ---------- cámara ---------- */
  const C = { az: -.62, el: .5, r: 58, y: 3.4, x: 0, z: 0, d: null }, meta = { ...C };
  function camara() {
    for (const k of ['az', 'el', 'r', 'x', 'y', 'z']) C[k] += (meta[k] - C[k]) * (typeof window.__forceP === 'number' ? 1 : .16);
    const an = camera.aspect < .8, r = C.r * (an ? 1.5 : 1), ph = C.el, x = C.x + r * Math.cos(ph) * Math.sin(-C.az), y = C.y + r * Math.sin(ph), z = C.z + r * Math.cos(ph) * Math.cos(C.az);
    camera.position.set(x, Math.max(.4, y), z); camera.up.set(0, 1, 0); camera.near = .5; camera.fov = an ? 42 : 34; camera.lookAt(C.x, C.y, C.z); camera.updateProjectionMatrix();
    const abre = document.documentElement.classList.contains('sol-min') ? 0 : 1; if (an) camera.projectionMatrix.elements[9] = -.34 * abre; else if (innerWidth > 900) camera.projectionMatrix.elements[8] = 350 / innerWidth * abre; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); return camera.position;
  }
  const VISTAS = { calle: [0, .16], jardin: [Math.PI, .3], cochera: [-Math.PI / 2, .3], pasillo: [Math.PI / 2, .3], arriba: [0, 1.5] };
  const hacia = (az, el) => { meta.az = C.az + Math.atan2(Math.sin(az - C.az), Math.cos(az - C.az)); meta.el = el; meta.r = 58; };
  { const dedos = new Map(); let sep = 0, tap = null; const mio = e => S.on && !ctx.libre() && !(e.target.closest && e.target.closest('#solar,#dock,#top,.brand,#indice,#ficha'));
    addEventListener('pointerdown', e => { if (!mio(e)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); sep = 0; tap = [e.clientX, e.clientY]; });
    addEventListener('pointermove', e => { if (!S.on || ctx.libre()) return; const p = dedos.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && mio(e)) lupa(e.clientX, e.clientY); return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 6) tap = null;
      if (dedos.size === 1) { meta.az += dx * .006; meta.el = cl(meta.el + dy * .005, .04, 1.52); } else { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (sep) meta.r = cl(meta.r * sep / d, 9, 110); sep = d; } });
    const fin = e => { if (dedos.delete(e.pointerId)) { sep = 0; if (tap && e.type === 'pointerup') lupa(e.clientX, e.clientY); } }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
    addEventListener('wheel', e => { if (!S.on || ctx.libre()) return; if (e.target.closest && e.target.closest('#solar,#indice,#ficha')) return; e.preventDefault(); meta.r = cl(meta.r * Math.exp(e.deltaY * .0011), 9, 110); }, { passive: false });
    addEventListener('touchmove', e => { if (S.on && !(e.target.closest && e.target.closest('#solar,#indice,#ficha')) && e.cancelable) e.preventDefault(); }, { passive: false }); }

  /* ---------- capa: se dibuja encima de la imagen ya revelada, con la profundidad del modelo, para que los colores sean los de la leyenda ---------- */
  const capa = new T.Scene(), R = 15.5, ciego = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }), plano = (c, o = 1) => new T.MeshBasicMaterial({ color: c, toneMapped: false, transparent: o < 1, opacity: o, depthWrite: o === 1 });
  const gTray = new T.Group(), gBru = new T.Group(), gMapa = new T.Group(); capa.add(gTray, gBru, gMapa);
  const bola = new T.Mesh(new T.SphereGeometry(.55, 24, 16), plano(0xffb000)), rayo = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffb000, toneMapped: false })); bola.frustumCulled = rayo.frustumCulled = false; gTray.add(bola, rayo);
  const letra = (t, col, alto = 1.1) => { const c = document.createElement('canvas'), g = c.getContext('2d'), f = '600 64px "Geist Mono",monospace'; g.font = f; c.width = Math.ceil(g.measureText(t).width) + 28; c.height = 84; g.font = f; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(t, 14, 44); g.fillStyle = col; g.fillText(t, 14, 44);
    const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: x, toneMapped: false, depthTest: false })); s.scale.set(alto * c.width / c.height, alto, 1); return s; };
  const vacia = g => { [...g.children].forEach(o => { if (o === bola || o === rayo) return; o.removeFromParent(); o.geometry && !o.isSprite && o.geometry.dispose(); o.material.map && o.material.map.dispose(); o.material.dispose(); }); };
  function arco(f, col, gr, horas) {
    const p = []; for (let t = 0; t <= 1440; t += 6) { const s = sol(aUTC(f, t, SITIO.zona), SITIO.lat, SITIO.lon); if (s.el > -.3) p.push(new T.Vector3(...mundo(s.az, Math.max(0, s.el), E.azJ)).multiplyScalar(R)); }
    if (p.length < 3) return; const me = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 90, gr, 6), plano(col)); gTray.add(me);
    if (horas) for (let h = 1; h < 24; h++) { const s = sol(aUTC(f, h * 60, SITIO.zona), SITIO.lat, SITIO.lon); if (s.el < 1) continue; const q = new T.Vector3(...mundo(s.az, s.el, E.azJ)).multiplyScalar(R), b = new T.Mesh(new T.SphereGeometry(.14, 10, 8), plano(0x8a3d00)); b.position.copy(q); gTray.add(b); if (h % 3 === 0) { const l = letra(h + ':00', '#8a3d00', .8); l.position.copy(q).multiplyScalar(1.07); gTray.add(l); } }
  }
  function trayectoria() { vacia(gTray); const [mar, jun, , dic] = EF; arco(jun, 0xd2452b, .035); arco(mar, 0x7a7a72, .035); arco(dic, 0x2f6fc0, .035); arco(S.f, 0xff9a00, .085, true);
    [[jun, 'JUN', '#b0321b'], [mar, 'MAR · SEP', '#55554f'], [dic, 'DIC', '#23589c']].forEach(([f, t, c]) => { const D = dia(f, SITIO.lat, SITIO.lon, SITIO.zona), s = sol(aUTC(f, D.sale + 25, SITIO.zona), SITIO.lat, SITIO.lon), l = letra(t, c, .72); l.position.set(...mundo(s.az, s.el, E.azJ)).multiplyScalar(R * 1.08); gTray.add(l); }); }
  function brujula() { vacia(gBru); const a = new T.Mesh(new T.RingGeometry(R - .05, R + .05, 120), plano(0x1d1d1f)); a.rotation.x = -Math.PI / 2; a.position.y = .06; gBru.add(a);
    const g = []; for (let d = 0; d < 360; d += 10) { const [x, , z] = mundo(d, 0, E.azJ), l = d % 90 ? (d % 30 ? .35 : .7) : 1.1; g.push(x * R, .06, z * R, x * (R - l), .06, z * (R - l)); }
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(g, 3)); gBru.add(new T.LineSegments(b, new T.LineBasicMaterial({ color: 0x1d1d1f, toneMapped: false })));
    [['N', 0], ['E', 90], ['S', 180], ['O', 270]].forEach(([t, d]) => { const l = letra(t, d ? '#1d1d1f' : '#d03a08', 1.7); l.position.set(...mundo(d, 0, E.azJ)).multiplyScalar(R + 1.3); l.position.y = .8; gBru.add(l); }); }
  function pintaSol() { bola.position.copy(S.v).multiplyScalar(R); bola.visible = S.s.el > -1; rayo.visible = S.s.el > 0; rayo.geometry.setFromPoints([bola.position, new T.Vector3(0, 0, 0)]); bola.material.color.set(S.tapado ? 0x9a8f80 : 0xffb000); }
  let prof = null;
  function encima() {
    if (!S.on) return; gTray.visible = S.tray && !ctx.libre(); gBru.visible = S.brujula && !ctx.libre(); gMapa.visible = !!S.mapa; if (!gTray.visible && !gBru.visible && !gMapa.visible) return;
    if (!prof) { prof = []; scene.traverse(o => { const m = o.material; if (!m) return; if (!o.isMesh || (!m.isMeshStandardMaterial) || m.transparent || m.alphaTest > 0 || o.isInstancedMesh || o.frustumCulled === false && !o.userData.vecino) prof.push(o); }); }
    const v = prof.map(o => o.layers.mask), bg = scene.background, sm = renderer.shadowMap.needsUpdate, cd = camera.far; prof.forEach(o => { o.layers.mask = 0; });
    renderer.setRenderTarget(null); renderer.autoClear = false; renderer.shadowMap.needsUpdate = false; scene.background = null; scene.overrideMaterial = ciego; renderer.clearDepth(); renderer.render(scene, camera);
    scene.overrideMaterial = null; scene.background = bg; prof.forEach((o, i) => { o.layers.mask = v[i]; }); renderer.render(capa, camera); renderer.autoClear = true; renderer.shadowMap.needsUpdate = sm; camera.far = cd;
  }

  /* ---------- geometría para el cálculo: la misma del visor ---------- */
  const gVec = new T.Group(); scene.add(gVec); const mVec = new T.MeshStandardMaterial({ color: 0xb9b4a8, roughness: 1 }); if (LZ) LZ.parche(mVec);
  function vecinos() { [...gVec.children].forEach(o => { o.removeFromParent(); o.geometry.dispose(); }); S.vecinos.forEach(({ r, h }) => { if (!h) return; const m = new T.Mesh(new T.BoxGeometry(r[2] - r[0], h, r[3] - r[1]), mVec); m.position.set((r[0] + r[2]) / 2 - CX, h / 2, (r[1] + r[3]) / 2 - CZ); m.castShadow = m.receiveShadow = m.userData.vecino = true; gVec.add(m); }); gVec.visible = S.on; prof = null; renderer.shadowMap.needsUpdate = true; }
  function recoge() {
    const { up1, up2, perg, up3, paIn, furn, paFurn, tFurn } = ctx.grupos, a1 = up1.position.y, a2 = up2.position.y; up1.position.y = up2.position.y = 0; scene.updateMatrixWorld(true);
    const tapan = [], caras = [], v = new T.Vector3(), deMueble = o => { for (let q = o; q; q = q.parent) if (q === furn || q === paFurn || q === tFurn || q === paIn) return true; return false; };
    let sinHojas = 0; const casa = (x, h, y) => (h < 2.75 ? (x > 1.6 && x < 12.35 && y > 4.4 && y < 13.7) || (x > 1.6 && x < 5.7 && y < 17.2 && y > 4.4) || (x > 9.2 && y > .15 && y < 4.4 && x < 12.35) : h < 5.45 ? (x > 1.6 && x < 12.35 && y > 3.8 && y < 18.05) || (x > 5.95 && x < 12.35 && y > 3.8 && y < 19.8) || (x > 7.75 && x < 12.35 && y > .15 && y < 4) : false);
    scene.traverse(o => {
      const m = o.material, g = o.geometry; if (!o.isMesh || Array.isArray(m) || !m.isMeshStandardMaterial || !g.attributes.position || !g.attributes.position.array) return;
      for (let q = o; q; q = q.parent) if (q === ctx.fondo || q === gVec || q.userData.persona || q === ctx.persona) return;
      if (o.isInstancedMesh || o.userData.silueta) return; const mueble = deMueble(o), vidrio = m === ctx.vidrio || (m.transparent && !mueble);
      if (!mueble) caras.push({ pos: g.attributes.position.array, ind: g.index && g.index.array, mat: o.matrixWorld.elements.slice(), vidrio });
      if (m.transparent || !(o.castShadow || o.userData.conSilueta)) return; if (m.alphaTest > 0) sinHojas++;
      const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, w = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(w, i * 3);
      for (let i = 0; i + 2 < n; i += 3) { const q = [0, 1, 2].map(k => (ix ? ix.getX(i + k) : i + k) * 3); if (mueble && q.every(k => casa(w[k] + CX, w[k + 1], w[k + 2] + CZ))) continue;   // lo que está dentro de la casa no le da sombra a nada de afuera
        for (const k of q) tapan.push(w[k], w[k + 1], w[k + 2]); }
    });
    gVec.updateMatrixWorld(true); gVec.children.forEach(o => { const p = o.geometry.attributes.position, ix = o.geometry.index; for (let i = 0; i < ix.count; i++) { v.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld); tapan.push(v.x, v.y, v.z); } });
    up1.position.y = a1; up2.position.y = a2; scene.updateMatrixWorld(true); return { tapan: new Float32Array(tapan), caras, sinHojas };
  }
  const zona = (l, x, y) => ctx.ZONES[ctx.zonaDe(l, x, y)].name.split('·')[0].replace(/ para \d+/, '').trim().toLowerCase();
  async function prepara() {
    if (listo && !sucia) return listo; sucia = false; return listo = (async () => { estado('Midiendo la casa…'); await new Promise(r => setTimeout(r, 30)); const g = recoge(), c = celdas(g.caras, MOBILE ? .5 : .25, zona); await E.geometria(g.tapan, c); sup = E.superficies(); S.nota = g.sinHojas; malla(); })().catch(e => { listo = null; sucia = true; throw e; });
  }
  let meMapa = null, deCelda = null;
  function malla() {   // las celdas, recortadas a la forma exacta de cada superficie, medio centímetro por fuera
    vacia(gMapa); const p = [], id = []; E.celdas.forEach((c, i) => { const [nx, ny, nz] = c.n, s = c.d, e = c.plano ? .05 : .012; c.piezas.forEach(q => { const P = q.map(([u, w]) => { if (c.plano) return [u, (q.d - q.n[0] * u - q.n[2] * w) / q.n[1] + e, w]; const k = (s - ny * w) / Math.hypot(nx, nz) ** 2; return [u * c.u[0] + k * nx + nx * e, w, u * c.u[1] + k * nz + nz * e]; }); for (let k = 1; k + 1 < P.length; k++) { p.push(...P[0], ...P[k], ...P[k + 1]); id.push(i); } }); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.length), 3)); g.computeBoundingSphere(); deCelda = id;
    meMapa = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide })); gMapa.add(meMapa); }
  const col = (t, o) => { t = cl(t); let i = 1; while (i < PALETA.length - 1 && t > PALETA[i][0]) i++; const a = PALETA[i - 1], b = PALETA[i]; return o.setHex(a[1], T.SRGBColorSpace).lerp(new T.Color().setHex(b[1], T.SRGBColorSpace), cl((t - a[0]) / (b[0] - a[0]))); };
  function pintaMapa() { const { v, max } = S.mapa, a = meMapa.geometry.attributes.color, C_ = E.celdas.map((_, i) => col(v[i] / max, new T.Color())); deCelda.forEach((i, t) => { for (let k = 0; k < 3; k++) a.setXYZ(t * 3 + k, C_[i].r, C_[i].g, C_[i].b); }); a.needsUpdate = true; }
  const ray = new T.Raycaster(), globo = document.createElement('div'); globo.id = 'solGlobo'; document.body.append(globo); let tLupa = 0;
  function lupa(x, y) {   // valor de la celda bajo el puntero
    globo.style.display = 'none'; if (!S.mapa || !meMapa || performance.now() - tLupa < 40) return; tLupa = performance.now(); ray.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera); const h = ray.intersectObject(meMapa)[0]; if (!h) return; const i = deCelda[h.faceIndex], g = sup.find(s => s.tipo !== 'general' && s.celdas.includes(i));
    globo.innerHTML = `<b>${S.mapa.fmt(S.mapa.v[i])}</b>${g ? g.nombre : ''}`; globo.style.display = 'block'; globo.style.left = Math.min(x + 14, innerWidth - 190) + 'px'; globo.style.top = Math.max(8, y - 44) + 'px'; }

  /* ---------- panel ---------- */
  const st = document.createElement('style'); st.textContent = `
#solar{position:fixed;right:max(16px,env(safe-area-inset-right,0px));top:calc(56px + env(safe-area-inset-top,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));width:350px;box-sizing:border-box;z-index:6;background:#f6f3ec;border:1px solid var(--ink);display:none;flex-direction:column;font:500 10.5px/1.45 "Geist Mono",monospace;color:var(--ink)}
html.sol #solar{display:flex}#solar header{display:flex;align-items:center;gap:4px;border-bottom:1px solid var(--ink);padding:6px 6px 6px 12px;font:600 9.5px/1 "Geist Mono",monospace;letter-spacing:.16em}#solar header span{flex:1}
#solar button{font:500 9.5px/1.2 "Geist Mono",monospace;letter-spacing:.04em;color:var(--ink);background:none;border:1px solid rgba(28,28,26,.45);border-radius:3px;min-height:32px;padding:4px 8px;cursor:pointer}#solar button:hover{border-color:var(--ink);background:rgba(28,28,26,.07)}#solar button[aria-pressed=true],#solar button[aria-selected=true]{background:var(--ink);border-color:var(--ink);color:#fff}#solar :focus-visible,#bSol:focus-visible{outline:2px solid #f0500f;outline-offset:1px}#solar header button{border:0;font-size:17px;min-width:32px;padding:0}
#solT{padding:10px 12px;border-bottom:1px solid var(--ink)}#solT .g{display:flex;justify-content:space-between;align-items:baseline;gap:8px}#solT .g b{font:400 27px/1 "Saira Stencil One",sans-serif}#solT .g span{text-align:right;color:#56534e}
#solar input[type=range]{width:100%;accent-color:#f0500f;height:26px;margin:2px 0;cursor:pointer}#solar .f{display:flex;gap:5px;flex-wrap:wrap}#solar .f>*{flex:1 1 auto}
#solTabs{display:flex;border-bottom:1px solid var(--ink)}#solTabs button{flex:1;border:0;border-radius:0;letter-spacing:.08em;min-height:34px}
#solC{flex:1;overflow:auto;overscroll-behavior:contain;padding:12px}#solC section[hidden]{display:none}#solC h4{margin:14px 0 6px;font:600 9.5px/1.3 "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase}#solC h4:first-child{margin-top:0}#solC p{margin:6px 0;color:#56534e}
#solC dl{display:grid;grid-template-columns:1fr auto;margin:0;gap:0 10px}#solC dt,#solC dd{margin:0;padding:4px 0;border-bottom:1px solid rgba(28,28,26,.14)}#solC dt{color:#56534e}#solC dd{text-align:right}
#solC input[type=date],#solC select{font:500 11px/1 "Geist Mono",monospace;border:1px solid rgba(28,28,26,.45);border-radius:3px;background:#fff;color:var(--ink);height:32px;padding:0 6px;box-sizing:border-box;min-width:0}
#solC table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}#solC th,#solC td{padding:5px 3px;text-align:right;border-bottom:1px solid rgba(28,28,26,.14);font-weight:500;vertical-align:top}#solC th:first-child,#solC td:first-child{text-align:left}#solC th{font-size:9px;color:#56534e}#solC td.c{border-radius:0;color:#111}
#solEsc{height:12px;background:linear-gradient(90deg,#2b4ea8,#4f9bd6 22%,#f6e27a 45%,#f39a35 70%,#c9261b)}#solEsc+div{display:flex;justify-content:space-between;color:#56534e;font-size:9.5px}
#solE{min-height:16px;color:#a8360a}#solGlobo{position:fixed;z-index:8;display:none;pointer-events:none;background:#1d1d1f;color:#fff;padding:6px 9px;border-radius:3px;font:500 10px/1.35 "Geist Mono",monospace;max-width:180px}#solGlobo b{display:block;font-size:13px}
html.sol .card,html.sol .count,html.sol .navb,html.sol #tod,html.sol .ruler,html.sol #hero,html.sol #tblock,html.sol #rotulos,html.sol .cap,html.sol #restart,html.sol #endpage,html.sol #bSolo,html.sol #obraTop{display:none!important}html.sol:not(.libre) .hint{display:none}html.sol:not(.libre) body{cursor:grab;user-select:none;-webkit-user-select:none}html.sol #sheet{touch-action:none}
html.sol.sol-min #solar{bottom:auto}html.sol-min #solC,html.sol-min #solTabs{display:none}html.sol.libre #mini{right:auto;left:max(16px,env(safe-area-inset-left,0px))}@media (min-width:901px){html.sol #dock{left:calc(50% - 180px)}}
@media (max-width:900px){#solar{left:8px;right:8px;width:auto;top:auto;bottom:calc(88px + env(safe-area-inset-bottom,0px));max-height:46vh}html.sol.sol-min #solar{bottom:calc(88px + env(safe-area-inset-bottom,0px))}#solC{padding:10px}#solT{padding:7px 10px}#solT .g b{font-size:22px}#solar button{min-height:36px}}`;
  document.head.append(st);
  const el = document.createElement('aside'); el.id = 'solar'; el.setAttribute('aria-label', 'Estudio solar');
  el.innerHTML = `<header><span>ESTUDIO SOLAR</span><button type="button" data-a="min" aria-label="Encoger o abrir el panel">–</button><button type="button" data-a="x" aria-label="Cerrar el estudio solar">×</button></header>
<div id="solT"><div class="g"><b id="solH"></b><span id="solP"></span></div><input type="range" id="solM" min="0" max="1439" step="1" aria-label="Hora del día"><div class="f"><button type="button" data-v="-1" aria-label="Retroceder">◀◀</button><button type="button" data-v="0" aria-label="Pausar">❚❚</button><button type="button" data-v="1" aria-label="Reproducir">▶</button><button type="button" data-a="rap" aria-label="Velocidad">1 h/s</button></div><div class="f" style="margin-top:5px"><button type="button" data-a="luces" aria-pressed="true"></button></div><div class="f" style="margin-top:5px"><button type="button" class="bPtas" data-largo="1" aria-pressed="false">PUERTAS DE LA CASA: ABIERTAS</button></div></div>
<div id="solTabs" role="tablist">${['SOL', 'MAPA', 'COMPARAR', 'DATOS'].map((t, i) => `<button type="button" role="tab" data-t="${i}" aria-selected="${!i}">${t}</button>`).join('')}</div>
<div id="solC"><section><h4>Fecha</h4><div class="f"><input type="date" id="solF" aria-label="Fecha"><button type="button" data-a="hoy">Hoy</button></div><input type="range" id="solA" min="1" max="365" aria-label="Día del año"><div class="f" id="solQ"></div><h4>Este día</h4><dl id="solD"></dl><h4>Ver</h4><div class="f">${[['sombras', 'Sombras'], ['tray', 'Trayectoria'], ['brujula', 'Brújula']].map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="true">${n}</button>`).join('')}</div><h4>Desde</h4><div class="f">${[['calle', 'Calle'], ['jardin', 'Jardín'], ['cochera', 'Cochera'], ['pasillo', 'Pasillo'], ['arriba', 'Arriba']].map(([k, n]) => `<button type="button" data-d="${k}">${n}</button>`).join('')}</div><p>Arrastra para girar y acerca con la rueda o dos dedos. Con «Caminar libre» ves entrar el sol a los cuartos.</p></section>
<section hidden><h4>Mapa de calor</h4><div class="f"><select id="solMT" aria-label="Qué medir"><option value="h">Horas de sol en la fecha elegida</option><option value="a">Radiación de todo el año</option>${EST.map((e, i) => `<option value="e${i}">Radiación en ${e.toLowerCase()}</option>`).join('')}${MES.map((m, i) => `<option value="m${i}">Radiación en ${m}</option>`).join('')}</select></div><div class="f" style="margin-top:6px"><button type="button" data-a="calc">Calcular</button><button type="button" data-a="quita">Quitar mapa</button></div><p id="solE" role="status"></p><div id="solR"></div></section>
<section hidden><h4>Horas de sol por estación</h4><p>Promedio de horas de sol directo al día, con cielo despejado.</p><div class="f"><button type="button" data-a="comp">Comparar las cuatro fechas</button></div><p id="solE2" role="status"></p><div id="solX"></div></section>
<section hidden><h4>Orientación</h4><p id="solO"></p><input type="range" id="solN" min="0" max="359.5" step=".5" aria-label="Azimut hacia donde mira la fachada"><div class="f"><button type="button" data-a="gira">Voltear 180°</button><button type="button" data-a="orig">Regresar</button></div><h4>Vecinos (altura estimada)</h4><div id="solV"></div><h4>Exportar</h4><div class="f"><button type="button" data-a="csv">Tabla CSV</button><button type="button" data-a="json">Datos JSON</button></div><p id="solE3" role="status"></p><h4>Qué tan preciso es</h4><p>Posición del sol: error menor a 0.02°. Horas de sol: un rayo cada ${PASO} min por celda de ${MOBILE ? 50 : 25} cm.</p><p>Radiación: año típico de la estación Ensenada (EPW). Da 7 % más al año, y 14 % más en junio, que el promedio satelital de NASA: junto al mar la neblina puede bajarla.</p><p>Vecinos: cajas estimadas de una foto aérea, sin medir. No hay datos de postes, árboles de la calle ni de casas más lejanas.</p><p>Los cerros que cuentan son los reales, a escala de 16 a 130 m; los del paisaje son decorativos. No se calculan rebotes entre muros, y las hojas tapan por completo.</p><p>Sirve para diseñar. No sustituye un estudio con Radiance ni una medición en el terreno.</p></section></div>`;
  document.body.append(el); const q = s => el.querySelector(s), nF = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }), n1 = v => v.toFixed(1);
  const estado = t => { ['#solE', '#solE2', '#solE3'].forEach(k => { q(k).textContent = t; }); };
  let EF = estaciones(S.f.a, SITIO.zona);
  const doy = f => Math.round((Date.UTC(f.a, f.m - 1, f.d) - Date.UTC(f.a, 0, 1)) / 864e5) + 1, deDoy = (a, n) => { const d = new Date(Date.UTC(a, 0, n)); return { a, m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }, igual = (a, b) => a.a === b.a && a.m === b.m && a.d === b.d, bonita = f => `${f.d} de ${MES[f.m - 1]}`;
  function lee() { q('#solH').textContent = hora(S.min); q('#solP').innerHTML = `Azimut ${n1(S.s.az)}° · ${rumbo(S.s.az)}<br>Elevación ${n1(S.s.el)}°${S.s.el > 0 && S.tapado ? ' · tras los cerros' : S.s.el <= 0 ? ' · noche' : ''}`; if (document.activeElement !== q('#solM') || S.vel) q('#solM').value = S.min; }
  function fecha(f) { if (f.a !== S.f.a) EF = estaciones(f.a, SITIO.zona); S.f = f; S.D = dia(f, SITIO.lat, SITIO.lon, SITIO.zona, horizonte); const D = S.D; q('#solF').value = `${f.a}-${String(f.m).padStart(2, '0')}-${String(f.d).padStart(2, '0')}`; q('#solA').value = doy(f);
    q('#solQ').innerHTML = EF.map((e, i) => `<button type="button" data-e="${i}" aria-pressed="${igual(e, f)}" title="${QUE[i]}">${['Mar', 'Jun', 'Sep', 'Dic'][i]} ${e.d}</button>`).join('');
    q('#solD').innerHTML = [['Amanece', hora(D.sale)], ['Asoma tras los cerros', hora(D.salePorCerros)], ['Punto más alto', `${hora(D.mediodia)} · ${n1(D.elMax)}°`], ['Se oculta', hora(D.ponePorCerros)], ['Duración del día', dur((D.pone - D.sale) / 60)]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
    trayectoria(); calcula(); if (S.mapa && S.mapa.tipo === 'h') mapa('h'); }
  function orienta() { const a = (E.azJ + 180) % 360; q('#solN').value = a; q('#solO').textContent = `La fachada mira a ${n1(a)}°: ${rumbo(a)}. El jardín, al ${E.rumboDe('jardin')}; el pasillo lateral, al ${E.rumboDe('pasillo')}; la cochera y la cocina, al ${E.rumboDe('cochera')}.`; brujula(); trayectoria(); if (S.s) calcula(); if (E.celdas.length) sup = E.superficies(); q('#solX').innerHTML = ''; }
  function gira(a) { E.orienta(a); orienta(); limpia(); }
  function limpia() { S.mapa = null; q('#solR').innerHTML = ''; estado(''); globo.style.display = 'none'; }

  /* ---------- cálculos pedidos desde el panel ---------- */
  const suma = (r, ms) => { const o = new Float32Array(E.celdas.length); ms.forEach(m => { const v = r.mes[m]; for (let i = 0; i < o.length; i++) o[i] += v[i]; }); return o; }, NOTAM = { a: 'todo el año' };
  async function mapa(t) {
    const yo = ++turno; try {
      await prepara(); const av = k => { if (yo === turno) estado(`Lanzando rayos… ${Math.round(k * 100)} %`); }; let m;
      if (t === 'h') { const f = S.f, r = await E.horas(f, av); m = { tipo: 'h', v: r.v, max: Math.max(1, Math.ceil(r.luz)), titulo: `Horas de sol · ${bonita(f)}`, uni: 'h', fmt: v => `${n1(v)} h de sol`, luz: r.luz }; }
      else { const r = await E.radiacion(av), ms = t === 'a' ? [...Array(12).keys()] : t[0] === 'e' ? EST_M[+t[1]] : [+t.slice(1)], v = suma(r, ms); let x = 0; for (const n of v) x = Math.max(x, n); const paso = x > 500 ? 100 : 10; m = { tipo: t, v, max: Math.ceil(x / paso) * paso, titulo: 'Radiación · ' + (NOTAM[t] || (t[0] === 'e' ? EST[+t[1]].toLowerCase() : MES[+t.slice(1)])), uni: 'kWh/m²', fmt: n => `${nF.format(n)} kWh/m²` }; }
      if (yo !== turno) return; S.mapa = m; pintaMapa(); estado(''); tabla(); q('#solMT').value = t;
    } catch (e) { console.warn('[sol]', e); if (yo === turno) estado('No se pudo calcular: ' + e.message); }
  }
  const css = t => '#' + col(t, new T.Color()).getHexString(T.SRGBColorSpace);
  function tabla() { const m = S.mapa, f = m.tipo === 'h' ? n1 : n => nF.format(n), g = sup.filter(s => s.tipo === 'general' && s.area), det = sup.filter(s => s.tipo !== 'general' && s.tipo !== 'barda' && s.area > .3).map(s => ({ s, r: E.media(s, m.v) })).sort((a, b) => b.r.med - a.r.med);
    const fila = (s, r) => `<tr><td>${s.nombre}</td><td class="c" style="box-shadow:inset 4px 0 ${css(r.med / m.max)};padding-left:9px">${f(r.med)}</td>${m.tipo === 'h' ? `<td>${n1(m.luz - r.med)}</td>` : ''}<td>${f(r.max)}</td></tr>`, cab = `<tr><th>Superficie</th><th>Media</th>${m.tipo === 'h' ? '<th>Sombra</th>' : ''}<th>Máx.</th></tr>`;
    q('#solR').innerHTML = `<h4>${m.titulo}</h4><div id="solEsc"></div><div><span>0</span><span>${m.max / 2}</span><span>${nF.format(m.max)} ${m.uni}</span></div><p>Toca una superficie de la casa para ver su valor.</p><table>${cab}${g.map(s => fila(s, E.media(s, m.v))).join('')}</table><h4>Las que más reciben</h4><table>${cab}${det.slice(0, 5).map(d => fila(d.s, d.r)).join('')}</table><h4>Las que menos reciben</h4><table>${cab}${det.slice(-5).reverse().map(d => fila(d.s, d.r)).join('')}</table><h4>Ventanas</h4><table>${cab}${det.filter(d => d.s.tipo === 'ventana').map(d => fila(d.s, d.r)).join('')}</table>`; }
  async function cuatro(av) { await prepara(); const r = []; for (let i = 0; i < 4; i++) r.push(await E.horas(EF[i], k => av && av((i + k) / 4))); return r; }
  async function compara() { try { const r = await cuatro(k => estado(`Lanzando rayos… ${Math.round(k * 100)} %`)), hayF = !EF.some(e => igual(e, S.f)), f = S.f, x = hayF ? await E.horas(f) : null; estado('Sumando el clima del año…'); const rad = await E.radiacion(k => estado(`Clima del año… ${Math.round(k * 100)} %`)), an = suma(rad, [...Array(12).keys()]), es = EST_M.map(m => suma(rad, m)); estado('');
    const g = sup.filter(s => s.area && (s.tipo === 'general' || s.tipo === 'ventana')), col_ = [...r, ...(x ? [x] : [])], tt = [...EF.map((e, i) => ['Mar', 'Jun', 'Sep', 'Dic'][i]), ...(x ? [`${f.d}/${f.m}`] : [])], dif = s => { const v = r.map(k => E.media(s, k.v).med); return Math.max(...v) - Math.min(...v); }, gen = g.filter(s => s.tipo === 'general'), mas = gen.reduce((a, b) => dif(b) > dif(a) ? b : a);
    q('#solX').innerHTML = `<table><tr><th>Superficie</th>${tt.map(t => `<th>${t}</th>`).join('')}</tr>${g.map(s => `<tr><td>${s.nombre}</td>${col_.map(k => { const v = E.media(s, k.v).med; return `<td style="box-shadow:inset 0 -4px ${css(v / 14)}">${n1(v)}</td>`; }).join('')}</tr>`).join('')}</table><p>La que más cambia entre estaciones: ${mas.nombre.toLowerCase()}, ${n1(dif(mas))} h de diferencia.</p><h4>Radiación por estación (kWh/m²)</h4><table><tr><th>Superficie</th>${EST.map(e => `<th>${e.slice(0, 3)}</th>`).join('')}<th>Año</th></tr>${gen.map(s => `<tr><td>${s.nombre}</td>${[...es, an].map(v => `<td>${nF.format(E.media(s, v).med)}</td>`).join('')}</tr>`).join('')}</table><h4>Ver en la casa</h4><div class="f">${EF.map((e, i) => `<button type="button" data-ve="${i}">${['Mar', 'Jun', 'Sep', 'Dic'][i]}</button>`).join('')}</div>`;
  } catch (e) { console.warn('[sol]', e); estado('No se pudo calcular: ' + e.message); } }
  async function reune(av) {   // todo lo que se exporta
    const h = await cuatro(av), r = await E.radiacion(av), F = EF.some(e => igual(e, S.f)) ? null : S.f, hs = F ? [...h, await E.horas(F)] : h, an = suma(r, [...Array(12).keys()]);
    return { proyecto: 'Casa Ensenada (pruebas)', generado: new Date().toISOString(), sitio: { lat: SITIO.lat, lon: SITIO.lon, nota: 'coordenadas redondeadas a 0.01°', zona: SITIO.zona, azimut_fachada: +((E.azJ + 180) % 360).toFixed(1) }, vecinos_supuestos: S.vecinos.map(v => ({ lado: v.nombre, altura_m: v.h })),
      metodo: { posicion_solar: 'Meeus/NOAA', obstruccion: `rayos contra ${E.triangulos} triángulos, cada ${PASO} min, celdas de ${MOBILE ? 50 : 25} cm`, radiacion: `EPW MEX_BCN_Ensenada.760500_TMYx; Hay-Davies; albedo ${ALBEDO}; sin rebotes entre muros` }, fechas: [...EF, ...(F ? [F] : [])].map(f => `${f.a}-${String(f.m).padStart(2, '0')}-${String(f.d).padStart(2, '0')}`), horas_de_luz: hs.map(k => +k.luz.toFixed(2)),
      superficies: sup.filter(s => s.area).map(s => ({ nombre: s.nombre, tipo: s.tipo, area_m2: +s.area.toFixed(2), horas_sol: hs.map(k => { const m = E.media(s, k.v); return { media: +m.med.toFixed(2), min: +m.min.toFixed(2), max: +m.max.toFixed(2), sombra: +(k.luz - m.med).toFixed(2) }; }), kwh_m2_mes: r.mes.map(v => +E.media(s, v).med.toFixed(1)), kwh_m2_estacion: EST_M.map(m => +E.media(s, suma(r, m)).med.toFixed(1)), kwh_m2_anual: +E.media(s, an).med.toFixed(1), directa: +E.media(s, r.dir).med.toFixed(1), difusa: +E.media(s, r.dif).med.toFixed(1), reflejada: +E.media(s, r.ref).med.toFixed(1) })) };
  }
  const aCSV = d => { const c = v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v, cab = ['superficie', 'tipo', 'area_m2', ...d.fechas.flatMap(f => [`horas_sol_${f}`, `horas_sombra_${f}`]), ...MES.map(m => 'kwh_m2_' + m), ...EST.map(e => 'kwh_m2_' + e.toLowerCase()), 'kwh_m2_anual', 'directa', 'difusa', 'reflejada']; return '\ufeff' + [cab, ...d.superficies.map(s => [s.nombre, s.tipo, s.area_m2, ...s.horas_sol.flatMap(h => [h.media, h.sombra]), ...s.kwh_m2_mes, ...s.kwh_m2_estacion, s.kwh_m2_anual, s.directa, s.difusa, s.reflejada])].map(f => f.map(v => c(String(v))).join(',')).join('\r\n'); };
  async function exporta(t) { try { const d = await reune(k => estado(`Calculando… ${Math.round(k * 100)} %`)), b = new Blob([t === 'csv' ? aCSV(d) : JSON.stringify(d, null, 1)], { type: t === 'csv' ? 'text/csv' : 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `estudio-solar.${t}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); estado('Listo: estudio-solar.' + t); } catch (e) { console.warn('[sol]', e); estado('No se pudo exportar: ' + e.message); } }

  /* ---------- controles ---------- */
  const VEL = [.25, .5, 1, 2, 4]; const pinta = () => el.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === S.vel)); pinta();
  q('#solV').innerHTML = S.vecinos.map((v, i) => `<label><div class="g" style="display:flex;justify-content:space-between"><span>${v.nombre}</span><span id="solV${i}">${v.h ? v.h + ' m' : 'nada'}</span></div><input type="range" min="0" max="9" step=".5" value="${v.h}" data-n="${i}"></label>`).join('');
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.a === 'x') API.cierra(); else if (d.a === 'min') document.documentElement.classList.toggle('sol-min'); else if (d.v !== undefined) { S.vel = +d.v; pinta(); } else if (d.a === 'rap') { S.rapidez = VEL[(VEL.indexOf(S.rapidez) + 1) % VEL.length]; b.textContent = (S.rapidez < 1 ? S.rapidez * 60 + ' min' : S.rapidez + ' h') + '/s'; }
    else if (d.a === 'luces') enciende(!S.luces);
    else if (d.t !== undefined) { el.querySelectorAll('[data-t]').forEach(o => o.setAttribute('aria-selected', o === b)); el.querySelectorAll('#solC section').forEach((s, i) => { s.hidden = i !== +d.t; }); q('#solC').scrollTop = 0; }
    else if (d.e) fecha({ a: EF[d.e].a, m: EF[d.e].m, d: EF[d.e].d }); else if (d.a === 'hoy') { const h = new Date(); fecha({ a: h.getFullYear(), m: h.getMonth() + 1, d: h.getDate() }); } else if (d.k) { S[d.k] = !S[d.k]; b.setAttribute('aria-pressed', S[d.k]); renderer.shadowMap.needsUpdate = true; }
    else if (d.d) hacia(...VISTAS[d.d]); else if (d.a === 'calc') mapa(q('#solMT').value); else if (d.a === 'quita') { turno++; limpia(); } else if (d.a === 'comp') compara(); else if (d.ve) { const f = EF[d.ve]; if (!S.mapa || S.mapa.tipo !== 'h') S.mapa = { tipo: 'x', v: new Float32Array(E.celdas.length), max: 1, fmt: () => '' }; fecha({ a: f.a, m: f.m, d: f.d }); mapa('h'); }
    else if (d.a === 'gira') gira(E.azJ + 180); else if (d.a === 'orig') gira(SITIO.azJardin); else if (d.a === 'csv' || d.a === 'json') exporta(d.a); });
  q('#solM').addEventListener('input', e => { S.vel = 0; pinta(); S.min = +e.target.value; calcula(); }); q('#solA').addEventListener('input', e => fecha(deDoy(S.f.a, +e.target.value))); q('#solF').addEventListener('change', e => { const [a, m, d] = e.target.value.split('-').map(Number); if (a > 1950 && a < 2051) fecha({ a, m, d }); });
  q('#solMT').addEventListener('change', e => mapa(e.target.value)); q('#solN').addEventListener('change', e => gira(+e.target.value + 180)); q('#solN').addEventListener('input', e => { q('#solO').textContent = `La fachada mira a ${n1(+e.target.value)}°: ${rumbo(+e.target.value)}.`; });
  el.addEventListener('input', e => { const i = e.target.dataset.n; if (i === undefined) return; S.vecinos[i].h = +e.target.value; q('#solV' + i).textContent = S.vecinos[i].h ? S.vecinos[i].h + ' m' : 'nada'; vecinos(); }); el.addEventListener('change', e => { if (e.target.dataset.n !== undefined) { sucia = true; limpia(); q('#solX').innerHTML = ''; } });
  const enciende = v => { S.luces = v; const b = q('[data-a=luces]'); b.setAttribute('aria-pressed', v); b.textContent = v ? 'LUCES DE LA CASA: ENCENDIDAS' : 'LUCES DE LA CASA: APAGADAS'; }; enciende(true);
  addEventListener('keydown', e => { if (S.on && (e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.metaKey && !e.target.closest('input,select')) enciende(!S.luces); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && S.on && !ctx.libre()) API.cierra(); });

  const API = { S, E, get on() { return S.on; }, get T() { return S.T; }, get luz() { return luz; }, get sombras() { return S.sombras; }, mira, camara, encima, mapa, compara, fecha, gira, reune, aCSV, prepara, calcula, get sup() { return sup; }, C, meta, hacia, VISTAS, vecinos, recoge, mundo, azimutDe,
    pon(min) { S.min = min; calcula(); }, enciende, abre() { S.on = true; if (LZ) LZ.abreCapas(ctx.hora()).catch(e => console.warn('[sol] luz por capas:', e.message)); document.documentElement.classList.add('sol'); if (innerWidth <= 900) document.documentElement.classList.toggle('sol-min', !!ctx.libre()); vecinos(); orienta(); fecha(S.f); }, cierra() { S.on = false; if (LZ) LZ.cierraCapas(ctx.hora()).catch(e => console.warn('[sol]', e.message)); S.vel = 0; pinta(); document.documentElement.classList.remove('sol', 'sol-min'); gVec.visible = false; globo.style.display = 'none'; renderer.shadowMap.needsUpdate = true; ctx.alCerrar(); },
    paso(dt) { if (!S.on || !S.vel) return; S.min += S.vel * S.rapidez * 60 * dt; if (S.min >= 1440) S.min -= 1440; if (S.min < 0) S.min += 1440; calcula(); } };
  return API;
}
