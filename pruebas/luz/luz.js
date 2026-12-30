/* Luz calculada de Casa Ensenada: lo que se ve en la pagina
   ------------------------------------------------------------------------------------------------
   El horno (tools/horno.js) guarda, por hora del dia, todo lo que NO es sol directo: cielo, rebotes y lamparas.
   Aqui se carga y se monta sobre los materiales que ya existen.

   const LZ = await montarLuz(ctx, 'dorada')      null si falta un archivo o la geometria no coincide: queda la luz de siempre
   LZ.carga(hora)                                 promesa: baja y prepara una hora (la de llegada, antes del fundido)
   LZ.lista(hora)                                 ya esta en la tarjeta de video?
   LZ.mezcla(horaA, horaB, t)                     fundido entre dos horas ya cargadas (t de 0 a 1)
   LZ.parche(material)                            monta la luz sobre un material suelto (encima de su onBeforeCompile)
   LZ.cuadro({ lit, de, a, k, fija })             una vez por cuadro: fundido y exposicion del cuarto (o la que diga fija)
   LZ.exposicion(camara)                          factor de exposicion en donde esta la camara
   LZ.brillo                                      factor para focos encendidos y polvo
   LZ.oclusion(gtao)                              deja del GTAO solo el contacto fino (el mapa ya trae la oclusion)

   Cada vertice trae aLuz: su lugar en el mapa. Vale (0, 0) (o falta) donde no hay mapa, y ahi se lee el volumen: por eso un
   mismo material sirve en un muro y en un mueble. */

const URL_BASE = new URL('./', import.meta.url).href;
const LZ_FUERA = .95;   // afuera manda el sol directo, que no esta en el promedio guardado: se expone como si hubiera mas luz
const NIV_Y = [3.12, 6.37], CELDA = .05, GX0 = -.45, GZ0 = -.45, GX = 268, GZ = 420;   // plano de cuartos: 5 cm, tres plantas (igual que PL en tools/horno.js)

export function huella(geo) {
  const a = geo.attributes.position.array, n = geo.attributes.position.count; let h = 2166136261 ^ n, k = 0;
  for (let i = 0; i < n * 3; i++) { h = Math.imul(h ^ Math.round(a[i] * 1000), 16777619); k = Math.imul(k + (h >>> 15), 2246822519) ^ h; }
  return (h >>> 0).toString(16) + (k >>> 0).toString(16) + '_' + n + '_' + (geo.index ? geo.index.count : 0);
}

