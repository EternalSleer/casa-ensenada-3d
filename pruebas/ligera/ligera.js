/* Versión ligera (celulares): la misma casa con materiales baratos.
   Los materiales en código (lintel/code-materials.js) calculan su veta en cada pixel y son un programa distinto cada uno: aquí se cambian
   por su estampa, una imagen de 512 px horneada con tools/estampas.js, y todos comparten el mismo programa. Los demás pierden
   relieve y barniz. Se llama antes de montarLuz, que después les pone la luz calculada igual que en la completa. */
const BASE = new URL('./', import.meta.url).href;
export const limpia = k => k.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
const CAMPOS = ['roughness', 'metalness', 'envMapIntensity', 'emissiveIntensity', 'side', 'shadowSide', 'transparent', 'opacity', 'depthWrite', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'alphaTest', 'visible', 'name', 'toneMapped', 'vertexColors'];
const GANA = { patioAgave: [1.8, 1.9, 1.6], patioAgave2: [1.8, 1.9, 1.6] };   // hojas que en la completa reciben además luz a través
const CALMA = { rugPileB: .3, boucleW: .6 };   // cuánta trama se queda: la completa la desvanece con la distancia y la estampa haría rayas
const calma = (e, t, c, T) => { const l = (e.ch || e.cv).map(v => (v / 255) ** 2.2), g = (l[0] + l[1] + l[2]) / 3, s = t ? t.sat : 1; return new T.Vector4(...l.map((v, i) => (g + (v - g) * s) * (t ? t.k[i] : 1)), c); };
const COD = `
  vec3 esN = abs((vec4(vNormal, 0.0) * viewMatrix).xyz), esX = dFdx(vSwP), esY = dFdy(vSwP); vec3 esC;
  if (esN.y >= esN.x && esN.y >= esN.z) esC = textureGrad(uEsH, vSwP.xz * uEsM, esX.xz * uEsM, esY.xz * uEsM).rgb;
  else if (esN.x >= esN.z) esC = textureGrad(uEsV, vSwP.zy * uEsM, esX.zy * uEsM, esY.zy * uEsM).rgb;
  else esC = textureGrad(uEsV, vSwP.xy * uEsM, esX.xy * uEsM, esY.xy * uEsM).rgb;
  diffuseColor.rgb *= mix(uEsP.rgb, mix(vec3(dot(esC, vec3(0.333))), esC, uEsT.w) * uEsT.rgb, uEsP.w);`;

export async function aligera({ THREE: T, scene, renderer, mat, KMAT, sw }) {
  const datos = await (await fetch(BASE + 'estampas.json')).json(), texs = new Map(), cambio = new Map(), aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy()), carga = new T.TextureLoader();
  const tex = f => { if (!texs.has(f)) { const t = carga.load(BASE + f + '.webp'); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.anisotropy = aniso; texs.set(f, t); } return texs.get(f); };
  const falta = new Set();
  const nuevo = m => {
    const s = m.userData.lkSrc, e = s && datos[s.key];
    if (s && !(e && (e.h || e.v))) { falta.add(s.key); return m; }
    if (!s) {   // material simple: mismo sombreador, sin mapas de relieve
      if (m.isMeshPhysicalMaterial) { const n = new T.MeshStandardMaterial(); CAMPOS.forEach(k => { n[k] = m[k]; }); n.color.copy(m.color); n.emissive.copy(m.emissive); n.map = m.map; n.emissiveMap = m.emissiveMap; n.defines = { ...n.defines, ...m.defines, PHYSICAL: undefined }; delete n.defines.PHYSICAL; n.userData = m.userData; n.roughness = Math.min(n.roughness, m.clearcoat > .5 ? .3 : 1); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; return n; }
      if (!m.transparent) { m.normalMap = m.roughnessMap = m.bumpMap = m.aoMap = null; m.needsUpdate = true; } return m; }
    const n = sw(new T.MeshStandardMaterial()); CAMPOS.forEach(k => { n[k] = m[k]; }); n.color.copy(m.color); n.emissive.copy(m.emissive); n.roughness = Math.max(.04, e.r); n.userData = { ...m.userData, lkSrc: undefined };
    ['HATCH', 'POCHE'].forEach(k => { if (m.defines && m.defines[k] !== undefined) n.defines = { ...n.defines, [k]: m.defines[k] }; });
    const id = limpia(s.key), h = tex(id + (e.h ? '_h' : '_v')), v = tex(id + (e.v ? '_v' : '_h')), t = m.userData.tono, antes = n.onBeforeCompile;
    const U = { uEsH: { value: h }, uEsV: { value: v }, uEsM: { value: 1 / e.m }, uEsT: { value: t ? new T.Vector4(...t.k, t.sat) : new T.Vector4(...(GANA[s.key] || [1, 1, 1]), 1) }, uEsP: { value: t && t.medio ? new T.Vector4(...t.medio, t.c) : CALMA[s.key] ? calma(e, t, CALMA[s.key], T) : new T.Vector4(0, 0, 0, 1) } };
    n.onBeforeCompile = (sh, r) => { antes(sh, r); Object.assign(sh.uniforms, U); sh.fragmentShader = 'uniform sampler2D uEsH, uEsV; uniform float uEsM; uniform vec4 uEsT, uEsP;\n' + sh.fragmentShader.replace('#include <map_fragment>', COD); };
    n.customProgramCacheKey = () => 'estampa'; return n;
  };
  scene.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.isMeshStandardMaterial) return; if (!cambio.has(o.material)) cambio.set(o.material, nuevo(o.material)); o.material = cambio.get(o.material); });
  [mat, KMAT].forEach(L => Object.keys(L).forEach(k => { if (cambio.has(L[k])) L[k] = cambio.get(L[k]); }));   // lámparas, soffit y demás se siguen moviendo por su nombre
  if (falta.size) console.warn('[ligera] sin estampa (correr tools/estampas.js): ' + [...falta].join(', '));
  console.info(`[ligera] ${cambio.size} materiales, ${texs.size} estampas`);
  return cambio;
}

