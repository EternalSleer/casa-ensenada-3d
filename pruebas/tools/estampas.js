/* Hornea la «estampa» de cada material en código: una foto pequeña de su color (con el relieve ya sombreado) para la versión ligera de celular.
   Uso, con tools/servidor_luz.py --capturas CARPETA:   (await import('./tools/estampas.js')).hornea()
   Deja <clave>_h.webp (caras horizontales), <clave>_v.webp (verticales) y estampas.json; se copian a ligera/.
   Hay que repetirlo solo si cambia un material o entra uno nuevo, no si se mueven muebles. */
const LADO = 512;
// metros que abarca la estampa: lo que tiene piezas grandes (tablas, losas) necesita más
const METROS = k => /flatwall|tile|oak$|floor|trav|marble|paver|deck|conc|facade|lime|plaster|stone|soffit|losa|teak/i.test(k) ? 2.4 : /wool|cotton|oat|linen|velvet|boucle|leather|weave|rug|cloth/i.test(k) ? .7 : 1.4;
export const limpia = k => k.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);

export function reparto() {   // por receta: área y centro de sus caras horizontales y verticales
  const { scene, THREE } = window.__esc, R = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse(o => { const s = o.isMesh && !o.isInstancedMesh && o.material.userData && o.material.userData.lkSrc; if (!s || !o.geometry.index) return;
    if (!R.has(s.key)) R.set(s.key, { src: s, m: o.material, h: [0, null, 0], v: [0, null, 0], vx: [0, null, 0] });
    const q = R.get(s.key), p = o.geometry.attributes.position, ix = o.geometry.index;
    for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, ix.getX(i + 1)).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(p, ix.getX(i + 2)).applyMatrix4(o.matrixWorld);
      n.copy(b).sub(a).cross(c.clone().sub(a)); const A = n.length() / 2; if (A < 1e-9) continue; const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z), t = y >= x && y >= z ? q.h : x >= z ? q.vx : q.v;
      t[0] += A; if (A > t[2]) { t[2] = A; t[1] = a.clone().add(b).add(c).divideScalar(3); } } });
  return R;
}

export async function hornea(solo) {
  const { renderer, THREE } = window.__esc, L = window.LINTEL_CODEMAT, R = reparto(), out = {}, fallas = [], rt = new THREE.WebGLRenderTarget(LADO, LADO, { depthBuffer: false });
  const pinta = (s, eje, centro, metros) => {
    const ta = eje === 'vx' ? [0, 0, 1] : [1, 0, 0], tb = eje === 'h' ? [0, 0, 1] : [0, 1, 0], n = eje === 'h' ? [0, 1, 0] : eje === 'vx' ? [1, 0, 0] : [0, 0, 1], V = v => new THREE.Vector3(...v), O = centro.clone().addScaledVector(V(ta), -metros / 2).addScaledVector(V(tb), -metros / 2);
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { ...s.uniforms, uO: { value: O }, uTa: { value: V(ta) }, uTb: { value: V(tb) }, uN: { value: V(n) }, uM: { value: metros }, uTx: { value: metros / LADO }, uRough: { value: s.rough } },
      vertexShader: 'in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `precision highp float; precision highp int; in vec2 vUv; out vec4 oA; uniform vec3 uO, uTa, uTb, uN; uniform float uM, uTx, uRough; uniform mat4 viewMatrix; uniform vec3 cameraPosition;
        vec3 vDrawW, vSwP; vec3 vNormal; vec3 vLkObj; vec3 vLkObjN; vec2 vLkUv; float vLkInst; float swS = 1.0; vec3 totalEmissiveRadiance = vec3(0.0);
        float lineAA(float c, float period, float width) { float f = abs(fract(c / period + 0.5) - 0.5) * period; float px = max(fwidth(c), 1e-4), w = px * width; return (1.0 - smoothstep(w * 0.5, w * 1.5, f)) * (1.0 - smoothstep(period * 0.16, period * 0.4, px)); }
        ${L.LIB}
        ${s.head}
        vec3 aS(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
        void main() { vec3 P = uO + uTa * (vUv.x * uM) + uTb * (vUv.y * uM); vDrawW = P; vSwP = P; vLkObj = P; vLkObjN = uN; vNormal = uN; vLkUv = vUv * uM; vLkInst = 0.0; vec4 diffuseColor = vec4(1.0); float roughnessFactor = uRough, metalnessFactor = 0.0;
          { vec3 lkP = vDrawW - LK_O; float lkPx = uTx, lkPxM = uTx * 1.3; vec3 lkWN = uN; ${s.surface} }
          float rel = clamp(1.0 - dot(lkG, normalize(uTa * 0.6 + uTb * 0.8)) * 0.55, 0.6, 1.3);   // el relieve, como luz rasante suave
          oA = vec4(aS(clamp(diffuseColor.rgb * rel, 0.0, 1.0)), clamp(roughnessFactor, 0.0, 1.0)); }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), sc = new THREE.Scene(); q.frustumCulled = false; sc.add(q);
    let mal = null; const antes = renderer.debug.onShaderError; renderer.debug.checkShaderErrors = true; renderer.debug.onShaderError = (gl, p, v, f) => { mal = (gl.getShaderInfoLog(f) || gl.getShaderInfoLog(v) || '?').slice(0, 220); };
    const px = new Uint8Array(LADO * LADO * 4), clip = renderer.clippingPlanes; renderer.clippingPlanes = []; renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.readRenderTargetPixels(rt, 0, 0, LADO, LADO, px); renderer.setRenderTarget(null); renderer.clippingPlanes = clip; renderer.debug.onShaderError = antes; m.dispose();
    if (mal) throw Error(mal); return px;
  };
  for (const [k, q] of R) { if (solo && !solo.includes(k)) continue; const id = limpia(k), S = q.h[0] + q.v[0] + q.vx[0], met = METROS(k), vert = q.v[0] >= q.vx[0] ? 'v' : 'vx', A = { h: q.h[0], v: q.v[0] + q.vx[0] }, e = { m: met, r: 0 };
    for (const cara of ['h', 'v']) { if (A[cara] < S * .12) continue; const eje = cara === 'h' ? 'h' : vert;
      try { const px = pinta(q.src, eje, q[eje][1], met); let r = 0; const c = new OffscreenCanvas(LADO, LADO), g = c.getContext('2d'), im = g.createImageData(LADO, LADO), md = [0, 0, 0];
        for (let i = 0; i < px.length; i += 4) { r += px[i + 3]; for (let j = 0; j < 3; j++) { im.data[i + j] = px[i + j]; md[j] += px[i + j]; } im.data[i + 3] = 255; }
        g.putImageData(im, 0, 0); const b = await c.convertToBlob({ type: 'image/webp', quality: .82 }), f = `${id}_${cara}.webp`; await fetch('/captura?nombre=' + f, { method: 'POST', body: b });
        e[cara] = 1; e.r = Math.max(e.r, +(r / (px.length / 4) / 255).toFixed(3)); e['c' + cara] = md.map(v => Math.round(v / (px.length / 4))); e.kb = (e.kb || 0) + Math.round(b.size / 1024); } catch (x) { fallas.push([k, cara, x.message]); } }
    out[k] = e; }
  await fetch('/captura?nombre=estampas.json', { method: 'POST', body: JSON.stringify(out) });
  return { n: Object.keys(out).length, kb: Object.values(out).reduce((s, e) => s + (e.kb || 0), 0), fallas, out };
}