async function baja(nombre, sello, crudo) {
  const r = await fetch(URL_BASE + nombre + (sello ? '?' + sello : '')); if (!r.ok) throw Error(nombre + ': ' + r.status);
  const b = await r.arrayBuffer(), v = new DataView(b); if (v.getUint32(0) !== 0x4c555a31) throw Error(nombre + ': no es un archivo de luz');
  const n = v.getUint32(4, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), o = {};
  await Promise.all(j.partes.map(async ([k, t, i, l]) => { const d = new Uint8Array(b, 8 + n + i, l);
    o[k] = crudo ? d : t === 'gz' ? await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : await createImageBitmap(new Blob([d], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }));
  return Object.assign(j, { d: o });
}
async function pixeles(im, rato) {   // por franjas, para no detener la imagen
  const w = im.width, H = 64, o = new Uint8ClampedArray(w * im.height * 4), c = new OffscreenCanvas(w, H), g = c.getContext('2d', { alpha: false, willReadFrequently: true });
  for (let y = 0; y < im.height; y += H) { const h = Math.min(H, im.height - y); g.drawImage(im, 0, y, w, h, 0, 0, w, h); o.set(g.getImageData(0, 0, w, h).data, y * w * 4); await rato(); } return o;
}

/* ---------- sombreador ---------- */
const VERT = 'attribute vec2 aLuz; varying vec2 vLzUv; varying vec3 vLzP;\n';
const FRAG = /* glsl */`
varying vec2 vLzUv; varying vec3 vLzP;
uniform highp sampler2D uLzMapa, uLzMapa2, uLzTabla, uLzRef, uLzRef2; uniform highp sampler3D uLzVol, uLzVol2;
uniform sampler2D uLzReb; uniform float uLzRb, uLzG, uLzSol, uLzEm;   // estudio solar: rebote del sol, peso de las capas y sol dentro de los cuartos
uniform float uLzK, uLzT, uLzX, uLzP, uLzAf, uLzAd; float lzAfuera = 1.0; uniform vec4 uLzDim; uniform vec4 uLzRD;
vec3 lzF = vec3(1.0);   // lo que queda de cada capa con las puertas como estan (primera, segunda, rebote)
float lzLu(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec4 lzFila(int c, int k) { ivec2 o = ivec2(k * 4, ${GZ * 3} + c); return vec4(texelFetch(uLzTabla, o, 0).r, texelFetch(uLzTabla, o + ivec2(1, 0), 0).r, texelFetch(uLzTabla, o + ivec2(2, 0), 0).r, texelFetch(uLzTabla, o + ivec2(3, 0), 0).r); }
// en que cuarto esta un punto (x), cual es el vecino sin muro de por medio (y) y cuanto pesa (z)
vec3 lzCuarto(vec3 p) {
  int niv = p.y < ${NIV_Y[0].toFixed(2)} ? 0 : p.y < ${NIV_Y[1].toFixed(2)} ? 1 : 2; ivec2 g = ivec2(floor((p.xz - uLzDim.xy) / ${CELDA.toFixed(3)}));
  if (g.x < 0 || g.y < 0 || g.x >= ${GX} || g.y >= ${GZ}) return vec3(uLzDim.z, uLzDim.z, 0.0);
  float v = texelFetch(uLzTabla, ivec2(g.x, g.y + niv * ${GZ}), 0).r, w = floor(v / 16384.0); v -= w * 16384.0; float b = floor(v / 128.0); return vec3(v - b * 128.0, b, w / 255.0);
}
struct LzV { vec4 r, g, b; };
LzV lzVolumen(int c, vec3 p) {
  vec4 a = lzFila(c, 0), s = lzFila(c, 1), o = lzFila(c, 2);   // a: primer punto; s: 1/paso; o: lugar y tamano en el atlas
  vec3 q = clamp((p - a.xyz) * s.xyz, vec3(0.0), vec3(o.z - 1.0, uLzRD.w - 1.0, o.w - 1.0)) + 0.5;
  float f = 0.0; if (c == int(uLzDim.z)) { vec3 b = q - (p - a.xyz) * s.xyz - 0.5; f = smoothstep(0.0, 4.0, length(b.xz)); }   // mas alla de la rejilla de afuera la orilla se estiraba en vetas por el suelo: ahi solo queda el cielo abierto
  vec3 z = vec3(textureSize(uLzVol, 0)), u = vec3((o.x + q.x) / z.x, (o.y + q.z) / z.y, q.y / z.z), d = vec3(0.0, 0.0, uLzRD.w / z.z);
  LzV v = LzV(textureLod(uLzVol, u, 0.0), textureLod(uLzVol, u + d, 0.0), textureLod(uLzVol, u + d * 2.0, 0.0)); v.r *= lzF.x; v.g *= lzF.x; v.b *= lzF.x;
  if (uLzT > 0.0) { v.r = mix(v.r, textureLod(uLzVol2, u, 0.0) * lzF.y, uLzT); v.g = mix(v.g, textureLod(uLzVol2, u + d, 0.0) * lzF.y, uLzT); v.b = mix(v.b, textureLod(uLzVol2, u + d * 2.0, 0.0) * lzF.y, uLzT); }
  if (f > 0.0) { u = vec3((o.x + 0.5) / z.x, (o.y + 0.5) / z.y, (uLzRD.w - 0.5) / z.z); LzV w = LzV(textureLod(uLzVol, u, 0.0), textureLod(uLzVol, u + d, 0.0), textureLod(uLzVol, u + d * 2.0, 0.0));
    if (uLzT > 0.0) { w.r = mix(w.r, textureLod(uLzVol2, u, 0.0), uLzT); w.g = mix(w.g, textureLod(uLzVol2, u + d, 0.0), uLzT); w.b = mix(w.b, textureLod(uLzVol2, u + d * 2.0, 0.0), uLzT); }
    v.r = mix(v.r, w.r, f); v.g = mix(v.g, w.g, f); v.b = mix(v.b, w.b, f); }
  return v;
}
vec3 lzE(LzV v, vec3 n) { vec3 c = vec3(v.r.x, v.g.x, v.b.x), e = c + vec3(dot(v.r.yzw, n), dot(v.g.yzw, n), dot(v.b.yzw, n)); float k = lzLu(e) / max(lzLu(c), 1e-7);
  return mix(c * max(k, 0.22), max(e, c * 0.12), smoothstep(0.35, 0.9, k)); }   // de espaldas a una lámpara el azul se apagaba antes que el rojo y quedaban manchas cafés
// rebote del sol (solo en el estudio solar): capas del volumen una bajo otra; a la izquierda la luz media, a la derecha hacia donde viene
vec3 lzRebote(int c, vec3 p, vec3 n) {
  vec4 a = lzFila(c, 0), s = lzFila(c, 1), o = lzFila(c, 2); vec3 q0 = (p - a.xyz) * s.xyz, q = clamp(q0, vec3(0.0), vec3(o.z - 1.0, uLzRD.w - 1.0, o.w - 1.0)); float f = c == int(uLzDim.z) ? 1.0 - smoothstep(0.0, 4.0, length((q - q0).xz)) : 1.0;
  vec2 z = vec2(textureSize(uLzReb, 0)), u = vec2(o.x + q.x + 0.5, o.y + q.z + 0.5) / z; float h = 1.0 / uLzRD.w, y0 = floor(q.y), t = q.y - y0; vec2 u0 = u + vec2(0.0, y0 * h), u1 = u + vec2(0.0, min(y0 + 1.0, uLzRD.w - 1.0) * h), d = vec2(0.5, 0.0);
  vec3 e = mix(textureLod(uLzReb, u0, 0.0).rgb, textureLod(uLzReb, u1, 0.0).rgb, t), v = mix(textureLod(uLzReb, u0 + d, 0.0).rgb, textureLod(uLzReb, u1 + d, 0.0).rgb, t); return e * max(1.0 + dot(v, n) / max(lzLu(e), 1e-7), 0.12) * (uLzRb * f * lzF.z);
}
vec3 lzNivel(vec2 e, float c, float l) {
  float N = uLzRD.x, M = N * exp2(-l), X = l < 0.5 ? 0.0 : N, Y = l < 0.5 ? 0.0 : N - N * exp2(1.0 - l); vec2 t = (vec2(X, c * N + Y) + 1.0 + e * (M - 2.0)) * vec2(1.0 / (N * 2.0), uLzRD.z);
  vec3 r = textureLod(uLzRef, t, 0.0).rgb * lzF.x; if (uLzT > 0.0) r = mix(r, textureLod(uLzRef2, t, 0.0).rgb * lzF.y, uLzT); return r * uLzG;
}
vec2 lzOct(vec3 d) { vec3 n = d / (abs(d.x) + abs(d.y) + abs(d.z)); vec2 e = n.xz; if (n.y < 0.0) e = (1.0 - abs(n.zx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.z >= 0.0 ? 1.0 : -1.0); return e * 0.5 + 0.5; }
// reflejo del cuarto con el rayo llevado hasta sus muros (correccion de paralaje)
vec3 lzRefleja(int c, vec3 p, vec3 d, float rug) {
  vec4 a = lzFila(c, 3), b = lzFila(c, 4), o = lzFila(c, 5);
  if (a.w > 0.5) { vec3 q = clamp(p, a.xyz + 0.01, b.xyz - 0.01), i = 1.0 / mix(vec3(1e-4), d, step(vec3(1e-4), abs(d))), t0 = (a.xyz - q) * i, t1 = (b.xyz - q) * i, m = max(t0, t1); d = q + d * min(min(m.x, m.y), m.z) - o.xyz; }
  float l = clamp(rug, 0.0, 1.0) * (uLzRD.y - 1.0), l0 = floor(l); vec2 e = lzOct(d); vec3 r = lzNivel(e, float(c), l0); if (l > l0) r = mix(r, lzNivel(e, float(c), l0 + 1.0), l - l0); return r;
}
`;
const CUERPO = /* glsl */`
{
  float lzK = uLzK * LZ_S;
  if (lzK < 0.999) {
    #include <lights_fragment_maps>
  }
  if (lzK > 0.001) {
    vec3 lzN = inverseTransformDirection(normal, viewMatrix), lzG = inverseTransformDirection(nonPerturbedNormal, viewMatrix), lzW = inverseTransformDirection(geometryViewDir, viewMatrix);
    vec3 lzD = lzCuarto(vLzP + lzG * 0.07); int lzC = int(lzD.x + 0.5), lzB = int(lzD.y + 0.5); if (vLzP.y > lzFila(lzC, 4).y + 0.12) { lzC = int(uLzDim.z); lzD.z = 0.0; }
    lzF = 1.0 - vec3(lzFila(lzC, 0).w, lzFila(lzC, 1).w, lzFila(lzC, 4).w); if (lzD.z > 0.01) lzF = mix(lzF, 1.0 - vec3(lzFila(lzB, 0).w, lzFila(lzB, 1).w, lzFila(lzB, 4).w), lzD.z);   // de un cuarto a otro sin puerta, sin escalon
    LzV lzV0 = lzVolumen(lzC, vLzP + lzG * 0.1); vec3 lzI = lzE(lzV0, lzN);
    if (vLzUv.x > 1e-5) {
      vec3 m = textureLod(uLzMapa, vLzUv, 0.0).rgb * lzF.x; if (uLzT > 0.0) { vec2 lzH = 0.5 / vec2(textureSize(uLzMapa2, 0)), lzJ = vec2(lzH.x, -lzH.y);   // cuatro lecturas: junto a una tira de luz la orilla salía en zigzag
        m = mix(m, 0.25 * lzF.y * (textureLod(uLzMapa2, vLzUv + lzH, 0.0).rgb + textureLod(uLzMapa2, vLzUv - lzH, 0.0).rgb + textureLod(uLzMapa2, vLzUv + lzJ, 0.0).rgb + textureLod(uLzMapa2, vLzUv - lzJ, 0.0).rgb), uLzT); }
      lzI = m * clamp(lzLu(lzI) / max(lzLu(lzE(lzV0, lzG)), 1e-4), 0.55, 1.5);   // el relieve del material voltea la luz que llega
    }
    lzI *= uLzG; if (uLzRb > 0.0) lzI += lzRebote(lzC, vLzP + lzG * 0.1, lzN);
    { float f = lzFila(lzC, 5).w; if (lzD.z > 0.01) f = mix(f, lzFila(lzB, 5).w, lzD.z); float so = mix(uLzSol, 1.0, f); reflectedLight.directDiffuse *= so; reflectedLight.directSpecular *= so; lzAfuera = mix(1.0, mix(uLzAd, uLzAf, f), lzK); }   // desde adentro, lo de afuera se expone como en una foto de interiores: la ventana no se quema
    float lzR = material.roughness, lzQ = clamp(lzLu(lzI) / max(3.14159 * lzLu(lzNivel(lzOct(lzG), float(lzC), uLzRD.y - 1.0)), 1e-4), 0.2, 1.5);
    vec3 lzRd = reflect(-lzW, lzN), lzS = lzRefleja(lzC, vLzP, lzRd, lzR); if (lzD.z > 0.01) lzS = mix(lzS, lzRefleja(lzB, vLzP, lzRd, lzR), lzD.z); lzS *= mix(1.0, lzQ, smoothstep(0.08, 0.5, lzR));   // un rincon oscuro tampoco refleja
    { float x = lzLu(lzI) * uLzX; if (x > 1.0) lzI *= (1.0 + log(x)) / x; }   // junto a una lampara la luz se comprime, como en una foto revelada: no se quema el muro
    irradiance *= 1.0 - lzK; iblIrradiance = mix(iblIrradiance, lzI * LZ_D, lzK); radiance = mix(radiance, lzS * mix(0.45, 1.0, LZ_D), lzK);
    #ifdef USE_CLEARCOAT
      clearcoatRadiance = mix(clearcoatRadiance, lzRefleja(lzC, vLzP, reflect(-lzW, inverseTransformDirection(geometryClearcoatNormal, viewMatrix)), material.clearcoatRoughness) * mix(1.0, lzQ, 0.35), lzK);
    #endif
  }
}`;

export async function montarLuz(ctx, hora) {
  try { return await monta(ctx, hora); } catch (e) { console.warn('[luz] sin luz calculada, queda la de respaldo:', e.message); return null; }
}

async function monta(ctx, hora0) {
  const { THREE: T, scene, renderer, CX, CZ, MOBILE } = ctx, casa = await baja('casa.bin'), { W, H } = casa, Q = casa.cuartos;
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) throw Error('la tarjeta no dibuja en punto flotante');

  /* ---------- UV2 por malla, solo si la geometria es la misma que se horneo ---------- */
  const I = new Uint32Array(casa.d.I), UV = new Uint16Array(casa.d.Q), DU = new Uint32Array(casa.d.dup), CA = new Uint32Array(casa.d.cam), lib = new Map(); let pi = 0, pd = 0, pc = 0;
  casa.mallas.forEach(([h, n, d, c]) => { if (!lib.has(h)) lib.set(h, []); lib.get(h).push([pi, n, pd, d, pc, c]); pi += n; pd += d; pc += c; });
  const cand = [], tam = new Set(casa.mallas.map(m => m[0].slice(m[0].indexOf('_')))), fuera = new Set(ctx.fuera || []);
  scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material.isMeshStandardMaterial && tam.has('_' + o.geometry.attributes.position.count + '_' + (o.geometry.index ? o.geometry.index.count : 0))) cand.push(o); });
  const pares = cand.map(o => { const l = lib.get(huella(o.geometry)); return l && l.length ? [o, l.shift()] : null; }).filter(Boolean);
  if (pares.length < casa.mallas.length) {
    const falta = casa.mallas.length - pares.length; console.warn(`[luz] ${falta} de ${casa.mallas.length} mallas cambiaron desde el horneado: hay que volver a hornear (luz/INTEGRACION.md).`);
    if (falta > casa.mallas.length * .15) throw Error('la geometria no coincide con luz/casa.bin');
  }
  pares.forEach(([o, [a, n, d, dn, c, cn]]) => {
    const g = o.geometry; let nv = g.attributes.position.count;
    if (dn) { for (const k of Object.keys(g.attributes)) { const at = g.attributes[k], s = at.itemSize, b = new at.array.constructor((nv + dn) * s); b.set(at.array); for (let i = 0; i < dn; i++) for (let j = 0; j < s; j++) b[(nv + i) * s + j] = at.array[DU[d + i] * s + j]; g.setAttribute(k, new T.BufferAttribute(b, s, at.normalized)); }
      nv += dn; const id = nv > 65535 && g.index.array.BYTES_PER_ELEMENT < 4 ? new Uint32Array(g.index.array) : g.index.array; for (let i = 0; i < cn; i += 2) id[CA[c + i]] = CA[c + i + 1]; g.setIndex(new T.BufferAttribute(id, 1)); }
    const u = new Uint16Array(nv * 2); let v = 0; for (let i = 0; i < n; i++) { v += I[a + i]; u[v * 2] = UV[(a + i) * 2]; u[v * 2 + 1] = UV[(a + i) * 2 + 1]; }
    g.setAttribute('aLuz', new T.BufferAttribute(u, 2, true)); g.userData.luz = true;
  });

  /* ---------- plano de cuartos y su tabla en una sola textura ---------- */
  if (casa.pl.join() !== [GX, GZ, CELDA, GX0, GZ0].join()) throw Error('el plano de cuartos es de otra version');
  const tab = new Float32Array(GX * (GZ * 3 + Q.length)); const plano0 = new Float32Array(casa.d.plano); tab.set(plano0);
  Q.forEach((q, c) => { const o = (GZ * 3 + c) * GX, m = .085; tab.set([...q.p, 0, 1 / q.s[0], 1 / q.s[1], 1 / q.s[2], 0, q.o[0], q.o[1], q.g[0], q.g[1], q.a[0] + m, q.a[1], q.a[2] + m, q.d, q.b[0] - m, q.e ? 1e3 : q.b[1], q.b[2] - m, 0, ...q.ojo, q.ab || q.e ? 1 : 0], o); });
  const tabla = new T.DataTexture(tab, GX, GZ * 3 + Q.length, T.RedFormat, T.FloatType); tabla.needsUpdate = true;

  /* ---------- puertas cerradas: cuanta luz indirecta pierde cada cuarto (luz/puertas.json) ----------
     una[capa][puerta][cuarto]: lo que se pierde al cerrar solo esa; todas[capa][cuarto]: al cerrar todas. Dos puertas que alumbran el mismo
     cuarto se suman; dos en fila (la del vestidor y la del bano) no pueden quitar mas que las dos juntas. */
  let PT = null, ptFirma = '', ptModo = -1, ptK = null; const PERD = [0, 1, 2, 3].map(() => new Float32Array(Q.length)), planoT = MOBILE ? 6 : 20;
  fetch(URL_BASE + 'puertas.json?' + casa.sello).then(r => r.ok ? r.json() : null).then(j => { if (!j || j.sello !== casa.sello) return console.warn('[luz] puertas.json es de otro horneado: al cerrar una puerta solo cambia el sol directo'); PT = j; ptFirma = ''; }).catch(() => {});
  function puertas(L) {
    const f = L.map(p => Math.round(p.k * planoT)).join(); if (f === ptFirma) return; const primera = !ptFirma && !L.some(p => p.k); ptFirma = f; if (primera) return; ptK = L;
    if (PT) { const g = PT.ids.map(id => { const p = L.find(q => q.id === id); return p ? 1 - Math.min(1, (1 - p.k) * 1.7) : 0; }), todas = Math.min(...g);   // media hoja abierta ya deja pasar casi todo
      PERD.forEach((o, c) => { for (let r = 0; r < Q.length; r++) { const a = PT.todas[c][r]; let s = 0, x = 0; g.forEach((k, d) => { const v = PT.una[c][d][r]; s += v; x += v * k; }); o[r] = Math.max(0, Math.min(.9995, s < .02 ? a * todas : s >= a ? Math.min(a, x) : x + (a - s) * (x / s) ** 2)); } }); }
    L.forEach(p => { const no = p.k > .5; if (p.lzNo === no) return; p.lzNo = no;   // con la puerta cerrada, el cuarto del otro lado ya no se asoma en la orilla de este
      if (!p.lzCe) { const n = p.nivel, [a, b] = p.cerrada, ux = (b[0] - a[0]) / p.w, uy = (b[1] - a[1]) / p.w, ce = [], de = [new Set(), new Set()];
        for (let j = Math.max(0, Math.floor((p.cy - 1 - GZ0) / CELDA)); j <= Math.min(GZ - 1, (p.cy + 1 - GZ0) / CELDA); j++) for (let i = Math.max(0, Math.floor((p.cx - 1 - GX0) / CELDA)); i <= Math.min(GX - 1, (p.cx + 1 - GX0) / CELDA); i++) {
          const dx = GX0 + (i + .5) * CELDA - p.cx, dy = GZ0 + (j + .5) * CELDA - p.cy, s = dx * uy - dy * ux; if (Math.abs(dx * ux + dy * uy) > p.w / 2 + .12 || Math.abs(s) > .8) continue;
          const o = (n * GZ + j) * GX + i, l = s > 0 ? 1 : 0; ce.push([o, l]); if (Math.abs(s) > .12) de[l].add(plano0[o] % 128); }
        p.lzCe = ce.filter(([o, l]) => { const w = Math.floor(plano0[o] / 128) % 128; return de[1 - l].has(w) && !de[l].has(w) || de[1 - l].has(plano0[o] % 128) && !de[l].has(plano0[o] % 128); }).map(q => q[0]); }
      p.lzCe.forEach(o => { tab[o] = no ? plano0[o] % 16384 : plano0[o]; }); });
    ptModo = -1;
  }
  function ponPerdida(m) {   // m = 0: hora completa; 1: estudio solar por capas
    if (ptModo === m || !ptK) return; ptModo = m; const [a, b, c] = m ? [1, 2, 3] : [0, 0, 0]; for (let r = 0; r < Q.length; r++) { const o = (GZ * 3 + r) * GX; tab[o + 3] = PERD[a][r]; tab[o + 7] = PERD[b][r]; tab[o + 19] = PERD[c][r]; } tabla.needsUpdate = true;
  }
  const queda = (c, r) => 1 - PERD[c][r];

  /* ---------- decodificador del mapa: dibuja cada carta con su rango y borra los escalones de 8 bits ---------- */
  const ca = new Uint16Array(casa.d.cartas), nc = ca.length / 4, esc = MOBILE ? .5 : 1, decG = new T.InstancedBufferGeometry(); decG.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); decG.setIndex([0, 1, 2, 0, 2, 3]); decG.instanceCount = nc;
  decG.setAttribute('aR', new T.InstancedBufferAttribute(Float32Array.from(ca), 4));
  const decM = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { tY: { value: null }, tK: { value: null }, uT: { value: new T.Vector2(W, H) }, uE: { value: 1 / esc } },
    vertexShader: 'in vec4 aR; in vec2 aL; uniform vec2 uT; flat out vec4 vR; flat out vec2 vL; void main() { vR = aR; vL = aL; vec2 p = (aR.xy + position.xy * aR.zw) / uT * 2.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }',
    fragmentShader: `precision highp float; uniform sampler2D tY, tK; uniform vec2 uT; uniform float uE; flat in vec4 vR; flat in vec2 vL; out vec4 o;
      void main() { vec2 q = gl_FragCoord.xy * uE; ivec2 a = ivec2(vR.xy), b = a + ivec2(vR.zw) - 1, c = clamp(ivec2(floor(q)), a, b); float y = texelFetch(tY, c, 0).r, s = y * 2.0, w = 2.0;
        for (int i = 0; i < 20; i++) { float t = float(i) * 2.39996, r = 0.8 + 0.42 * float(i); float v = texelFetch(tY, clamp(c + ivec2(round(vec2(cos(t), sin(t)) * r)), a, b), 0).r, k = 1.0 - smoothstep(1.2 / 255.0, 2.6 / 255.0, abs(v - y)); s += v * k; w += k; }
        float Y = exp2(mix(vL.x, vL.y, s / w)); vec2 k = textureLod(tK, clamp(q, vR.xy + 1.0, vR.xy + vR.zw - 1.0) / uT, 0.0).rg; vec3 h = vec3(k.r * 0.62 + 0.08, k.g * 0.52 + 0.08, 0.0); h.b = max(1.0 - h.r - h.g, 0.004);
        o = vec4(h * (Y / dot(h, vec3(0.2126, 0.7152, 0.0722))), 1.0); }` });
  const decQ = new T.Mesh(decG, decM), decC = new T.Camera(), decS = new T.Scene(); decQ.frustumCulled = false; decS.add(decQ);
  const tex8 = (im, f) => { const t = new T.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = f; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t; };

  const HF = (() => { const d = T.DataUtils.toHalfFloat; return d; })(), exp2T = (lo, hi) => { const t = new Float32Array(256); for (let i = 0; i < 256; i++) t[i] = 2 ** (lo + (hi - lo) * i / 255); return t; };
  // el trabajo de preparar una hora se reparte en ratos de 3 ms: cambiar de hora no detiene la imagen
  let reloj = 0; const rato = async (ms = 3) => { if (performance.now() - reloj > ms) { await new Promise(r => setTimeout(r, 0)); reloj = performance.now(); } }, suelta = async () => { await new Promise(r => setTimeout(r, 8)); reloj = performance.now(); };
  async function volumen(h) {
    const [vw, vh, NY] = casa.vol, p = await pixeles(h.d.V, rato), pw = vw * 4, out = new Uint16Array(vw * vh * NY * 3 * 4), cap = vw * vh * NY;
    await suelta(); for (const [c, q] of Q.entries()) { const L = exp2T(h.vr[c * 2], h.vr[c * 2 + 1]); for (let y = 0; y < NY; y++, await rato()) for (let z = 0; z < q.g[1]; z++) for (let x = 0; x < q.g[0]; x++) { const s = ((y * vh + q.o[1] + z) * pw + q.o[0] + x) * 4, d = (y * vh + q.o[1] + z) * vw + q.o[0] + x;
      for (let a = 0; a < 3; a++) { const c0 = L[p[s + a]], o = (d + a * cap) * 4; out[o] = HF(c0); for (let j = 1; j < 4; j++) out[o + j] = HF((p[s + j * vw * 4 + a] / 255 - .5) * 4.1 * c0); } } }
    const t = new T.Data3DTexture(out, vw, vh, NY * 3); t.type = T.HalfFloatType; t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }
  async function reflejos(h) {
    const im = h.d.R, p = await pixeles(im, rato), N = casa.ref[0], w = im.width, out = new Uint16Array(w * im.height * 4), L = new Uint16Array(256);
    await suelta(); for (let c = 0; c < Q.length; c++) { exp2T(h.rr[c * 2], h.rr[c * 2 + 1]).forEach((v, i) => { L[i] = HF(v); }); for (let i = c * N * w * 4, e = (c + 1) * N * w * 4; i < e; i++) out[i] = L[p[i]]; await rato(); }
    const t = new T.DataTexture(out, w, im.height, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
  }

  /* ---------- horas: dos lugares en la tarjeta (la que se ve y la que llega) ---------- */
  const lugar = [null, null], bajadas = new Map(); let turno = 0;
  const U = { uLzMapa: { value: null }, uLzMapa2: { value: null }, uLzVol: { value: null }, uLzVol2: { value: null }, uLzRef: { value: null }, uLzRef2: { value: null }, uLzTabla: { value: tabla }, uLzK: { value: 1 }, uLzT: { value: 0 }, uLzX: { value: .3 }, uLzP: { value: 1 }, uLzAf: { value: 1 }, uLzAd: { value: 1 }, uLzG: { value: 1 }, uLzRb: { value: 0 }, uLzSol: { value: 1 }, uLzEm: { value: 1 }, uLzReb: { value: null },
    uLzDim: { value: new T.Vector4(GX0 - CX, GZ0 - CZ, Q.length - 1, 0) }, uLzRD: { value: new T.Vector4(casa.ref[0], casa.ref[1], 1 / (casa.ref[0] * Q.length), casa.vol[2]) } };
  const lista = h => lugar.some(l => l && l.hora === h);
  let fila = Promise.resolve(); const carga = (h, fija) => { const t = fila.then(() => prepara(h, fija)); fila = t.catch(() => {}); return t; };   // de una en una
  async function prepara(h, fija) {
    if (lista(h)) return; if (!bajadas.has(h)) bajadas.set(h, baja(h + '.bin', casa.sello)); let d; try { d = await bajadas.get(h); } catch (e) { bajadas.delete(h); throw e; }
    if (d.sello !== casa.sello) throw Error(h + '.bin es de otro horneado'); if (lista(h)) return;
    const i = lugar[0] ? (lugar[0].hora === fija ? 1 : lugar[1] && lugar[1].hora === fija ? 0 : lugar[1] ? turno : 1) : 0, viejo = lugar[i];
    const rt = viejo ? viejo.rt : new T.WebGLRenderTarget(Math.round(W * esc), Math.round(H * esc), { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false, colorSpace: T.NoColorSpace });
    const vol = await volumen(d); await suelta(); renderer.initTexture(vol); const ref = await reflejos(d); await suelta(); renderer.initTexture(ref); await suelta();
    if (viejo) { viejo.hora = ''; viejo.vol.dispose(); viejo.ref.dispose(); } decG.setAttribute('aL', new T.InstancedBufferAttribute(new Float32Array(d.d.rg), 2));
    const y = tex8(d.d.Y, T.NearestFilter), k = tex8(d.d.K, T.LinearFilter); decM.uniforms.tY.value = y; decM.uniforms.tK.value = k; if (lugar[0]) { renderer.initTexture(y); await suelta(); renderer.initTexture(k); await suelta(); } const r0 = renderer.getRenderTarget(), tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(decS, decC); renderer.setRenderTarget(r0); renderer.toneMapping = tm; y.dispose(); k.dispose();
    lugar[i] = { hora: h, rt, vol, ref, medias: d.medias, med: d.medias.map((v, i) => Math.log(Math.max(v, 1e-3)) + (Q[i].ab ? LZ_FUERA : 0)) }; turno = 1 - i;
  }

  /* ---------- estudio solar: cielo + luces + rebote del sol, cada uno con su fuerza (sol_*.bin, horneados con horas=capas) ---------- */
  const [rvw, rvh, rNY] = casa.vol, K_MAX = 5; let reb = null, rebPide = null, rebCiclo = 0, capasOn = false;
  async function traeRebote() {
    const d = await baja('sol_rebote.bin', casa.sello, true); if (d.sello !== casa.sello) throw Error('sol_rebote.bin es de otro horneado');
    const nada = new T.DataTexture(new Uint8Array(4), 1, 1); nada.needsUpdate = true; const U8 = { uP: { value: Array(K_MAX).fill(0) }, uH: { value: Array(K_MAX).fill(0) }, uZ: { value: rvw } }; for (let i = 0; i < K_MAX; i++) U8['t' + i] = { value: nada };
    const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: U8, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `precision highp float; uniform highp sampler2D ${[...Array(K_MAX).keys()].map(i => 't' + i).join(', ')}; uniform float uP[${K_MAX}], uH[${K_MAX}]; uniform int uZ; out vec4 o;
        vec3 una(sampler2D t, float h, bool der, ivec2 p) { vec3 v = texelFetch(t, p, 0).rgb; float a = dot(v, vec3(0.3333)); v = mix(vec3(a), v, smoothstep(0.02, 0.14, min(v.r, min(v.g, v.b)))); vec3 e = exp2((v - 1.0) * ${(d.pasos || 12).toFixed(1)} + h) * smoothstep(0.0, 0.02, a);   // casi a oscuras el dato ya no alcanza para tres colores: sin esto salían manchas de colores
 return der ? (texelFetch(t, p + ivec2(uZ, 0), 0).rgb - 0.5) * 4.1 * dot(e, vec3(0.2126, 0.7152, 0.0722)) : e; }
        void main() { ivec2 p = ivec2(gl_FragCoord.xy); bool der = p.x >= uZ; if (der) p.x -= uZ; vec3 s = vec3(0.0); ${[...Array(K_MAX).keys()].map(i => `if (uP[${i}] > 0.0) s += uP[${i}] * una(t${i}, uH[${i}], der, p);`).join(' ')} o = vec4(s, 1.0); }` });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new T.Mesh(g, m), s = new T.Scene(); q.frustumCulled = false; s.add(q);
    const rt = new T.WebGLRenderTarget(rvw * 2, rvh * rNY, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false, colorSpace: T.NoColorSpace });
    return { pos: d.pos, d: d.d, tex: new Map(), s, m, nada, rt, firma: '', med: new Float32Array(Q.length) };
  }
  function pideTex(i) { const R = reb; let e = R.tex.get(i); if (!e) { R.tex.set(i, e = { t: null, u: 0 }); createImageBitmap(new Blob([R.d['v' + i]], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).then(b => { e.t = tex8(b, T.NearestFilter); R.firma = ''; }); }
    e.u = ++rebCiclo; if (R.tex.size > 10) { let v = null; for (const [k, x] of R.tex) if (x.t && (!v || x.u < v[1].u)) v = [k, x]; if (v && v[1] !== e) { v[1].t.dispose(); v[1].t.image.close && v[1].t.image.close(); R.tex.delete(v[0]); } } return e.t; }
  function apuntaSol(d) {   // mezcla de las posiciones calculadas más cercanas al sol de ahora; el peso llega a cero en la quinta, así no brinca
    const R = reb, f = d.map(v => v.toFixed(3)).join(); if (R.firma === f) return; const L = R.pos.map((p, i) => [Math.acos(Math.min(1, p.d[0] * d[0] + p.d[1] * d[1] + p.d[2] * d[2])), i]).sort((a, b) => a[0] - b[0]).slice(0, K_MAX + 1), r = L[K_MAX][0] + 1e-4;
    const W = L.slice(0, K_MAX).map(([a, i]) => ({ i, t: pideTex(i), w: ((1 - a / r) / (a + .02)) ** 2 })), H = W.filter(w => w.t), s = H.reduce((a, w) => a + w.w, 0); R.firma = f; if (!s) return; R.med.fill(0);
    for (let k = 0; k < K_MAX; k++) { const w = H[k]; R.m.uniforms['t' + k].value = w ? w.t : R.nada; R.m.uniforms.uP.value[k] = w ? w.w / s : 0; R.m.uniforms.uH.value[k] = w ? R.pos[w.i].hi : 0; if (w) R.pos[w.i].med.forEach((v, c) => { R.med[c] += v * w.w / s; }); }
    const r0 = renderer.getRenderTarget(), tm = renderer.toneMapping, sh = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(R.rt); renderer.render(R.s, decC); renderer.setRenderTarget(r0); renderer.toneMapping = tm; renderer.shadowMap.needsUpdate = sh; U.uLzReb.value = R.rt.texture; R.ok = true;
  }
  async function abreCapas(regresa) { capasOn = true; try { rebPide = rebPide || traeRebote(); reb = await rebPide; } catch (e) { rebPide = null; throw e; } if (capasOn) await carga('sol_cielo', regresa); if (capasOn) await carga('sol_luces', 'sol_cielo'); }
  async function cierraCapas(hora) { capasOn = false; await carga(hora, 'sol_cielo'); }
  let ver = null;
  function mezcla(a, b, t) {
    const B = lugar.find(l => l && l.hora === b), A = lugar.find(l => l && l.hora === a); if (!B && !A) return; const p = A && B && A !== B && t < 1 ? A : B || A, q = p === A && B ? B : null; ver = { p, q: q && q !== p ? q : null, t: q && q !== p ? t : 0 };
    U.uLzMapa.value = p.rt.texture; U.uLzVol.value = p.vol; U.uLzRef.value = p.ref; const s = ver.q || p; U.uLzMapa2.value = s.rt.texture; U.uLzVol2.value = s.vol; U.uLzRef2.value = s.ref; U.uLzT.value = ver.t;
  }

  /* ---------- parche sobre los materiales ---------- */
  // la llave de fabrica es el texto de onBeforeCompile: al envolverlo hay que guardar la del original, o materiales distintos comparten programa
  // (la tapa de los muros cortados se quedaba sin su sombreador y no salia)
  const llave = (m, antes, clave) => clave === T.Material.prototype.customProgramCacheKey ? antes.toString() : clave.call(m);
  function parche(m) {
    if (m.userData.luz) return m; m.userData.luz = true; const vidrio = m.transparent && m.opacity < .6 && m.roughness < .4;   // el vidrio limpio casi no difunde: si no, se ve lechoso
    const antes = m.onBeforeCompile, clave = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) { antes.call(this, sh, r); Object.assign(sh.uniforms, U);
      sh.vertexShader = VERT + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vLzUv = aLuz; { vec4 lzp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n lzp = instanceMatrix * lzp;\n#endif\n vLzP = (modelMatrix * lzp).xyz; }');
      const s = /float swS/.test(sh.fragmentShader); sh.fragmentShader = '#define LZ_S ' + (s ? 'swS' : '1.0') + '\n#define LZ_D ' + (vidrio ? '0.12' : '1.0') + '\n' + sh.fragmentShader.replace(/totalEmissiveRadiance \+= (?!paperCol|vec3\(1\.0, 0\.36)([^;]+);/g, 'totalEmissiveRadiance += uLzEm * ($1);').replace(/reflectedLight\.indirectDiffuse \+= material\.diffuseColor \* ([^;]+);/g, 'reflectedLight.indirectDiffuse += material.diffuseColor * uLzEm * $1;').replace('diffuseColor.rgb * .22 +', 'diffuseColor.rgb * .22 * uLzEm +').replace('outgoingLight * 1.15, clamp(fz', '(outgoingLight - reflectedLight.indirectDiffuse * (1. - uLzEm) * .85) * 1.15, clamp(fz').replace('void main() {', FRAG + '\nvoid main() {').replace('#include <lights_fragment_maps>', CUERPO)
        .replace('#include <opaque_fragment>', s ? 'outgoingLight *= mix(uLzP, lzAfuera, swS * (1.0 - clamp(zb.y, 0.0, 1.0)));\n#include <opaque_fragment>' : 'outgoingLight *= lzAfuera;\n#include <opaque_fragment>'); };   // el papel, la tinta y el filo naranja conservan la exposicion del dibujo
    if (MOBILE) { const b = m.onBeforeCompile; m.onBeforeCompile = function (sh, r) { b.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('vec2 lzH = 0.5 /', 'vec2 lzH = 0.0 /').replace('if (l > l0) r = mix(r, lzNivel(e, float(c), l0 + 1.0), l - l0);', '').replace('l0 = floor(l);', 'l0 = floor(l + 0.5);').replace('LzV lzV0 = lzVolumen(lzC, vLzP + lzG * 0.1); vec3 lzI = lzE(lzV0, lzN);', 'vec3 lzI = vec3(0.0); if (vLzUv.x <= 1e-5) lzI = lzE(lzVolumen(lzC, vLzP + lzG * 0.1), lzN);').replace(/lzI = m \* clamp\(.*$/m, 'lzI = m;').replace(/if \(lzD\.z > 0\.01\) lzS = [^;]*;/, ''); }; }   // versión ligera: un solo reflejo por pixel, y donde hay mapa no se lee el volumen
    m.customProgramCacheKey = function () { return llave(this, antes, clave) + '|luz' + (vidrio ? 2 : 1); }; m.needsUpdate = true; return m;
  }
  { const mats = new Set(), walk = o => { if (fuera.has(o)) return; if (o.isMesh && o.material && o.material.isMeshStandardMaterial) mats.add(o.material); o.children.forEach(walk); }; walk(scene); mats.forEach(parche); }

  // marcadores, rotulos, pantallas y lineas de tinta tampoco suben con la exposicion del cuarto
  { const mats = new Set(), walk = o => { if (fuera.has(o)) return; if (o.material && (o.material.isMeshBasicMaterial || o.material.isLineBasicMaterial) && !o.material.userData.luz) mats.add(o.material); o.children.forEach(walk); }; walk(scene);
    mats.forEach(m => { m.userData.luz = true; const antes = m.onBeforeCompile, clave = m.customProgramCacheKey; m.onBeforeCompile = function (sh, r) { antes.call(this, sh, r); sh.uniforms.uLzP = U.uLzP; sh.fragmentShader = 'uniform float uLzP;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb *= uLzP;\n#include <tonemapping_fragment>'); }; m.customProgramCacheKey = function () { return llave(this, antes, clave) + '|luzB'; }; m.needsUpdate = true; }); }

  // el sol directo sigue en vivo y con la exposicion de un cuarto cualquier rendija se quema: la arquitectura proyecta sombra con sus dos
  // caras (solo con la de atras se colaba por la junta del muro con el plafon) y molduras y marcos tambien la reciben
  scene.traverse(o => { if (!o.isMesh || !o.geometry.userData.luz) return; if (o.material.shadowSide === T.BackSide) o.material.shadowSide = T.DoubleSide; o.receiveShadow = true; });
  renderer.shadowMap.needsUpdate = true;

  await carga(hora0); mezcla(hora0, hora0, 1);

  /* ---------- exposicion: el ojo se acostumbra al cuarto. Sale de la luz media de los cuartos cercanos a la camara y un paso adelante */
  const dir = new T.Vector3(), pt = new T.Vector3();
  const media = (l, p) => { let s = 0, w = 0; for (let c = 0; c < Q.length - 1; c++) { const q = Q[c], d = Math.hypot(Math.max(q.a[0] - p.x, 0, p.x - q.b[0]), Math.max(q.a[1] - p.y, 0, p.y - q.b[1]) * 2, Math.max(q.a[2] - p.z, 0, p.z - q.b[2])); if (d > .9) continue; const k = (1 - d / .9) ** 2; s += (l.med[c] + (l.rt ? Math.log(queda(0, c)) : 0)) * k; w += k; } const e = Math.max(0, .02 - w); return (s + l.med[Q.length - 1] * e) / (w + e); };
  function exposicion(cam) { if (!ver) return 1; cam.getWorldDirection(dir); let s = 0; for (const d of [0, 1.2, 2.4]) { pt.copy(cam.position).addScaledVector(dir, d); s += ver.q ? media(ver.p, pt) * (1 - ver.t) + media(ver.q, pt) * ver.t : media(ver.p, pt); } return Math.exp(-(s / 3) * LZ.adapta) * LZ.clave; }

  /* exposición del estudio solar: la vista se acostumbra a la luz que hay, pero no del todo. De día el cuarto queda más oscuro que el patio, y
     de noche, sin luces, queda oscuro. Las cuentas van en la misma escala que el sol: 5 = 127 500 lux */
  const curva = (b, tope) => Math.min(tope, LZ.SOL.y0 * (LZ.SOL.b0 / Math.max(b, 1e-7)) ** LZ.SOL.a);
  const ABIERTOS = { med: Q.map(q => q.ab || q.e ? 1 : 0) };
  function cuadroSol({ sol, dir: ds, cielo, luces, lit = 1 }) {
    ponPerdida(1); const S = lugar.find(l => l && l.hora === 'sol_cielo'), L = lugar.find(l => l && l.hora === 'sol_luces'), A = S || lugar.find(Boolean), wS = S ? cielo : cielo * .15, wL = L && S ? luces : 0, G = Math.max(wS + wL, 1e-9);
    U.uLzMapa.value = A.rt.texture; U.uLzVol.value = A.vol; U.uLzRef.value = A.ref; const B = wL ? L : A; U.uLzMapa2.value = B.rt.texture; U.uLzVol2.value = B.vol; U.uLzRef2.value = B.ref; U.uLzT.value = wL / G; U.uLzG.value = G; ver = { p: A, q: null, t: 0 };
    if (reb && sol > 0) apuntaSol(ds); const rb = reb && reb.ok && sol > 0 ? sol : 0; U.uLzRb.value = rb;
    // un patio solo cuenta como asoleado en la medida en que el sol le llega (lo dice su rebote), y viendo hacia el sol todo lo que se ve está en sombra: en los dos casos la vista se abre
    const cam = ctx.camera; cam.getWorldDirection(dir); const dh = Math.hypot(ds[0], ds[2]) || 1, hacia = 1 - .5 * Math.min(1, Math.max(0, (dir.x * ds[0] + dir.z * ds[2]) / dh) * Math.min(1, dh * 1.3));
    const n = Q.length - 1, luz = c => wS * A.medias[c] * queda(1, c) + (wL ? wL * L.medias[c] * queda(2, c) : 0) + (rb ? rb * reb.med[c] * queda(3, c) : 0) + (Q[c].ab || Q[c].e ? sol * Math.max(0, ds[1]) * .5 * hacia * (Q[c].e || !rb ? 1 : Math.min(1, reb.med[c] / (.1 * Math.max(ds[1], .05))) ** 1.5) : 0), F = { med: Q.map((_, c) => Math.log(Math.max(luz(c), 1e-7))) };
    let s = 0; for (const d of [0, 1.2, 2.4]) { pt.copy(cam.position).addScaledVector(dir, d); s += media(F, pt); } const b = Math.exp(s / 3), tope = luces > 0 ? LZ.SOL.topeLuces : LZ.SOL.tope, y1 = curva(b, tope), y0 = curva(luz(n), tope), x = renderer.toneMappingExposure, y = x + (y1 - x) * lit;
    renderer.toneMappingExposure = y; U.uLzX.value = y / 3.6; U.uLzP.value = x / y; LZ.brillo = Math.min(1, 1.9 / y); LZ.claro = Math.min(1, b * y * 1.2); const r = Math.min(1, y0 / y), ab = media(ABIERTOS, cam.position); LZ.afuera = U.uLzAf.value = r ** (LZ.SOL.fuera * (1 - .65 * ab));   // parado en un patio, el patio no se vuelve a apagar: solo se apaga lo de afuera visto desde adentro
    U.uLzAd.value = 1 + 1.4 * ab * Math.min(1, Math.max(0, (b * 25500 - 500) / 3500));   // de día, desde afuera, la vista alcanza a distinguir el interior en penumbra (la cochera desde el patio)
    U.uLzSol.value = r ** LZ.SOL.dentro; U.uLzEm.value = Math.min(1, cielo / .63) / Math.max(1, y); LZ.y = y; LZ.b = b;   // uLzEm: el brillo fingido de hojas, vidrios y polvo sigue a la luz del día
  }
  const HORA = h => LZ.porHora[h] || 1;
  const LZ = {
    porHora: { manana: 1.15, mediodia: 1.1, dorada: .88, noche: .5 }, brillo: 1,   // brillo: cuanto bajar lo que solo se ve (focos, polvo) para que la exposicion del cuarto no lo queme
    U, casa, puertas, queda, parche, mezcla, carga, lista, exposicion, adapta: .72, clave: 1, horas: () => lugar.map(l => l && l.hora),
    SOL: { y0: 1, b0: 3, a: .8, tope: 900, topeLuces: 350, fuera: .72, dentro: .55 }, y: 1, b: 1, claro: 1, abreCapas, cierraCapas, cuadroSol, get capasListas() { return lista('sol_luces') && !!reb; },
    cuadro({ lit = 1, de = null, a, k = 1, fija = 0 }) { if (!lista(a) && (lista('sol_cielo') || lista('sol_luces'))) return; ponPerdida(0); U.uLzG.value = U.uLzSol.value = U.uLzEm.value = U.uLzAd.value = 1; U.uLzRb.value = 0; mezcla(de || a, a, k); const e = fija || exposicion(ctx.camera) * (ver && ver.q ? HORA(ver.p.hora) * (1 - ver.t) + HORA(ver.q.hora) * ver.t : HORA(a)), x = renderer.toneMappingExposure, y = x + (LZ.EXP * e - x) * lit; renderer.toneMappingExposure = y; U.uLzX.value = y / 3.6; U.uLzP.value = x / y; LZ.brillo = Math.min(1, 1.9 / y); LZ.afuera = U.uLzAf.value = Math.min(1, LZ.VENTANA / y); },
    VENTANA: 2.1, afuera: 1,
    EXP: 2.5,
    oclusion(g) { g.blendIntensity = .4; g.updateGtaoMaterial({ radius: .28, distanceExponent: 1.2, thickness: .6, scale: 1, samples: 12 }); }
  };
  console.info(`[luz] ${hora0}: ${pares.length} mallas con mapa, ${nc} cartas, ${Q.length} cuartos`);
  return LZ;
}
