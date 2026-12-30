/* Saca los muebles, plantas, coches y puertas del recorrido para que la construcción (obra.html) termine con los mismos.
   Uso, con tools/servidor_luz.py --capturas CARPETA y la página abierta en index.html?calidad=ligera:
     (await import('./tools/exporta_obra.js')).exporta()
   Deja muebles.bin (todo junto: índice en JSON + mallas, comprimido) y las imágenes de los materiales con dibujo (mapa_N.webp); se copian a obra/muebles/.
   Hay que repetirlo cuando cambie un mueble, una planta o un material. No lleva luz calculada: la obra usa la suya.
   Cada pieza conserva su centro (aCtr): de ahí saca obra/muebles.js la semana en que llega. */
const CDN = 'https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/';

export async function exporta({ error = .004, minimo = .02 } = {}) {
  const { MeshoptSimplifier: S } = await import(CDN + 'meshopt_simplifier.module.js'), { MeshoptEncoder: E } = await import(CDN + 'meshopt_encoder.module.js'); await S.ready; await E.ready; S.useExperimentalFeatures = true;
  const X = window.__LZCTX, T = X.THREE, { scene, furn, paFurn, up1 } = X; scene.updateMatrixWorld(true);
  const lotes = new Map(), inv = new T.Matrix4(), M4 = new T.Matrix4(), N3 = new T.Matrix3(), v = new T.Vector3(), piezas = [], idPieza = new Map(), cuenta = { antes: 0, luego: 0 };
  const pieza = (x, y, z, w, nv) => { const k = [x, y, z].map(a => a.toFixed(3)).join() + w + nv; if (!idPieza.has(k)) { idPieza.set(k, piezas.length); piezas.push([+x.toFixed(3), +y.toFixed(3), +z.toFixed(3), w, nv]); } return idPieza.get(k); };
  const junta = (raiz, base, nv, tipo) => raiz.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.silueta || !o.material || !o.material.isMeshStandardMaterial || o.material.visible === false) return;
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.aCtr; if (!p || !n) return;
    M4.copy(inv.copy(base.matrixWorld).invert()).multiply(o.matrixWorld); N3.getNormalMatrix(M4);
    const id = o.material.uuid + '|' + nv; if (!lotes.has(id)) lotes.set(id, { m: o.material, nv, p: [], n: [], u: [], q: [], i: [], sombra: o.castShadow }); const L = lotes.get(id), b = L.p.length / 3;
    let centro = null; if (!c) { g.computeBoundingBox(); centro = g.boundingBox.getCenter(new T.Vector3()).applyMatrix4(M4); }
    let kp = NaN, kq = NaN, kr = NaN, kw = NaN, id0 = 0;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M4); L.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); L.n.push(v.x, v.y, v.z); L.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      if (centro) { if (!i) id0 = pieza(centro.x, centro.y, centro.z, tipo, nv); } else { const a = c.getX(i), d = c.getY(i), e = c.getZ(i), w = c.getW(i); if (a !== kp || d !== kq || e !== kr || w !== kw) { kp = a; kq = d; kr = e; kw = w; id0 = pieza(a, d, e, w, nv); } } L.q.push(id0); }
    const ix = g.index; for (let i = 0; i < (ix ? ix.count : p.count); i++) L.i.push(b + (ix ? ix.getX(i) : i));
    // lo grande llega sin centro (w = 1): se separa en cuerpos sueltos y cada uno toma el suyo, redondeado a medio metro para que lo de junto llegue junto
    if (c) { const tio = new Int32Array(p.count).map((_, i) => i), raiz = i => { while (tio[i] !== i) i = tio[i] = tio[tio[i]]; return i; }, igual = new Map(), n1 = []; for (let i = 0; i < p.count; i++) if (c.getW(i) === 1) { n1.push(i); const k = Math.round(p.getX(i) * 500) + '_' + Math.round(p.getY(i) * 500) + '_' + Math.round(p.getZ(i) * 500); if (igual.has(k)) tio[raiz(i)] = raiz(igual.get(k)); else igual.set(k, i); }
      if (n1.length) { for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); if (c.getW(a) !== 1) continue; tio[raiz(ix.getX(i + 1))] = raiz(a); tio[raiz(ix.getX(i + 2))] = raiz(a); }
        const cajas = new Map(); n1.forEach(i => { const r = raiz(i), q = cajas.get(r) || cajas.set(r, [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]).get(r), o = (b + i) * 3; for (let k = 0; k < 3; k++) { q[k] = Math.min(q[k], L.p[o + k]); q[k + 3] = Math.max(q[k + 3], L.p[o + k]); } });
        const ids = new Map(); cajas.forEach((q, r) => ids.set(r, pieza(...[0, 1, 2].map(k => Math.round((q[k] + q[k + 3])) / 2), 1, nv))); n1.forEach(i => { L.q[b + i] = ids.get(raiz(i)); }); } }
  });
  const enGrupo = (o, g) => { while (o) { if (o === g) return true; o = o.parent; } return false; };   // la hoja de la caseta cuelga de la azotea
  junta(furn, furn, 0, 2); junta(paFurn, up1, 1, 2);
  X.mover.forEach((g, k) => { if (g !== X.pedGate && g !== X.flames && g.children) { const alto = enGrupo(g, X.up2); junta(g, alto ? X.up2 : k === 3 ? up1 : scene, k === 3 || alto ? 1 : 0, 9); } });   // hojas de las puertas, abiertas como están
  // materiales
  const nombre = new Map(); [X.KMAT, X.mat].forEach(L => L && Object.entries(L).forEach(([k, m]) => nombre.set(m, k)));
  const mats = [], idMat = new Map(), mapas = new Map(), blobs = [];
  const mapa = async t => { if (!mapas.has(t)) { const im = t.image, w = Math.min(im.width, 1024), h = Math.round(im.height * w / im.width), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); mapas.set(t, blobs.length); blobs.push(await new Promise(r => c.toBlob(r, 'image/webp', .86))); } return [mapas.get(t), t.repeat.x, t.repeat.y, t.offset.x, t.offset.y, t.flipY ? 1 : 0, t.wrapS === T.RepeatWrapping ? 1 : 0]; };
  const mat = async m => { if (idMat.has(m)) return idMat.get(m); const d = { n: nombre.get(m) || '', c: '#' + m.color.getHexString(), r: +m.roughness.toFixed(3), k: +m.metalness.toFixed(3), e: '#' + m.emissive.getHexString(), i: +m.emissiveIntensity.toFixed(3), v: +(m.envMapIntensity ?? 1).toFixed(2), l: m.side };
    if (m.transparent) { d.t = 1; d.o = +m.opacity.toFixed(3); } if (m.alphaTest) d.a = m.alphaTest; if (m.userData.emite) d.luz = m.userData.emite.tipo; const tx = m.map || m.emissiveMap; if (tx && tx.image) d.mapa = await mapa(tx); if (m.emissiveMap) d.me = 1;
    if (m.customProgramCacheKey && /^estampa/.test(m.customProgramCacheKey())) { const sh = { uniforms: {}, vertexShader: '', fragmentShader: '' }; m.onBeforeCompile(sh, X.renderer); const U = sh.uniforms, f = t => (t.image && t.image.src || t.source.data.src).split('/').pop().replace('.webp', ''), q = a => ['x', 'y', 'z', 'w'].map(k => +a[k].toFixed(4)); d.es = { h: f(U.uEsH.value), v: f(U.uEsV.value), m: +U.uEsM.value.toFixed(4), t: q(U.uEsT.value), p: q(U.uEsP.value) }; }
    idMat.set(m, mats.length); mats.push(d); return mats.length - 1; };
  const partes = [], mallas = []; let pos = 0; const mete = a => { const k = [pos, a.length]; partes.push(a); pos += a.length; const r = (4 - pos % 4) % 4; if (r) { partes.push(new Uint8Array(r)); pos += r; } return k; };
  for (const L of lotes.values()) {
    const P = new Float32Array(L.p), N = new Float32Array(L.n), I = new Uint32Array(L.i); cuenta.antes += I.length / 3; if (!I.length) continue;
    const conMapa = !!(L.m.map || L.m.emissiveMap); let ix = I;
    if (I.length > 600) { const at = conMapa ? new Float32Array(P.length / 3 * 5) : N; if (conMapa) for (let i = 0; i < P.length / 3; i++) at.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], L.u[i * 2], L.u[i * 2 + 1]], i * 5);
      ix = S.simplifyWithAttributes(I, P, 3, at, conMapa ? 5 : 3, conMapa ? [.006, .006, .006, .05, .05] : [.006, .006, .006], null, 0, error, ['ErrorAbsolute', 'Prune'])[0]; }
    if (!ix.length) continue; ix = new Uint32Array(ix); const [re, un] = E.reorderMesh(ix, true, false); cuenta.luego += ix.length / 3;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < re.length; i++) if (re[i] !== 0xffffffff) for (let k = 0; k < 3; k++) { const a = P[i * 3 + k]; lo[k] = Math.min(lo[k], a); hi[k] = Math.max(hi[k], a); }
    const es = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 65535 || 1e-6, st = conMapa ? 20 : 12, B = new ArrayBuffer(un * st), D = new DataView(B);
    for (let i = 0; i < re.length; i++) { const j = re[i]; if (j === 0xffffffff) continue; const o = j * st; for (let k = 0; k < 3; k++) D.setUint16(o + k * 2, Math.round((P[i * 3 + k] - lo[k]) / es), true);
      let [a, b, c] = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; const s = Math.abs(a) + Math.abs(b) + Math.abs(c) || 1; a /= s; b /= s; if (c < 0) { const x = (1 - Math.abs(b)) * (a < 0 ? -1 : 1), y = (1 - Math.abs(a)) * (b < 0 ? -1 : 1); a = x; b = y; } D.setInt8(o + 6, Math.round(a * 127)); D.setInt8(o + 7, Math.round(b * 127)); D.setUint16(o + 8, L.q[i], true); if (conMapa) { D.setFloat32(o + 12, L.u[i * 2], true); D.setFloat32(o + 16, L.u[i * 2 + 1], true); } }
    mallas.push({ m: await mat(L.m), nv: L.nv, s: L.sombra ? 1 : 0, n: un, st, lo: lo.map(a => +a.toFixed(5)), es, v: mete(E.encodeVertexBuffer(new Uint8Array(B), un, st)), c: ix.length, i: mete(E.encodeIndexBuffer(new Uint8Array(ix.buffer, 0, ix.length * 4), ix.length, 4)) });
  }
  // tamaño de cada pieza (media diagonal), para que el celular y la lámina se queden solo con lo que se nota
  const cajaP = piezas.map(() => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (const L of lotes.values()) L.q.forEach((q, i) => { const c = cajaP[q]; for (let k = 0; k < 3; k++) { const a = L.p[i * 3 + k]; if (a < c[k]) c[k] = a; if (a > c[k + 3]) c[k + 3] = a; } });
  piezas.forEach((q, i) => { const c = cajaP[i]; q.push(+(Math.hypot(c[3] - c[0], c[4] - c[1], c[5] - c[2]) / 2).toFixed(2), +c[1].toFixed(2), +c[4].toFixed(2)); });
  // espejos: son reflejos en vivo, aquí solo su contorno [normal, puntos] para ponerles un espejo sencillo
  const espejos = X.fuera.filter(o => o.isReflector || o.type === 'Reflector').map(o => { const p = o.geometry.attributes.position, L = []; o.updateMatrixWorld(true); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); L.push(+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)); } return { p: L, i: [...o.geometry.index.array] }; });
  const cab = new TextEncoder().encode(JSON.stringify({ mats, piezas, mallas, espejos })), total = new Blob([new Uint32Array([cab.length]), cab, new Uint8Array((4 - cab.length % 4) % 4), ...partes]);
  const gz = await new Response(total.stream().pipeThrough(new CompressionStream('gzip'))).blob(), manda = (n, b) => fetch('/captura?nombre=' + n, { method: 'POST', body: b }).then(r => r.status);
  const e = [await manda('muebles.bin', gz)]; for (let i = 0; i < blobs.length; i++) e.push(await manda('mapa_' + i + '.webp', blobs[i]));
  return { ...cuenta, mallas: mallas.length, mats: mats.length, piezas: piezas.length, KB: Math.round(gz.size / 1024), mapasKB: blobs.map(b => Math.round(b.size / 1024)), e };
}