/* Los muebles van unidos por material en mallas de una planta entera: con que asome una pieza se dibujaban todas. Aquí cada malla se divide en
   piezas (el atributo aCtr dice de qué mueble es cada triángulo) y en cada cuadro solo se mandan las que están a la vista y no se ven
   más chicas que un par de pixeles. La malla sigue siendo una: los tramos visibles van en una sola orden (WEBGL_multi_draw). */
export function recorta({ THREE: T, renderer, raices }) {
  const gl = renderer.getContext(), multi = gl.getExtension('WEBGL_multi_draw'), dibuja = gl.drawElements.bind(gl), E = { tri: 0, mallas: 0, piezas: 0, minimo: .0035, fondo: -1e9 }; let tramos = null;
  gl.drawElements = function (modo, n, tipo, ini) {
    if (!tramos) { E.tri += modo === 4 ? n / 3 : 0; return dibuja(modo, n, tipo, ini); }
    const { c, o, k } = tramos; if (!k) return; for (let i = 0; i < k; i++) E.tri += c[i] / 3;
    if (multi) multi.multiDrawElementsWEBGL(modo, c, 0, tipo, o, 0, k); else for (let i = 0; i < k; i++) dibuja(modo, c[i], tipo, o[i]);
  };
  const tronco = new T.Frustum(), mv = new T.Matrix4(), ojo = new T.Vector3(), esf = new T.Sphere(); let foto = null, cuadro = -1;
  raices.forEach(raiz => raiz.children.forEach(me => {
    const g = me.geometry, ix = g && g.index, ct = g && g.attributes.aCtr; if (!me.isMesh || me.isInstancedMesh || me.userData.silueta || !ix || !ct || ix.count < 3000) return;
    const a = ct.array, p = g.attributes.position.array, id = ix.array, L = []; let q = null;
    for (let i = 0; i < ix.count; i += 3) { const v = id[i] * 4;
      if (!q || q.x !== a[v] || q.y !== a[v + 1] || q.z !== a[v + 2] || i - q.i >= 9000) { q = { i, n: 0, x: a[v], y: a[v + 1], z: a[v + 2], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }; L.push(q); }
      q.n += 3; for (let j = 0; j < 3; j++) { const w = id[i + j] * 3; for (let k = 0; k < 3; k++) { const u = p[w + k]; if (u < q.b[k]) q.b[k] = u; if (u > q.b[k + 3]) q.b[k + 3] = u; } } }
    if (L.length < 2) return;
    const N = L.length, S = new Float32Array(N * 4), by = id.BYTES_PER_ELEMENT, t = { c: new Int32Array(N), o: new Int32Array(N), k: 0 }; let hecho = -1, cam = null;
    L.forEach(({ b }, i) => { S[i * 4] = (b[0] + b[3]) / 2; S[i * 4 + 1] = (b[1] + b[4]) / 2; S[i * 4 + 2] = (b[2] + b[5]) / 2; S[i * 4 + 3] = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2; });
    E.mallas++; E.piezas += N; const antes = me.onBeforeRender, luego = me.onAfterRender;
    me.onBeforeRender = function (r, s, c, ...z) { antes.call(this, r, s, c, ...z);
      if (hecho !== r.info.render.frame || cam !== c) { hecho = r.info.render.frame; cam = c;
        if (cuadro !== hecho || foto !== c) { cuadro = hecho; foto = c; tronco.setFromProjectionMatrix(mv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); ojo.setFromMatrixPosition(c.matrixWorld); }
        const e = me.matrixWorld.elements, min = E.minimo / c.projectionMatrix.elements[5]; t.k = 0; let fin = -1;   // las raíces solo se trasladan: basta sumar
        for (let i = 0; i < N; i++) { const o = i * 4; esf.center.set(S[o] + e[12], S[o + 1] + e[13], S[o + 2] + e[14]); esf.radius = S[o + 3];
          if (esf.center.z + esf.radius < E.fondo || !tronco.intersectsSphere(esf)) continue; const d = esf.center.distanceTo(ojo); if (esf.radius < min * d * Math.min(4, 1 + Math.max(0, d - 8) * .4)) continue;   // de lejos (calle, dron) se perdona más: son adornos detrás de una ventana
          if (fin === L[i].i) t.c[t.k - 1] += L[i].n; else { t.o[t.k] = L[i].i * by; t.c[t.k++] = L[i].n; } fin = L[i].i + L[i].n; } }
      tramos = t; };
    me.onAfterRender = function (...z) { tramos = null; luego.apply(this, z); };
  }));
  console.info(`[ligera] ${E.mallas} mallas en ${E.piezas} piezas${multi ? '' : ' (sin multi_draw)'}`);
  return E;
}
