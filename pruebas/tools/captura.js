/* Capturas de comparacion para el horno de luz (solo pruebas): await cap('nombre', 'recámara principal', 0) */
const c = window.__LZCTX, { scene, ZONES, renderer } = c;
export const abre = v => ZONES.forEach(z => { z._r = z._r || [z.revA, z.revB]; [z.revA, z.revB] = v ? [0, 1] : z._r; });   // todo real, sin papel
export const paradas = () => { const h = window.__KEYS.filter(k => k.type === 'hold'); return ZONES.map((z, i) => ({ i, n: z.name.split(' · ')[0], p: h.filter(k => k.z === i).map(k => k.p) })); };
export const pDe = (n, k = 0) => { if (typeof n === 'number') return n; const z = paradas().find(z => z.n.toLowerCase().includes(n.toLowerCase())); if (!z) throw Error('sin zona ' + n); return z.p[Math.min(k, z.p.length - 1)]; };
export async function cap(nombre, z, k = 0, cam = null) {
  window.__cam = cam; const p = pDe(z, k); window.__forceP = p;
  const ocul = []; scene.traverse(o => { if (o.visible && o.material && o.material.isMeshBasicMaterial && o.material.fog === false && o.material.depthWrite === false && o.material.color.getHex() === 0xe4572e) { const g = o.parent; if (g.visible) { ocul.push([g, g.scale.x]); } } });
  ocul.forEach(([g]) => g.traverse(o => { if (o.isMesh) o.layers.set(5); }));
  for (let i = 0; i < 3; i++) window.__frameMs(p);
  const b = await new Promise(r => { window.__frameMs(p); renderer.domElement.toBlob(r, 'image/jpeg', .92); });
  const r = await fetch('/captura?nombre=' + nombre + '.jpg', { method: 'POST', body: b });
  return [nombre, r.status, renderer.domElement.width, renderer.domElement.height].join(' ');
}
window.cap = cap; window.CAP = { abre, paradas, pDe };
export const SET = [['sala', 12, 1], ['sala2', 12, 2], ['cocina', 13, 0], ['cocina2', 13, 1], ['comedor', 11, 0], ['recamara', 22, 0], ['recamara2', 22, 1], ['bano', 24, 0], ['pasillo', 10, 0], ['pasillopa', 17, 0], ['cochera', 8, 0], ['jardin', 16, 1], ['terraza', 39, 0], ['asador', 36, 0], ['estudio', 4, 0], ['fachada', 0, 0]];
window.serie = async (pre, solo) => { const P = paradas(), out = []; for (const [n, z, k] of SET) { if (solo && !solo.includes(n)) continue; const p = P[z].p[Math.min(k, P[z].p.length - 1)]; await cap(pre + n, p); let m = 1e9; for (let i = 0; i < 6; i++) m = Math.min(m, window.__info(p).ms); const f = window.__info(p); out.push(n + ' ' + m.toFixed(1) + 'ms ' + f.calls + ' exp' + renderer.toneMappingExposure.toFixed(2)); } return out.join('\n'); };
window.lista = async () => { await new Promise(r => { const f = () => window.__ready ? r() : setTimeout(f, 200); f(); setTimeout(r, 60000); }); renderer.setAnimationLoop(null); abre(true); return !!window.__LZ; };
window.hora = async h => { document.querySelector(`#tod button[data-tod="${h}"]`).click(); for (let i = 0; i < 100 && window.__LZ && !window.__LZ.lista(h); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 1600)); return window.__LZ ? window.__LZ.horas().join() : h; };
window.limpio = () => scene.traverse(o => { if (o.isPoints) o.layers.set(5); });
window.zonas = async (pre, l) => { const P = paradas(), out = []; for (const i of l) { await cap(pre + i, P[i].p[0]); out.push(i + ' exp' + renderer.toneMappingExposure.toFixed(2)); } return out.join(' '); };
