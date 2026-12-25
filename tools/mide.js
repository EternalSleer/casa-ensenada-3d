/* Mediana de ms por cuadro en las mismas paradas, para comparar index.html con y sin luz: await import('/tools/mide.js'); await mide() */
const SET = [['sala', 12, 1], ['sala2', 12, 2], ['cocina', 13, 0], ['recamara', 22, 0], ['recamara2', 22, 1], ['bano', 24, 0], ['pasillo', 10, 0], ['pasillopa', 17, 0], ['cochera', 8, 0], ['jardin', 16, 1], ['terraza', 39, 0]];
window.mide = async (ancho = 0, vueltas = 40) => {
  const E = window.__esc, h = window.__KEYS.filter(k => k.type === 'hold'), cv = document.querySelector('#sheet canvas') || document.querySelector('canvas'), o = []; E.ZONES.forEach(z => { z.revA = 0; z.revB = 1; });
  const pd = (z, k) => { const l = h.filter(q => q.z === z); return l[Math.min(k, l.length - 1)].p; };
  window.__forceP = pd(13, 0); for (let i = 0; i < 60 && ancho && cv.width !== ancho; i++) await new Promise(r => setTimeout(r, 250));   // que la resolucion se asiente
  for (const [n, z, k] of SET) { const p = pd(z, k); for (let i = 0; i < 4; i++) window.__frameMs(p); const a = []; for (let i = 0; i < vueltas; i++) a.push(window.__info(p).ms); a.sort((x, y) => x - y); o.push([n, a[vueltas >> 1]]); }
  return cv.width + 'x' + cv.height + ' ' + o.map(([n, m]) => n + ' ' + m.toFixed(1)).join(' ') + ' | media ' + (o.reduce((a, q) => a + q[1], 0) / o.length).toFixed(2);
};
