/* Puertas que abren y cierran (pedido del usuario, 28 dic 2026: ver cómo cambia la luz de un cuarto con la puerta cerrada).
   Cada hoja sale de su muro y queda suelta sobre su bisagra, fuera de las mallas unidas y de la luz calculada (la casa se hornea sin hojas, o
   sea, con todo abierto). k = 0 abierta, 1 cerrada. El sol directo lo corta la sombra en vivo; la luz indirecta que se pierde en cada cuarto
   sale de luz/puertas.json (tools/horno.js, `puertas()`) y la aplica LZ.puertas() en luz/luz.js.
   grupos: [{ raiz, de }] por planta: de dónde se sacan las hojas y a qué grupo pasan. */
export function crearPuertas({ THREE: T, une, grupos, CX, CZ }) {
  const L = [], v = new T.Vector3();
  grupos.forEach(({ raiz, de }, nivel) => {
    raiz.updateWorldMatrix(true, true); const hojas = [];
    de.forEach(g => { g.updateWorldMatrix(true, true); g.traverse(o => { if (o.userData.leaf) hojas.push(o); }); });
    hojas.forEach(h => {
      const { w, hr, ang, eje } = h.userData.leaf, piv = h.parent, marco = new T.Group();
      marco.applyMatrix4(raiz.matrixWorld.clone().invert().multiply(piv.parent.matrixWorld)); raiz.add(marco); marco.add(piv);
      piv.rotation.y = 0; marco.updateWorldMatrix(true, true); une(piv, [...piv.children]); piv.traverse(o => { o.userData.puerta = true; if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      const p = { nivel, piv, w, hr, ang, eje, x: piv.position.x, z: piv.position.z, k: 0, meta: 0 };
      const punta = k => { pon(p, k); piv.updateWorldMatrix(true, false); return [0, hr ? -w : w].map(x => { v.set(x, 0, 0).applyMatrix4(piv.matrixWorld); return [v.x + CX, v.z + CZ]; }); };
      p.abierta = punta(0); p.cerrada = punta(1); p.cx = (p.cerrada[0][0] + p.cerrada[1][0]) / 2; p.cy = (p.cerrada[0][1] + p.cerrada[1][1]) / 2; p.id = [nivel, p.cx.toFixed(2), p.cy.toFixed(2)].join('_');
      pon(p, 0); piv.updateWorldMatrix(true, true); L.push(p);
    });
  });
  function pon(p, k) { p.k = k; p.piv.rotation.y = p.ang * (1 - k); p.piv.position.x = p.x - p.eje[0] * k; p.piv.position.z = p.z - p.eje[1] * k; }   // el eje de proyección de la puerta al jardín vuelve al muro al cerrar
  const A = {
    lista: L, alCambiar: null,
    get cerradas() { return L.filter(p => p.meta).length; },
    get firma() { return L.map(p => Math.round(p.k * 40)).join(''); },
    mueve(i, c) { const p = L[i]; c = c ? 1 : 0; if (p.meta === c) return; p.meta = c; A.alCambiar && A.alCambiar([p.nivel]); },
    alterna(i) { A.mueve(i, !L[i].meta); },
    todas(c) { const n = new Set(); L.forEach(p => { if (p.meta !== (c ? 1 : 0)) { p.meta = c ? 1 : 0; n.add(p.nivel); } }); if (n.size && A.alCambiar) A.alCambiar([...n]); },
    fija(f) { L.forEach((p, i) => { p.meta = f(i) ? 1 : 0; pon(p, p.meta); }); A.alCambiar && A.alCambiar(grupos.map((_, i) => i)); },   // de golpe, para el horno y las pruebas
    cuadro(dt) { let m = false; L.forEach(p => { if (p.k === p.meta) return; m = true; const d = p.meta - p.k, s = Math.min(Math.abs(d), dt / .7); pon(p, Math.abs(d) - s < 1e-4 ? p.meta : p.k + Math.sign(d) * s); }); return m; },
    // la puerta más a la mano: a menos de 1.7 m y más o menos al frente
    cerca(l, x, y, yaw) { let m = -1, md = 1.7; L.forEach((p, i) => { if (p.nivel !== l) return; const dx = p.cx - x, dy = p.cy - y, d = Math.hypot(dx, dy); if (d < md && (d < .5 || (dx * Math.cos(yaw) + dy * Math.sin(yaw)) / d > .2)) { md = d; m = i; } }); return m; },
    toca(o, d, l) { const r = new T.Raycaster(o, d, .1, 9); let m = null; L.forEach((p, i) => { if (p.nivel !== l) return; const h = r.intersectObject(p.piv, true)[0]; if (h && (!m || h.distance < m.t)) m = { i, t: h.distance }; }); return m; },
    // casillas que ocupa cada hoja, en el estado al que va
    ocupa(l, fn) { L.forEach(p => { if (p.nivel !== l) return; const [a, b] = p.meta ? p.cerrada : p.abierta, n = Math.ceil(p.w / .02); for (let i = 0; i <= n; i++) fn(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); }); },
    estorba(i, x, y) { const [a, b] = L[i].cerrada, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (L[i].w ** 2))); return Math.hypot(x - a[0] - (b[0] - a[0]) * t, y - a[1] - (b[1] - a[1]) * t) < .26; }
  };
  return A;
}
