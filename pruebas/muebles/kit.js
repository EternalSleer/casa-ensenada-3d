/* Casa Ensenada · juego de muebles (moderno, cálido y habitado: líneas limpias, pero cada cuarto con sus objetos, color y capas)

   CÓMO SE USA
   index.html arma el juego una vez, `const K = crearKit({...})`, y llama a los tres módulos: amueblarPB(K), amueblarPA(K) y amueblarTerraza(K).
   Cada módulo recibe K, con el nivel y el grupo ya puestos por index.html (K.nivel(altura, grupo)); al terminar, index.html hornea ese grupo.

   K.en(x, y, giro, fn)   una COSA: marco con origen en (x, y) del plano. Dentro: x = ancho, y = hacia el FRENTE del mueble, z = altura sobre el piso (metros).
                          giro 0: el frente mira al sur (calle) · PI: al norte (jardín) · PI/2: al oriente · -PI/2: al poniente.
                          Con giro 0 la x del marco va al oriente; con PI, al poniente; con PI/2, al norte; con -PI/2, al sur.
                          Todo lo que se dibuja en el mismo K.en llega completo y de golpe en el paso papel → real: un mueble = un K.en.
   K.decor(fn)            lo que se crea dentro es objeto suelto (no sale en el dibujo a tinta y llega al último). Cada cuarto lleva los suyos,
                          agrupados y con uso claro; ninguno en el paso.
   kit-vida.js            lo que hace que la casa se vea vivida: equipo del estudio, herramientas, libros, plantas, cocina, baño y luz decorativa.
   Las piezas grandes (K.sofaL, K.silla, K.cama…) ya abren su propio K.en: se llaman con (x, y, giro, opciones) y se ponen en el paño del muro o en el centro,
   según diga su comentario. Las primitivas (K.caja, K.perfil, K.cojin, K.barra…) se usan dentro de un K.en para lo que no exista.

   MATERIALES (se nombran con una cadena; están en PALETA)
     roble, robleV (veta vertical, frentes) · travertino, caliza · laca (blanco cálido, frentes lisos) · crudo (bouclé), lino, arena, gris (textiles)
     negro (líneas finas), bronce (metal) · ceramica, espejo, vidrio · acentos, UNO por cuarto y en UNA pieza: olivo, terracota, tinta
     luz: 'led' (tiras), 'globeGlow' (difusores). No hay que tocar la tabla EMITE mientras solo se usen esos dos.

   REGLAS QUE NO SE ROMPEN
     · determinista: nada de Math.random; las variaciones salen de un número fijo (semilla) o de rnd() del ctx.
     · sin caras coplanares: separa 2–4 mm todo lo que se toque de frente.
     · paso: revisa con window.__modos.mapa(nivel) (D ≥ .40 en todo camino puerta a puerta; ≥ .50 en sala, pasillos y terraza).

   PROBAR UNA PIEZA SIN RECARGAR: `window.__K` es este juego ya armado. En la consola:
     g = new THREE.Group; escena.add(g); __K.nivel(0, g); __K.sillon(3, 5.5, 0)      (THREE y la escena: __LZCTX.THREE, __LZCTX.scene)

   LUZ: cualquier cambio de geometría deja sin efecto luz/*.bin. Con `?sinluz` se arma rápido (todo se ve frío y plano: no juzgues ahí los colores).
   Para ver de verdad: python tools/servidor_luz.py --puerto N  y  index.html?horno=auto&horas=dorada  (unos 4 min; termina con HORNEADO en la consola).
   Las cuatro horas se hornean juntas una sola vez, cuando ya estén los tres módulos.

   QUÉ TIENE QUE BORRAR CADA MÓDULO DE index.html (solo eso; lo demás del archivo no es suyo)
     · pa.js: todo lo que está entre las líneas «MUEBLES VIEJOS PA: inicio» y «MUEBLES VIEJOS PA: fin». Se quedan antes de la primera marca
       los pisos de baño, el barandal de la escalera y la guarda del ojo.
     · terraza.js: todo entre «MUEBLES VIEJOS TERRAZA: inicio» y «MUEBLES VIEJOS TERRAZA: fin», más kCamastro, kSillaCuerda, K_TAPA, kLavadora y kRepisero
       (justo antes de tFurn). Se quedan los pisos y el hueco del jacuzzi (JAC).
     · Las dos marcas viven en bloques { } distintos: los dos agentes pueden editar a la vez con reemplazos de texto, sin reescribir el archivo entero.
     · Las piezas de Lintel (kChair, kLounge, kCloset, kVanity, kTub…) y los materiales que queden sin uso los quita quien termine al último. */

export function crearKit(C) {
  const { THREE, mergeGeometries, M, mat, KM, KMAT, KSIMPLE, kTono, kitFrame, kitThing, KB, KD, KMX, kitUv, kitBox, P, MIRRORS } = C;
  const PI = Math.PI, V3 = THREE.Vector3, lerp = (a, b, t) => a + (b - a) * t, tope = (v, a, b) => Math.min(b, Math.max(a, v));
  const K = { C, PI };

  /* ---------- paleta ---------- */
  // variante de un material en código: tinte por canal, saturación y contraste de la veta alrededor de un tono medio (calma las piedras muy movidas)
  const tono = (base, k, sat, medio, contraste) => { const m = C.CM.build(base, M({})), b = m.onBeforeCompile, key = ['kit', base, ...k, sat, ...medio, contraste].join('_'), v = a => `vec3(${a.map(q => q.toFixed(3)).join(',')})`, t = 'diffuseColor.rgb = mix(paperCol()';
    m.onBeforeCompile = (sh, q) => { b(sh, q); sh.fragmentShader = sh.fragmentShader.replace(t, `diffuseColor.rgb = mix(${v(medio)}, mix(vec3(dot(diffuseColor.rgb, vec3(.333))), diffuseColor.rgb, ${sat.toFixed(2)}) * ${v(k)}, ${contraste.toFixed(2)});\n ` + t); }; m.customProgramCacheKey = () => key; m.userData.tono = { k, sat, medio, c: contraste }; return m; };
  K.tono = tono;
  const PALETA = {
    roble: () => kTono('cabinet', [1.62, 1.92, 2.2], .82), robleV: () => kTono('cabinet', [1.62, 1.92, 2.2], .82),
    nogalV: () => kTono('cabinet', [.62, .56, .52], .95),
    travertino: () => { const m = tono('travBlock', [2.2, 2.16, 2.14], .85, [.62, .56, .48], .42), b = m.onBeforeCompile, k = m.customProgramCacheKey(); m.customProgramCacheKey = () => k + '_veta';
      m.onBeforeCompile = (sh, q) => { b(sh, q); sh.fragmentShader = sh.fragmentShader.replace(/vec3 p = lkP;(\s*float wv)/, 'vec3 p = abs(lkWN.y) > 0.6 ? lkP.xzy : lkP;$1'); }; return m; },   // cortado a la veta también en las cubiertas: acostado, los poros salían como manchas de leopardo
    caliza: () => tono('quartz', [.98, .95, .9], .6, [.68, .64, .58], .4),
    laca: () => M({ color: 0xece7dd, roughness: .62 }),
    crudo: () => kTono('boucle', [1.06, 1.06, 1.08], .85), lino: () => kTono('linenW', [.94, .93, .92], .8), arena: () => kTono('oat', [.95, .95, .95], .85), gris: () => kTono('oat', [.62, .615, .60], .45),
    negro: () => M({ color: 0x191816, roughness: .58, metalness: .15 }), bronce: () => M({ color: 0x4a4037, roughness: .42, metalness: .75 }),
    relleno: () => { const m = M({ color: 0xcfc8bb }); m.visible = false; return m; },
    sombra: () => M({ color: 0x0d0c0b, roughness: 1, envMapIntensity: .1 }),
    ceramica: () => M({ color: 0xf3f1ec, roughness: .16 }), pantalla: () => M({ color: 0x08090a, roughness: .13, metalness: .1, envMapIntensity: 1.1 }),
    olivo: () => kTono('oat', [.235, .235, .15], .55), terracota: () => kTono('oat', [.40, .235, .165], .6), tinta: () => kTono('oat', [.085, .105, .135], .5),
    crudoCeramica: () => M({ color: 0xe4dccd, roughness: .55 }), fruta: () => M({ color: 0x8c9a4e, roughness: .5 }),
    papel: () => M({ color: 0xe6dfd0, roughness: .95 }), tierra: () => M({ color: 0x3d3226, roughness: 1 }), grava: () => KM('gravel')
  };
  Object.entries(PALETA).forEach(([k, f]) => { KSIMPLE[k] = f; });
  KSIMPLE.vidrio = () => mat.glassG; KSIMPLE.espejo = () => mat.mirror;
  K.PALETA = Object.keys(PALETA);

  /* ---------- marcos ---------- */
  let suelto = false;
  const B = () => suelto ? KD : KB;
  K.nivel = (base, grupo) => { K.base = base; C.fijaNivel(base, grupo); };
  K.base = 0;
  K.en = (x, y, giro, fn) => { let r; kitFrame(x, y, giro, () => { r = kitThing(fn); }); return r; };
  K.decor = fn => { const a = suelto; suelto = true; try { return fn(); } finally { suelto = a; } };
  // corre el origen dentro del marco: K.sub(x, y, giro, fn) para girar una parte del mueble sin partirlo en dos cosas
  let SUB = null;
  K.sub = (x, y, giro, fn, z = 0) => { const a = SUB, m = KMX(x, z, y, 0, giro, 0); SUB = a ? a.clone().multiply(m) : m; try { return fn(); } finally { SUB = a; } };
  const pon = (m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, borde = null) => { const q = KMX(x, z, y, rx, ry, rz, 1, 1, 1, 'YXZ'); return B().add(m, geo, SUB ? SUB.clone().multiply(q) : q, borde); };
  K.pon = pon;

  /* ---------- primitivas ---------- */
  // caja de canto matado: x0..x1, y0..y1, z0..z1; r = radio del canto
  const caja = (m, x0, y0, x1, y1, z0, z1, r = .003, giro = 0) => pon(m, kitBox(x1 - x0, z1 - z0, y1 - y0, r), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, giro, 0, new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0));
  K.caja = caja;
  // caja simple sin contorno de tinta: herrajes, ranuras, tiras de luz
  const plana = (m, x0, y0, x1, y1, z0, z1) => pon(m, kitUv(new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0)), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  K.plana = plana;
  // tira de luz (material led). Escóndela: detrás de un canto o dentro de una ranura
  K.tira = (x0, y0, x1, y1, z0, z1) => { const a = suelto; suelto = true; plana('led', x0, y0, x1, y1, z0, z1); suelto = a; };
  // barra redonda entre dos puntos [x, y, z]
  const barra = (m, a, b, r, seg = 12, r1 = r) => { const p = new V3(a[0], a[2], a[1]), q = new V3(b[0], b[2], b[1]), d = q.clone().sub(p), l = d.length(); const g = new THREE.CylinderGeometry(r1, r, l, seg); const mx = new THREE.Matrix4().compose(p.add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)); return B().add(m, g, SUB ? SUB.clone().multiply(mx) : mx); };
  K.barra = barra;
  const disco = (m, x, y, z0, z1, r0, r1 = r0, seg = 40) => pon(m, new THREE.CylinderGeometry(r1, r0, z1 - z0, seg), x, y, (z0 + z1) / 2);
  K.disco = disco;
  // tubo por puntos [x, y, z] (grifos, brazos)
  const tubo = (m, pts, r, n = 28, seg = 10) => pon(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([a, b, c]) => new V3(a, c, b)), false, 'centripetal'), n, r, seg));
  K.tubo = tubo;
  // torneado: pts [radio, altura]
  const torno = (m, x, y, z, pts, seg = 44) => pon(m, new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, h]) => new THREE.Vector2(r, h))).getPoints(pts.length * 5).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)), seg), x, y, z);
  K.torno = torno;

  // curva cerrada en planta: rectángulo de medias a, b y esquinas de radio r (número o [atrás, frente]); con e > 0, superelipse de exponente e
  const curva = (a, b, r, nc, ns, e) => { const o = [];
    if (e) { const n = 4 * (nc + ns); for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 * PI, c = Math.cos(t), s = Math.sin(t); o.push([a * Math.sign(c) * Math.pow(Math.abs(c), 2 / e), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / e)]); } return o; }
    const R = Array.isArray(r) ? r : [r, r], C4 = [[1, 1, R[1]], [-1, 1, R[1]], [-1, -1, R[0]], [1, -1, R[0]]].map(([sx, sy, q]) => { q = Math.max(4e-4, Math.min(q, a, b)); return [sx * (a - q), sy * (b - q), q]; });
    for (let k = 0; k < 4; k++) { const [cx, cy, q] = C4[k], [dx, dy, q2] = C4[(k + 1) % 4], a0 = k * PI / 2; for (let i = 0; i <= nc; i++) { const t = a0 + i / nc * PI / 2; o.push([cx + q * Math.cos(t), cy + q * Math.sin(t)]); }
      const p = o[o.length - 1], t = a0 + PI / 2, f = [dx + q2 * Math.cos(t), dy + q2 * Math.sin(t)]; for (let i = 1; i < ns; i++) o.push([lerp(p[0], f[0], i / ns), lerp(p[1], f[1], i / ns)]); }
    return o; };
  // anillos apilados {a, b, r, e, x, y, z}: con ellos salen cojines, losas, lavabos, tinas y tazas. forma(p, fila) mueve cada punto [x, y, z]
  const anillos = (filas, { nc = 5, ns = 1, tapa0 = true, tapa1 = true, forma } = {}) => {
    const N = 4 * (nc + ns), pos = [], idx = [];
    filas.forEach((f, k) => curva(f.a, f.b, f.r ?? .001, nc, ns, f.e).forEach(([x, y]) => { let p = [x + (f.x || 0), y + (f.y || 0), f.z]; if (forma) p = forma(p, k, f); pos.push(p[0], p[2], p[1]); }));
    for (let k = 0; k < filas.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
    const tapa = (k, s) => { let x = 0, y = 0, z = 0; for (let i = 0; i < N; i++) { x += pos[(k * N + i) * 3]; y += pos[(k * N + i) * 3 + 1]; z += pos[(k * N + i) * 3 + 2]; } const c = pos.length / 3; pos.push(x / N, y / N, z / N); for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + (i + 1) % N; s ? idx.push(c, b, a) : idx.push(c, a, b); } };
    if (tapa0) tapa(0, 0); if (tapa1) tapa(filas.length - 1, 1);
    // hacia afuera: el volumen con signo decide el sentido
    let vol = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; vol += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); }
    if (vol < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return kitUv(g);
  };
  K.anillos = anillos;
  // contorno de tinta de un volumen de anillos: el prisma de su planta
  const borde = (w, d, h, r = 0, e) => { const s = new THREE.Shape(curva(w / 2, d / 2, r, 3, 1, e).map(([x, y]) => new THREE.Vector2(x, -y))); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2).translate(0, -h / 2, 0); };
  // losa o bloque con esquinas redondeadas en planta (r) y canto matado (c), centrado en x, y
  const bloque = (m, x, y, w, d, z0, z1, r = .02, c = .006, { nc = 7, e, giro = 0 } = {}) => { const h = z1 - z0, q = i => ({ a: w / 2 - i, b: d / 2 - i, r: Math.max(r - i, .0005), e }); c = Math.min(c, h / 2 - .0005);
    const F = [{ ...q(c), z: -h / 2 }, { ...q(c * .3), z: -h / 2 + c * .3 }, { ...q(0), z: -h / 2 + c }, { ...q(0), z: h / 2 - c }, { ...q(c * .3), z: h / 2 - c * .3 }, { ...q(c), z: h / 2 }];
    return pon(m, anillos(F, { nc, ns: 1 }), x, y, (z0 + z1) / 2, 0, giro, 0, borde(w, d, h, r, e)); };
  K.bloque = bloque;

  /* ---------- tapicería ----------
     Un cojín es un volumen de anillos: abajo casi plano, el costado se abomba, la costura corre a media altura y la cara de arriba sube al centro,
     cede donde la gente se sienta y lleva dos o tres arrugas largas junto a las orillas. */
  const seno = (a, b) => Math.sin(a * 12.9898 + b * 78.233), rampa = (x, a, b) => { const t = tope((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const gCojin = (w, d, h, { r = .07, re = .05, copa = .016, panza = .008, costura = .0028, hunde = .007, arruga = .0022, sem = 1, nc = 5, ns = 7, recta = false, forma } = {}) => {
    re = Math.min(re, h * .46); const F = [], m = Math.min(w, d) / 2, q = (i, z, k) => { const a = w / 2 - i, b = d / 2 - i; F.push({ a: Math.max(a, .004), b: Math.max(b, .004), r: Math.max(r - i * .6, recta && i <= re ? 0 : Math.min(a, b) * .28), z, k }); };
    q(lerp(re, m, .9), 0, 0); q(lerp(re, m, .45), 0, 0); q(re, 0, 0); for (const t of [30, 60]) { const s = t * PI / 180; q(re * (1 - Math.sin(s)), re * (1 - Math.cos(s)), 0); }
    const z0 = re, z1 = h - re, zm = (z0 + z1) / 2, L = z1 - z0; for (const t of [0, .28]) q(-panza * Math.sin(PI * (.15 + .7 * t)), z0 + L * t, 0);
    if (costura) { q(-panza, zm - .0045, 0); q(-panza + costura, zm, 0); q(-panza, zm + .0045, 0); } else q(-panza, zm, 0);
    for (const t of [.72, 1]) q(-panza * Math.sin(PI * (.15 + .7 * t)), z0 + L * t, 0);
    for (const t of [22, 45, 68]) { const s = t * PI / 180; q(re * (1 - Math.cos(s)), h - re * (1 - Math.sin(s)), Math.sin(s) * .35); }
    for (const t of [0, .1, .24, .42, .62, .82, .97]) q(re + (m - re) * t, h, .35 + .65 * rampa(t, 0, .45));
    return anillos(F, { nc, ns, forma: ([x, y, z], k, f) => { const u = x / (w / 2), v = y / (d / 2);
      if (f.k) { const cc = (1 - Math.pow(Math.abs(u), 3)) * (1 - Math.pow(Math.abs(v), 3)); z += f.k * (copa * Math.max(0, cc) - hunde * Math.exp(-(u * u * 2.2 + (v - .15) * (v - .15) * 3)));
        z += f.k * arruga * (Math.sin(u * 5.1 + v * 2.3 + sem * 1.7) * Math.abs(v) + .8 * Math.sin(v * 6.3 - u * 1.9 + sem) * Math.abs(u)) * (1 - .4 * cc); }
      const s = .0014 * seno(Math.round(u * 6) + sem, Math.round(v * 6)); x += s * Math.sign(u); y += s * Math.sign(v);
      return forma ? forma([x, y, z], u, v) : [x, y, z]; } });
  };
  K.gCojin = gCojin;
  // cojín acostado: centro x, y; apoya en z
  const cojin = (m, x, y, z, w, d, h, o = {}) => pon(m, gCojin(w, d, h, o), x, y, z, 0, o.giro || 0, 0, borde(w, d, h, .04).translate(0, h / 2, 0)); K.cojin = cojin;
  // respaldo: cojín de pie que se recarga; w ancho, h alto, t grueso; y = su espalda; apoya en z; recarga en radianes. El peso baja el relleno y el canto de arriba cede al centro
  const respaldo = (m, x, y, z, w, h, t, recarga = .2, o = {}) => { const cae = o.cae ?? .022;
    const g = gCojin(w, h, t, { r: .075, re: Math.min(.085, t * .45), copa: .03, hunde: 0, arruga: .003, panza: .006, ...o, forma: ([a, b, c], u, v) => { const up = -v; c *= 1 + .16 * tope(-up, 0, 1) - .14 * tope(up, 0, 1); if (up > 0) b += cae * up * up * (1 - .85 * u * u); return [a, b, c]; } });
    const rx = PI / 2 - recarga, q = h / 2; return pon(m, g, x, y + q * Math.sin(recarga) + .004, z + q * Math.cos(recarga) + t * .5 * Math.sin(recarga) * .2, rx, o.giro || 0, 0, borde(w, h, t, .05).translate(0, t / 2, 0)); }; K.respaldo = respaldo;
  // cojín suelto de pluma: dos caras infladas que se juntan en una orilla fina, con las puntas afiladas
  const gPluma = (w, h, t, sem = 1, n = 14) => { const pos = [], idx = [], f = (u, v) => Math.pow(Math.max(0, (1 - u * u) * (1 - v * v)), .62);
    for (const s of [1, -1]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const e = k => Math.sin((k / n - .5) * PI), u = e(i), v = e(j), q = f(u, v), ar = .006 * Math.sin(4 * Math.atan2(v, u) + sem) * Math.hypot(u, v) * q;
      const x = w / 2 * u * (1 - .07 * (1 - v * v)), y = h / 2 * v * (1 - .07 * (1 - u * u)) - h * .02 * q * (1 - v); pos.push(x, y, s * (t / 2 * q * (1 - .1 * v) + ar * .6 + .0012)); }
    const N = (n + 1) * (n + 1); for (const s of [0, 1]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = s * N + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; s ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
    // la orilla: une las dos caras
    const o = []; for (let i = 0; i < n; i++) o.push(i); for (let j = 0; j < n; j++) o.push(j * (n + 1) + n); for (let i = n; i > 0; i--) o.push(n * (n + 1) + i); for (let j = n; j > 0; j--) o.push(j * (n + 1)); o.forEach((a, k) => { const b = o[(k + 1) % o.length]; idx.push(a, a + N, b, b, a + N, b + N); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return kitUv(g); };
  K.pluma = (m, x, y, z, w, h, t, recarga = .3, giro = 0, sem = 1) => pon(m, gPluma(w, h, t, sem), x, y, z + h / 2 * Math.cos(recarga), -recarga, giro, 0);
  // bloque tapizado de una pieza (bases, brazos, cabeceras): canto generoso, sin copa
  const tapiz = (m, x, y, z0, z1, w, d, re = .04, o = {}) => pon(m, gCojin(w, d, z1 - z0, { r: Math.max(.03, re), re, copa: .004, hunde: 0, arruga: .0008, panza: .004, costura: 0, ns: 4, ...o }), x, y, z0, 0, o.giro || 0, 0, borde(w, d, z1 - z0, .03).translate(0, (z1 - z0) / 2, 0)); K.tapiz = tapiz;
  // banda tapizada que sigue una curva en planta: pts [x, y]; alto(t) da [z0, z1]; g grueso. Respaldos envolventes
  const banda = (m, pts, alto, g, { n = 30, rs = 10 } = {}) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new V3(x, 0, y)), false, 'centripetal'), pos = [], idx = [], p = new V3(), t = new V3(), N = 2 * rs;
    for (let i = 0; i <= n; i++) { const s = (1 - Math.cos(i / n * PI)) / 2, k = i / n; c.getPointAt(s, p); c.getTangentAt(s, t); const nx = t.z, nz = -t.x, [z0, z1] = alto(s), cap = Math.sqrt(Math.max(.0016, 1 - Math.pow(Math.abs(2 * k - 1), 26))), h = (z1 - z0) / 2, zm = (z0 + z1) / 2, a = g / 2 * cap, b = Math.max(.001, h - g / 2 * (1 - cap));
      for (let j = 0; j < N; j++) { const w = (j + .5) / N * 2 * PI, cs = Math.cos(w), sn = Math.sin(w), q = Math.pow(Math.abs(cs), .8) * Math.sign(cs) * a, v = Math.pow(Math.abs(sn), .42) * Math.sign(sn) * b; pos.push(p.x + nx * q, zm + v, p.z + nz * q); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
    for (const [k, s] of [[0, 0], [n, 1]]) { const o = pos.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < N; j++) { x += pos[(k * N + j) * 3]; y += pos[(k * N + j) * 3 + 1]; z += pos[(k * N + j) * 3 + 2]; } pos.push(x / N, y / N, z / N); for (let j = 0; j < N; j++) { const a = k * N + j, b = k * N + (j + 1) % N; s ? idx.push(o, a, b) : idx.push(o, b, a); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); ge.setIndex(idx); ge.computeVertexNormals();
    // sentido: la primera cara debe mirar hacia afuera de la banda
    { const nr = ge.attributes.normal, q = Math.floor(n / 2) * N; c.getPointAt(.5, p); if ((pos[q * 3] - p.x) * nr.getX(q) + (pos[q * 3 + 2] - p.z) * nr.getZ(q) < 0) { const ix = ge.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; ge.computeVertexNormals(); } }
    return pon(m, kitUv(ge)); }; K.banda = banda;

  /* ---------- sofás ---------- */
  // sofá en L. Origen: esquina exterior de los dos respaldos. x corre a lo largo del tramo A (largo a) y y a lo largo del tramo B (largo b).
  // esq 'izq': el tramo A sale hacia +x; 'der': hacia -x (el espejo). f = fondo. brazoA / brazoB: remate con brazo bajo o abierto. sueltos: [[material, tramo 'A'|'B', distancia desde la esquina]]
  K.sofaL = (x, y, giro, { a, b, f = .95, esq = 'izq', tela = 'crudo', brazoA = true, brazoB = false, nA, nB, sueltos = [], zA = .4 } = {}) => K.en(x, y, giro, () => {
    const s = esq === 'izq' ? 1 : -1, zB = .055, zM = .185, G_ = .2, BR = .2, j = .006, BS = { panza: .001, r: .03 }, xs = (x0, x1) => (x0 + x1) / 2 * s;
    // zoclo hundido y base corrida
    plana('sombra', Math.min(s * .09, s * (a - .09)), .09, Math.max(s * .09, s * (a - .09)), f - .1, 0, zB + .01); plana('sombra', Math.min(s * .09, s * (f - .1)), f - .2, Math.max(s * .09, s * (f - .1)), b - .09, 0, zB + .01);
    const La = a - f, Lb = b - f, n1 = nA || Math.max(1, Math.round((La - (brazoA ? BR : 0)) / .92)), n2 = nB || Math.max(1, Math.round((Lb - (brazoB ? BR : 0)) / .92)), wa = (La - (brazoA ? BR : 0)) / n1, wb = (Lb - (brazoB ? BR : 0)) / n2;
    // módulo de esquina
    tapiz(tela, xs(0, f), f / 2, zB, zM, f - j, f - j, .018, BS); cojin(tela, xs(G_ - .01, f), (G_ - .01 + f) / 2, zM - .004, f - G_ + .01 - j, f - G_ + .01 - j, zA - zM + .022, { sem: 3 });
    // tramo A
    for (let i = 0; i < n1; i++) { const x0 = f + i * wa, x1 = x0 + wa; tapiz(tela, xs(x0, x1), (f - .025) / 2, zB, zM, wa - j, f - .025 - j, .018, BS); cojin(tela, xs(x0, x1), (G_ - .01 + f + .012) / 2, zM - .004, wa - j, f - G_ + .022, zA - zM + .022, { sem: 5 + i }); }
    if (brazoA) tapiz(tela, xs(a - BR, a), f / 2, zB, .53, BR - j, f - j, .065, { copa: .012, costura: .002 });
    // tramo B
    for (let i = 0; i < n2; i++) { const y0 = f + i * wb, y1 = y0 + wb; tapiz(tela, xs(0, f - .025), (y0 + y1) / 2, zB, zM, f - .025 - j, wb - j, .018, BS); cojin(tela, xs(G_ - .01, f + .012), (y0 + y1) / 2, zM - .004, f - G_ + .022, wb - j, zA - zM + .022, { sem: 9 + i }); }
    if (brazoB) tapiz(tela, xs(0, f), b - BR / 2, zB, .53, f - j, BR - j, .065, { copa: .012, costura: .002 });
    // muros de respaldo: bajos, corridos y de canto redondo
    const fa = a - (brazoA ? BR : 0), fb = b - (brazoB ? BR : 0); tapiz(tela, xs(0, fa), G_ / 2, zM - .01, .63, fa - j, G_ - j, .07, { copa: .008, ns: 10, costura: .002 }); tapiz(tela, xs(0, G_), (G_ + fb) / 2, zM - .01, .63, G_ - j, fb - G_ - j, .07, { copa: .008, ns: 10, costura: .002 });
    // cojines de respaldo
    const zC = zA + .012, resp = (px, py, w, g, k) => K.sub(px, py, g, () => respaldo(tela, 0, 0, zC, w, .43, .19, .2, { sem: k }));
    resp(xs(G_ + .17, f + wa * 0), G_ - .012, f - G_ - .17, 0, 2); for (let i = 0; i < n1; i++) resp(xs(f + i * wa, f + (i + 1) * wa), G_ - .012, wa - .03, 0, 4 + i);
    for (let i = 0; i < n2; i++) resp(s * (G_ - .012), f + (i + .5) * wb, wb - .03, s * PI / 2, 8 + i); resp(s * (G_ - .012), (G_ + .02 + f) / 2, f - G_ - .03, s * PI / 2, 12);
    sueltos.forEach(([m, t, d, w = .5], i) => K.decor(() => t === 'A' ? K.pluma(m, s * d, G_ + .3, zC, w, w * .92, .17, .3, .12 * (i % 2 ? 1 : -1), i + 1) : K.sub(s * (G_ + .3), d, s * PI / 2, () => K.pluma(m, 0, 0, zC, w, w * .92, .17, .3, .1, i + 2))));
  });
  // sofá recto. Origen: centro de la espalda; w ancho, f fondo
  K.sofa = (x, y, giro, { w = 2.2, f = .95, tela = 'crudo', brazos = true, n = 2, sueltos = [] } = {}) => K.en(x, y, giro, () => { const BR = brazos ? .2 : 0, L = w - 2 * BR, m = L / n, j = .006, zM = .185, zA = .4;
    plana('sombra', -w / 2 + .09, .09, w / 2 - .09, f - .1, 0, .065); tapiz(tela, 0, (f - .025) / 2, .055, zM, w - j, f - .025 - j, .018, { panza: .001, r: .03 }); tapiz(tela, 0, .1, zM - .01, .63, L + (brazos ? .02 : 0), .194, .07, { copa: .008, ns: 10, costura: .002 });
    if (brazos) [-1, 1].forEach(s => tapiz(tela, s * (w / 2 - BR / 2), f / 2, zM - .01, .53, BR - j, f - j, .065, { copa: .012, costura: .002 }));
    for (let i = 0; i < n; i++) { const cx = -L / 2 + (i + .5) * m; cojin(tela, cx, (.19 + f + .012) / 2, zM - .004, m - j, f - .178, zA - zM + .022, { sem: i + 3 }); respaldo(tela, cx, .188, zA + .012, m - .03, .43, .19, .2, { sem: i + 6 }); }
    sueltos.forEach(([mm, d, q = .48], i) => K.decor(() => K.pluma(mm, d, .5, zA + .012, q, q * .92, .17, .3, .1, i + 1))); });

  // sillón bajo envolvente sobre base hundida. Origen: centro; frente a +y
  K.sillon = (x, y, giro, { w = .8, d = .8, tela = 'crudo', asiento = tela } = {}) => K.en(x, y, giro, () => { const X = w / 2 - .075, Y = d / 2 - .075;
    disco('negro', 0, 0, .0, .055, .2, .2, 40); disco('sombra', 0, 0, .05, .12, .13, .13, 28); bloque(tela, 0, .0, w - .06, d - .06, .11, .25, .3, .05, { nc: 9 });
    cojin(asiento, 0, .045, .24, w - .27, d - .2, .18, { r: .17, re: .06, copa: .022, sem: 2 });
    banda(tela, [[X, Y - .05], [X, .02], [X * .86, -Y * .72], [0, -Y], [-X * .86, -Y * .72], [-X, .02], [-X, Y - .05]], t => { const k = Math.sin(PI * t); return [.2, .53 + .15 * Math.pow(k, 1.6)]; }, .15, { n: 44, rs: 11 }); });

  /* ---------- asientos y mesas ---------- */
  // silla de comedor ligera: bastidor de roble fino, asiento de lino y respaldo curvo. Origen: centro del asiento; frente a +y. Ocupa .50 × .52
  K.silla = (x, y, giro, { tela = 'arena', madera = 'roble' } = {}) => K.en(x, y, giro, () => { const zs = .435;
    [-1, 1].forEach(s => { barra(madera, [s * .205, .2, 0], [s * .195, .185, zs - .012], .0115, 14, .0145); barra(madera, [s * .195, -.225, 0], [s * .2, -.19, zs], .0115, 14, .0145); barra(madera, [s * .2, -.19, zs], [s * .208, -.222, .7], .0145, 14, .011);
      barra(madera, [s * .197, -.185, zs - .02], [s * .195, .18, zs - .02], .0105, 10); });
    barra(madera, [-.195, .183, zs - .02], [.195, .183, zs - .02], .0105, 10); barra(madera, [-.2, -.19, zs - .02], [.2, -.19, zs - .02], .0105, 10);
    cojin(tela, 0, .0, zs - .012, .455, .445, .052, { r: .075, re: .022, copa: .012, hunde: .008, arruga: .001, panza: .003, costura: .0016, nc: 5, ns: 4 });
    banda(tela, [[.236, -.16], [.215, -.222], [.12, -.262], [0, -.274], [-.12, -.262], [-.215, -.222], [-.236, -.16]], t => { const k = Math.pow(Math.sin(PI * t), .6); return [.655 - .05 * k, .765 + .018 * k]; }, .034, { n: 26, rs: 7 }); });
  // banco de barra sin respaldo que cabe bajo el vuelo: patín negro y asiento de lino. alto = asiento
  K.banco = (x, y, giro, { alto = .66, w = .4, d = .34, tela = 'arena' } = {}) => K.en(x, y, giro, () => { const r = .0085, a = w / 2 - .03, b = d / 2 - .02, z = alto - .06;
    [-1, 1].forEach(s => { barra('negro', [s * a, b, r], [s * a, b, z], r, 10); barra('negro', [s * a, -b, r], [s * a, -b, z], r, 10); barra('negro', [s * a, -b, r], [s * a, b, r], r, 10); barra('negro', [s * a, -b, z], [s * a, b, z], r, 10); });
    [[b, .22], [-b, z], [b, z]].forEach(([yy, h]) => barra('negro', [-a, yy, h], [a, yy, h], r, 10)); cojin(tela, 0, 0, z + .006, w, d, .062, { r: .055, re: .026, copa: .014, hunde: .01, arruga: .001, panza: .003, costura: .0016, ns: 4 }); });
  // mesa de comedor: cubierta de roble de canto suave sobre dos pedestales de canto redondo. Origen: centro; w a lo largo
  K.mesa = (x, y, giro, { w = 2.25, d = 1.12, alto = .745, cubierta = 'roble', base = 'roble', r = .09, pie = .5 } = {}) => K.en(x, y, giro, () => {
    bloque(cubierta, 0, 0, w, d, alto - .036, alto, r, .011, { nc: 9 }); bloque('sombra', 0, 0, w - .5, d - .5, alto - .05, alto - .034, r, .001);
    [-1, 1].forEach(s => bloque(base, s * (w / 2 - pie), 0, .13, d - .42, 0, alto - .04, .065, .004, { nc: 9 })); });
  // mesa cuadrada o redonda de un solo pie (terraza, salitas)
  K.mesaPie = (x, y, { w = 1, d = w, alto = .74, redonda = false, cubierta = 'travertino', base = cubierta } = {}) => K.en(x, y, 0, () => { bloque(cubierta, 0, 0, w, d, alto - .04, alto, redonda ? w / 2 : .05, .009, { nc: redonda ? 12 : 7 }); bloque(base, 0, 0, w * .42, d * .42, 0, alto - .038, redonda ? w * .21 : .06, .004, { nc: 9 }); });
  // mesa baja: bloque macizo de piedra despegado del piso
  K.mesaBaja = (x, y, { w = 1, d = .95, alto = .3, piedra = 'travertino', r = .035, giro = 0 } = {}) => K.en(x, y, giro, () => { bloque('sombra', 0, 0, w - .12, d - .12, 0, .035, r, .001); bloque(piedra, 0, 0, w, d, .03, alto, r, .008); });
  // mesita redonda lateral
  K.mesita = (x, y, { r = .22, alto = .46, piedra = 'travertino' } = {}) => K.en(x, y, 0, () => { bloque(piedra, 0, 0, 2 * r, 2 * r, alto - .028, alto, r, .006, { nc: 11 }); disco('negro', 0, 0, .012, alto - .027, .014, .014, 18); bloque('negro', 0, 0, r * 1.25, r * 1.25, 0, .012, r * .625, .003, { nc: 11 }); });
  // tapete liso con canto. Origen: centro
  K.tapete = (x, y, w, d, m = 'tapeteCrudo', r = .02) => K.en(x, y, 0, () => K.decor(() => bloque(m, 0, 0, w, d, .006, .018, r, .004)));
  KSIMPLE.tapeteCrudo = () => kTono('rugPileB', [1.06, 1.07, 1.08], .8); KSIMPLE.tapeteGris = () => kTono('rugPileB', [.72, .74, .77], .6);

  /* ---------- carpintería lisa ---------- */
  // hojas lisas de x0 a x1 en el plano y (cara al frente), con juntas de 3 mm; n número de hojas o lista de anchos. grueso .019
  const frentes = (x0, x1, y, z0, z1, n = 2, m = 'robleV', j = .003) => { const W = Array.isArray(n) ? n : Array(n).fill((x1 - x0) / n), t = W.reduce((a, b) => a + b, 0), l = []; let x = x0; const b = W.map(w => { const a = x; x += w / t * (x1 - x0); return [a + j / 2, x - j / 2]; });
    b.forEach(([p, q]) => pon(m, kitBox(q - p, z1 - z0, .019, .0015), (p + q) / 2, y - .0095, (z0 + z1) / 2, 0, 0, 0, new THREE.BoxGeometry(q - p, z1 - z0, .019))); }; K.frentes = frentes;
  // mueble volado contra el muro. Origen: centro del paño del muro; w × d × (z0..z1), n puertas; cubierta de piedra opcional; luz: tira escondida abajo
  K.volado = (x, y, giro, { w = 1.8, d = .4, z0 = .3, z1 = .68, n = 4, m = 'robleV', cubierta = null, luz = true, ranura = true } = {}) => K.en(x, y, giro, () => { const zt = z1 - (cubierta ? .022 : 0), g = ranura ? .018 : 0;
    caja(m, -w / 2, .003, w / 2, d - .021, z0, zt, .002); plana('sombra', -w / 2 + .012, d - .0215, w / 2 - .012, d - .0195, z0 + .004, zt - .004); frentes(-w / 2, w / 2, d, z0, zt - g, n, m);
    if (cubierta) caja(cubierta, -w / 2 - .004, .003, w / 2 + .004, d + .006, zt + .001, z1, .003); if (luz) K.tira(-w / 2 + .08, .06, w / 2 - .08, .07, z0 - .006, z0 - .001); });
  const macizo = (x0, y0, x1, y1) => plana('relleno', x0, y0, x1, y1, .9, .903); K.macizo = macizo;   // relleno invisible: un mueble hueco no cuenta como piso libre en el mapa de paso
  // clóset liso de piso a techo. Origen: centro del paño del muro; hojas lisas con uñero corrido; abierto: índice del módulo sin puerta, con luz y pocas prendas
  K.closet = (x, y, giro, { w, h = C.H1 - .004, d = .6, n = Math.max(2, Math.round(w / .5)), m = 'laca', abierto = -1, interior = 'roble', prendas = ['lino', 'tinta', 'arena', 'terracota', 'gris', 'olivo'] } = {}) => K.en(x, y, giro, () => { const x0 = -w / 2, u = w / n, AB = [].concat(abierto);
    plana('sombra', x0 + .01, .02, w / 2 - .01, d - .05, 0, .06);
    for (let i = 0; i < n; i++) { const a = x0 + i * u, b = a + u; if (!AB.includes(i)) { caja(m, a, .003, b, d - .021, .058, h, .001); macizo(a + .03, .03, b - .03, d - .05); plana('sombra', a + .002, d - .0212, b - .002, d - .0192, .062, h - .004); frentes(a, b, d, .06, h, 1, m, .004); const c = (i % 2 === (AB[0] >= 0 && i > AB[0] ? (AB[0] + 1) % 2 : 0)) ? b - .022 : a + .006; plana('sombra', c, d - .0005, c + .016, d + .0006, .95, 1.25); continue; }
      caja(interior, a, .003, b, .022, .058, h, .001); [[a, a + .02], [b - .02, b]].forEach(([p, q]) => caja(interior, p, .022, q, d - .002, .058, h, .0015)); [[.058, .08], [.5, .522], [2.1, 2.122], [h - .02, h]].forEach(([p, q]) => caja(interior, a + .02, .022, b - .02, d - .012, p, q, .0015));
      frentes(a + .024, b - .024, d - .02, .084, .496, 2, interior); K.tira(a + .03, .03, b - .03, .038, 2.088, 2.096); barra('negro', [a + .02, d * .5, 1.99], [b - .02, d * .5, 1.99], .011, 12);
      K.decor(() => { const k = Math.min(prendas.length, Math.floor((u - .14) / .1)); for (let q = 0; q < k; q++) prenda(prendas[(q + i) % prendas.length], a + .11 + q * .105, d * .5, 1.99, q); if (K.zapatos) { K.zapatos((a + b) / 2 - (u > .46 ? .12 : 0), d * .55, .523, i % 2 ? 'azulC' : 'blanco', PI); if (u > .46) K.zapatos((a + b) / 2 + .13, d * .55, .523, 'cuero', PI); } }); } });
  // prenda colgada, vista de canto: hombros a lo largo de y
  const prenda = (m, x, y, z, k = 0) => { const L = [.86, 1.02, .8, .95][k % 4], a = .215; tubo('negro', [[x, y, z + .006], [x, y + .012, z + .03], [x, y - .004, z + .035], [x, y, z - .035]], .0022, 10, 5);
    pon(m, anillos([[0, .19, .016], [.12, .195, .02], [.5, .2, .021], [.8, a, .019], [.9, a, .02], [.955, .15, .02], [1, .055, .017]].map(([t, b, g], i) => ({ a: g * (1 + .25 * Math.sin(i * 2.1 + k)), b, r: g * .8, x: .006 * Math.sin(t * 5 + k), z: L * t })), { nc: 3, ns: 4, forma: ([X, Y, Z], i) => [X + .006 * Math.sin(Y * 34 + k) * (1 - Z / L), Y, Z] }), x, y, z - .04 - L); };
  K.prenda = prenda;
  // repisa única volada con luz abajo
  K.repisa = (x, y, giro, { w = 2, d = .24, z = 1.4, m = 'roble', luz = true } = {}) => K.en(x, y, giro, () => { caja(m, -w / 2, .002, w / 2, d, z, z + .032, .003); if (luz) K.tira(-w / 2 + .05, .02, w / 2 - .05, .028, z - .006, z - .001); });
  // panel de muro en placas con junta fina (travertino, roble). Origen: paño del muro; nx × nz placas
  K.revestir = (x, y, giro, x0, x1, z0, z1, { m = 'travertino', g = .014, nx = 1, nz = 1, junta = .003 } = {}) => K.en(x, y, giro, () => { const w = (x1 - x0) / nx, h = (z1 - z0) / nz, l = []; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) l.push(kitUv(new THREE.BoxGeometry(w - (nx > 1 ? junta : 0), h - (nz > 1 ? junta : 0), g - .001).translate(x0 + (i + .5) * w, z0 + (k + .5) * h, g / 2 + .0005)));
    pon(m, l.length > 1 ? mergeGeometries(l) : l[0], 0, 0, 0, 0, 0, 0, new THREE.BoxGeometry(x1 - x0, z1 - z0, g).translate((x0 + x1) / 2, (z0 + z1) / 2, g / 2)); if (l.length > 1) plana('sombra', x0 + .004, .001, x1 - .004, g - .004, z0 + .004, z1 - .004); });

  /* ---------- luz ---------- */
  K.spot = (x, y, h = C.H1) => K.en(x, y, 0, () => { disco('laca', 0, 0, h - .006, h - .0005, .04, .04, 24); disco('sombra', 0, 0, h - .008, h - .0058, .031, .031, 20); K.decor(() => pon('led', new THREE.CircleGeometry(.021, 20).rotateX(PI / 2), 0, 0, h - .0095)); });   // solo alumbra hacia abajo: de canto salpicaba el plafón
  K.cajillo = C.cajillo; K.rejilla = C.rejilla;   // de index.html: cajillo(x0, y0, x1, y1, altura, lados, vuelo) y rejilla(x, y, largo, giro, altura)
  // lámpara lineal: barra fina con difusor abajo, colgada de dos cables; z = cara de abajo
  K.lineal = (x, y, giro, { L = 1.7, z = 1.62, techo = C.H1 } = {}) => K.en(x, y, giro, () => { bloque('negro', 0, 0, L, .034, z + .012, z + .05, .008, .002); K.decor(() => plana('globeGlow', -L / 2 + .012, -.0125, L / 2 - .012, .0125, z + .004, z + .013)); [-1, 1].forEach(s => barra('negro', [s * L * .36, 0, z + .05], [s * L * .36, 0, techo - .012], .0012, 6)); caja('laca', -L * .4, -.02, L * .4, .02, techo - .014, techo - .001, .003); });
  // anillo de luz: aro negro con difusor por dentro, tres cables a un florón
  K.anillo = (x, y, { R = .7, z = 3.65, techo = 6.25 } = {}) => K.en(x, y, 0, () => { const aro = (r0, r1, z0, z1, n = 96) => new THREE.LatheGeometry([[r0, z0], [r1, z0], [r1, z1], [r0, z1], [r0, z0]].map(([a, b]) => new THREE.Vector2(a, b)), n).toNonIndexed(); const a = aro(R - .006, R + .014, 0, .05); a.computeVertexNormals(); pon('negro', a, 0, 0, z); const b = aro(R - .02, R - .0075, .007, .043); b.computeVertexNormals(); K.decor(() => pon('globeGlow', b, 0, 0, z));
    for (let k = 0; k < 3; k++) { const q = k * 2 * PI / 3 + .5; barra('negro', [Math.cos(q) * R, Math.sin(q) * R, z + .05], [Math.cos(q) * .05, Math.sin(q) * .05, techo - .02], .0013, 6); } disco('negro', 0, 0, techo - .022, techo - .001, .075, .075, 40); });
  // lámpara de mesa: cilindro de piedra y globo opalino; dentro de un K.en
  K.lamparita = (x, y, z, s = 1) => K.decor(() => { bloque('travertino', x, y, .1 * s, .1 * s, z, z + .12 * s, .05 * s, .004); pon('globeGlow', new THREE.SphereGeometry(.075 * s, 30, 20), x, y, z + .185 * s); });
  // lámpara de pie: vástago negro y disco opalino orientado al piso
  K.lamparaPie = (x, y, { alto = 1.5, giro = 0 } = {}) => K.en(x, y, giro, () => { bloque('negro', 0, 0, .26, .26, 0, .014, .13, .003, { nc: 10 }); barra('negro', [0, 0, .014], [0, 0, alto], .0085, 14); barra('negro', [0, 0, alto - .02], [0, .24, alto - .02], .0065, 10); disco('negro', 0, .28, alto - .05, alto - .012, .13, .115, 44); K.decor(() => disco('globeGlow', 0, .28, alto - .055, alto - .0495, .115, .115, 40)); });
  // aplique de barra para muro exterior
  K.aplique = (x, y, giro, z = 1.75, L = .3) => K.en(x, y, giro, () => { caja('negro', -L / 2, .002, L / 2, .06, z, z + .035, .004); K.tira(-L / 2 + .01, .012, L / 2 - .01, .05, z - .004, z - .0005); });

  /* ---------- objetos (contados: 3 por cuarto) ---------- */
  K.vasija = (x, y, z, s = 1, m = 'caliza', forma = 0) => K.decor(() => torno(m, x, y, z, [[[0, 0], [.07, 0], [.12, .06], [.135, .14], [.1, .24], [.05, .29], [.047, .33], [.038, .33], [.036, .28], [0, .25]], [[0, 0], [.055, 0], [.075, .1], [.07, .26], [.035, .38], [.03, .46], [.022, .46], [0, .4]], [[0, 0], [.1, 0], [.165, .035], [.2, .085], [.192, .09], [.15, .045], [.08, .022], [0, .018]]][forma].map(([a, b]) => [a * s, b * s])));
  K.libros = (x, y, z, ms = ['lino', 'gris'], giro = .1) => K.decor(() => { let q = z; ms.forEach((m, i) => { const w = .29 - i * .03, d = .22 - i * .02, h = .026 - i * .003; bloque(m, x, y, w, d, q, q + h, .003, .002, { nc: 2, giro: giro + i * .12 }); q += h + .0005; }); });
  // cuadro grande: tela con textura propia, bastidor fino. Origen: centro del paño del muro; z = centro
  K.cuadro = (x, y, giro, w, h, z, tex) => K.en(x, y, giro, () => K.decor(() => { const c = .012; caja('roble', -w / 2 - c, .004, w / 2 + c, .034, z - h / 2 - c, z + h / 2 + c, .002); plana('sombra', -w / 2 - .003, .03, w / 2 + .003, .0345, z - h / 2 - .003, z + h / 2 + .003); pon(typeof tex === 'string' ? tex : KMAT['cuadro' + tex.uuid] || (KMAT['cuadro' + tex.uuid] = M({ map: tex, roughness: .95 })), new THREE.PlaneGeometry(w, h), 0, .0355, z); }));
  // cortinas de lino recogidas a los lados. Origen: centro del vano en el paño del muro; W ancho total, an ancho de cada paño
  K.cortinas = (x, y, giro, W, zt, an = .4) => C.kPanos(x, y, giro, W, zt, an);
  // pantalla al ras: dentro de un K.en; y = cara del muro
  K.pantalla = (x, y, z0, z1, w) => { caja('negro', x - w / 2, y, x + w / 2, y + .022, z0, z1, .003); pon('pantalla', new THREE.PlaneGeometry(w - .014, z1 - z0 - .014), x, y + .0226, (z0 + z1) / 2); };

  /* ---------- dormir ---------- */
  // cama. Origen: centro de la cabecera en el paño del muro; y hacia los pies. w ancho del colchón, l largo; cab: {w ancho, h alto, m material, n paneles}; pie: material del plaid al pie (el acento) o null
  K.cama = (x, y, giro, { w = 1.6, l = 2.0, tela = 'lino', edredon = 'lino', cab = {}, pie = null, base = 'roble', almohadas = 2 } = {}) => K.en(x, y, giro, () => { const H = { w: w + .1, h: .98, m: 'crudo', n: 2, ...cab }, y0 = .13, zP = .235, zC = .47;
    for (let i = 0; i < H.n; i++) { const u = H.w / H.n, cx = -H.w / 2 + (i + .5) * u; pon(H.m, gCojin(u - .006, H.h - .06, .095, { r: .035, re: .035, copa: .012, hunde: 0, arruga: .0012, costura: 0, ns: 6, sem: i + 1, recta: true }), cx, .012, .06 + (H.h - .06) / 2, PI / 2, 0, 0, borde(u, H.h - .06, .095, .02).translate(0, .048, 0)); }
    plana('sombra', -w / 2 + .1, y0 + .06, w / 2 - .1, y0 + l - .12, 0, .1); caja(base, -w / 2 - .05, y0 - .01, w / 2 + .05, y0 + l + .05, .09, zP, .008);
    cojin('lino', 0, y0 + l / 2, zP - .006, w, l, zC - zP, { r: .07, re: .05, copa: .008, hunde: 0, ns: 8 });
    // edredón con peso: cubre desde .62 hasta los pies y cae a los lados
    const yD = y0 + .66, lD = l - .66 + .02; pon(C.kMatTwo(edredon), C.kDrapeGeo(w + .02, lD, .06, [.26, .26, .24, .0], .008, .006, 4), 0, yD + lD / 2, zC + .03);
    cojin(edredon, 0, yD + .06, zC + .012, w + .07, .3, .058, { r: .028, re: .027, copa: .006, hunde: 0, arruga: .003, costura: 0, sem: 7, ns: 12 });
    const aw = Math.min(.74, (w - .06) / 2); [-1, 1].forEach(s => { K.pluma('crudo', s * (w / 4 + .005), y0 + .2, zC - .01, aw - .02, .52, .2, .42, 0, s + 3); K.pluma(tela, s * (w / 4 + .01), y0 + .38, zC - .005, aw - .06, .44, .19, .62, s * .04, s + 5); });
    if (pie) pon(C.kMatTwo(pie), C.kDrapeGeo(w + .075, .52, .06, [.3, .3, 0, 0], .008, .005, 4), 0, y0 + l - .42, zC + .05); });
  // buró volado con cajón y lamparita. Origen: centro en el paño del muro
  K.buro = (x, y, giro, { w = .5, d = .38, z = .34, h = .17, lampara = true, m = 'robleV' } = {}) => K.en(x, y, giro, () => { caja(m, -w / 2, .003, w / 2, d - .021, z, z + h, .002); plana('sombra', -w / 2 + .008, d - .0212, w / 2 - .008, d - .0195, z + .004, z + h - .004); frentes(-w / 2, w / 2, d, z, z + h - .02, 1, m); if (lampara) K.lamparita(0, d * .48, z + h + .0008, 1); });

  /* ---------- baño ---------- */
  // cubierta con huecos: [{x, y, w, d, r}]. Losa de z0 a z1
  const losaHuecos = (m, x0, y0, x1, y1, z0, z1, H, c = .004) => { const S = new THREE.Shape([[x0 + c, y0 + c], [x1 - c, y0 + c], [x1 - c, y1 - c], [x0 + c, y1 - c]].map(([a, b]) => new THREE.Vector2(a, -b))); H.forEach(h => S.holes.push(new THREE.Path(curva(h.w / 2, h.d / 2, h.r ?? .03, 6, 1).map(([a, b]) => new THREE.Vector2(a + h.x, -(b + h.y))))));
    const g = new THREE.ExtrudeGeometry(S, { depth: z1 - z0 - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 2, curveSegments: 6 }); g.rotateX(-PI / 2); g.translate(0, c, 0); pon(m, kitUv(g), 0, 0, z0, 0, 0, 0, new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0).translate((x0 + x1) / 2, (z1 - z0) / 2, (y0 + y1) / 2)); }; K.losaHuecos = losaHuecos;
  // vaso de tarja u ovalín bajo una losa: paredes hacia adentro
  const vaso = (m, x, y, w, d, z1, h, r = .03) => { const q = (i, z, k = 0) => ({ a: w / 2 - i, b: d / 2 - i, r: Math.max(.012, r - i * .3) + k, z }); const g = anillos([q(-.004, z1), q(-.002, z1 - h * .5), q(.004, z1 - h + .03), q(.012, z1 - h + .01, .01), q(.035, z1 - h, .02), q(Math.min(w, d) * .3, z1 - h - .003, .02)], { nc: 6, tapa0: false }); const ix = g.index.array, n = g.attributes.normal, p = g.attributes.position; let s = 0; for (let i = 0; i < p.count; i++) s += p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i); if (s > 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.computeVertexNormals(); }
    pon(m, g, x, y, 0); disco('bronce', x, y, z1 - h - .002, z1 - h + .002, .021, .021, 24); }; K.vaso = vaso;
  // grifo de cubierta de un solo cuerpo, negro. alto y vuelo hacia +y
  const grifo = (x, y, z, alto = .26, vuelo = .15, m = 'bronce') => { disco(m, x, y, z, z + .006, .024, .024, 24); tubo(m, [[x, y, z], [x, y, z + alto * .75], [x, y + vuelo * .12, z + alto * .95], [x, y + vuelo * .5, z + alto], [x, y + vuelo * .9, z + alto * .93], [x, y + vuelo, z + alto * .78]], .0105, 30, 12); barra(m, [x + .012, y, z + .055], [x + .062, y, z + .07], .0055, 10); }; K.grifo = grifo;
  // lavabo volado de piedra. Origen: centro en el paño del muro. n ovalines; cajón de roble debajo
  K.lavabo = (x, y, giro, { w = .8, d = .46, z = .86, n = 1, piedra = 'travertino', mueble = 'robleV' } = {}) => K.en(x, y, giro, () => { const h = .11, u = w / n, H = Array.from({ length: n }, (_, i) => ({ x: -w / 2 + (i + .5) * u, y: d * .54, w: Math.min(.44, u - .16), d: .29, r: .04 }));
    losaHuecos(piedra, -w / 2, .002, w / 2, d, z - h, z, H, .004); H.forEach(q => { vaso('ceramica', q.x, q.y, q.w, q.d, z - .004, .095, .04); grifo(q.x, .075, z, .21, .13); });
    if (mueble) { caja(mueble, -w / 2 + .01, .003, w / 2 - .01, d - .035, z - h - .27, z - h - .012, .002); plana('sombra', -w / 2 + .02, .02, w / 2 - .02, d - .03, z - h - .013, z - h + .002); frentes(-w / 2 + .01, w / 2 - .01, d - .014, z - h - .27, z - h - .014, n, mueble); } K.tira(-w / 2 + .06, .05, w / 2 - .06, .06, z - h - .278, z - h - .272); });
  // espejo liso con halo. Origen: centro en el paño del muro; w × de z0 a z1. Refleja de verdad (entra en MIRRORS)
  K.espejo = (x, y, giro, w, z0, z1, { redondo = false, radio = 0 } = {}) => K.en(x, y, giro, () => { const g = new THREE.Object3D(), p = P(x, y); g.position.set(p.x, C.nivelActual(), p.z); g.rotation.y = giro; g.updateMatrixWorld(); const b = .035, zm = (z0 + z1) / 2;
    if (redondo) { pon('espejo', new THREE.CylinderGeometry(w / 2, w / 2, .006, 64).rotateX(PI / 2), 0, .032, zm); const h = new THREE.TorusGeometry(w / 2 - .03, .005, 8, 64); K.decor(() => pon('led', h, 0, .014, zm)); MIRRORS.push({ g, r: w / 2 / .96 - .004, x: 0, y: zm - .01, z: .0235 }); return; }
    if (radio) { const h = z1 - z0, pl = (m, i, y0, y1) => { const s = new THREE.Shape(curva(w / 2 - i, h / 2 - i, radio - i, 8, 1).map(([a, c]) => new THREE.Vector2(a, c))); pon(m, new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }), 0, y0, zm); };   // esquinas redondas y halo
      pl('negro', .04, .002, .018); K.decor(() => pl('led', .018, .0185, .024)); pl('espejo', 0, .029, .035); MIRRORS.push({ g, w: w - .004, h: h - .004, rad: radio - .002, x: 0, y: zm - .01, z: .0232 }); return; }
    plana('negro', -w / 2 + .05, .002, w / 2 - .05, .028, z0 + .05, z1 - .05); K.tira(-w / 2 + b, .012, w / 2 - b, .02, z0 + b, z0 + b + .008); K.tira(-w / 2 + b, .012, w / 2 - b, .02, z1 - b - .008, z1 - b); K.tira(-w / 2 + b, .012, -w / 2 + b + .008, .02, z0 + b + .01, z1 - b - .01); K.tira(w / 2 - b - .008, .012, w / 2 - b, .02, z0 + b + .01, z1 - b - .01);
    plana('espejo', -w / 2, .029, w / 2, .035, z0, z1); MIRRORS.push({ g, w: w - .003, h: z1 - z0 - .003, x: 0, y: zm - .01, z: .0232 }); });
  // inodoro suspendido con placa. Origen: centro en el paño del muro
  K.wc = (x, y, giro) => K.en(x, y, giro, () => { const L = .53, W = .36, q = (k, w, l, z, r = .17) => ({ a: w / 2, b: l / 2, r: [.03, Math.min(r, w / 2)], y: .004 + l / 2, z }); caja('ceramica', -.09, .002, .09, .06, .16, .34, .02);
    pon('ceramica', anillos([q(0, .16, .3, .125, .07), q(0, .21, .37, .14, .1), q(0, .29, .45, .2, .14), q(0, .335, .505, .28), q(0, .352, .525, .34), q(0, .356, L, .392), q(0, .35, L - .006, .4)], { nc: 9, ns: 2 }), 0, 0, 0, 0, 0, 0, borde(W, L, .27, .12).translate(0, .265, .27));
    pon('ceramica', anillos([q(0, .352, .455, .4035), q(0, .36, .462, .408), q(0, .36, .462, .43), q(0, .352, .455, .4375), q(0, .3, .4, .439)].map(f => ({ ...f, y: f.y + .064 })), { nc: 9, ns: 2 })); plana('bronce', -.11, .002, .11, .01, .98, 1.1); plana('sombra', -.0015, .0101, .0015, .0106, .985, 1.095); });
  // regadera: cancel(es) fijos de vidrio, losa de piedra, lluvia, monomando y dren lineal. En coordenadas del plano:
  // {x0, y0, x1, y1, muro 'N'|'S'|'O'|'E' donde van las llaves, vidrios [[xa, ya, xb, yb]], piso, muros: lados que se forran}
  K.regadera = ({ x0, y0, x1, y1, muro = 'O', vidrios = [], piedra = 'travertino', muros = '', alto = C.H1, lluvia = .42 }) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, d = y1 - y0, g = .012;
    K.en(cx, cy, 0, () => { caja('caliza', -w / 2 + .001, -d / 2 + .001, w / 2 - .001, d / 2 - .001, .002, .016, .002); const lx = muro === 'O' || muro === 'E'; const t = lx ? [(muro === 'O' ? -w / 2 + .1 : w / 2 - .1), 0, .05, d - .3] : [0, (muro === 'N' ? -d / 2 + .1 : d / 2 - .1), w - .3, .05]; plana('sombra', t[0] - t[2] / 2, t[1] - t[3] / 2, t[0] + t[2] / 2, t[1] + t[3] / 2, .016, .0172); });
    const R = { N: [cx, y0, 0, w], S: [cx, y1, PI, w], O: [x0, cy, PI / 2, d], E: [x1, cy, -PI / 2, d] }; [...muros].forEach(l => { const [a, b, q, L] = R[l]; K.revestir(a, b, q, -L / 2 + (l === 'O' || l === 'E' ? 0 : g), L / 2 - (l === 'O' || l === 'E' ? 0 : g), 0, alto - .002, { m: piedra, g, nx: Math.max(1, Math.round(L / 1.2)), nz: 1 }); });
    const [a, b, q] = R[muro], o = muros.includes(muro) ? g : 0; K.en(a, b, q, () => { tubo('bronce', [[0, o, 2.12], [0, lluvia, 2.12]], .011, 2, 12); disco('bronce', 0, lluvia, 2.095, 2.107, .145, .145, 48); barra('bronce', [0, lluvia, 2.106], [0, lluvia, 2.125], .013, 14); caja('bronce', -.05, o, .05, o + .008, .98, 1.16, .003); barra('bronce', [0, o + .008, 1.1], [0, o + .05, 1.1], .02, 24); barra('bronce', [0, o + .042, 1.1], [.06, o + .046, 1.1], .005, 8); });
    vidrios.forEach(([xa, ya, xb, yb]) => { const L = Math.hypot(xb - xa, yb - ya), r = -Math.atan2(yb - ya, xb - xa); K.en((xa + xb) / 2, (ya + yb) / 2, r, () => { pon(mat.glassG, new THREE.BoxGeometry(L, 2.05, .01), 0, 0, .02 + 1.025); plana('negro', -L / 2, -.008, L / 2, .008, .004, .02); plana('negro', -L / 2, -.008, L / 2, .008, 2.07, 2.084); }); }); };
  // tina exenta ovalada de piedra mate. Origen: centro; w a lo largo. llave: lado del llenador de piso ('N' en el marco) o null
  K.tina = (x, y, giro, { w = 1.7, d = .8, h = .56, m = 'ceramica', llave = true } = {}) => K.en(x, y, giro, () => { const a = w / 2, b = d / 2, q = (i, z, e = 2.7) => ({ a: a - i, b: b - i, e, z }); pon(m, anillos([q(.13, 0), q(.1, .012), q(.07, .1), q(.03, .32), q(.006, h - .03), q(0, h - .012), q(.004, h - .003), q(.012, h), q(.022, h - .003), q(.028, h - .014), q(.045, h - .15), q(.09, h - .36), q(.15, h - .42), q(.28, h - .435)], { nc: 10, ns: 3 }), 0, 0, 0, 0, 0, 0, borde(w, d, h, .3, 2.7).translate(0, h / 2, 0)); disco('bronce', 0, 0, h - .436, h - .431, .03, .03, 28);
    if (llave) { const Y = -b - .1; bloque('bronce', 0, Y, .09, .09, 0, .01, .045, .002); tubo('bronce', [[0, Y, 0], [0, Y, .78], [0, Y + .03, .87], [0, Y + .12, .9], [0, Y + .22, .885], [0, Y + .25, .85]], .014, 40, 14); barra('bronce', [0, Y, .62], [.09, Y, .62], .008, 10); } });

  /* ---------- trabajo, cocina, lavado y exterior ---------- */
  // silla de trabajo tapizada sobre base negra de cinco puntas. Origen: centro; frente a +y
  K.sillaTrabajo = (x, y, giro, { tela = 'gris' } = {}) => K.en(x, y, giro, () => { for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5 + .3, c = Math.cos(a), q = Math.sin(a); barra('negro', [c * .03, q * .03, .085], [c * .275, q * .275, .066], .014, 10, .009); disco('negro', c * .275, q * .275, .002, .058, .024, .024, 18); } disco('negro', 0, 0, .06, .4, .024, .024, 20); bloque('negro', 0, 0, .3, .28, .385, .405, .03, .003);
    cojin(tela, 0, .01, .4, .5, .48, .085, { r: .12, re: .036, copa: .014, hunde: .012, costura: .002 }); banda(tela, [[.255, .1], [.262, -.06], [.2, -.2], [0, -.25], [-.2, -.2], [-.262, -.06], [-.255, .1]], t => { const k = Math.pow(Math.sin(PI * t), .7); return [.43 , .6 + .27 * k]; }, .055, { n: 36, rs: 9 }); });
  // escritorio en L: cubierta de roble sobre un costado macizo y un gabinete de cajones. Marco: esquina en el origen; la cubierta principal corre en +y (largo l, ancho d) y el retorno en -x (hasta -wr, ancho dr)
  K.escritorioL = (x, y, giro, { l = 2, d = .78, wr = 1.15, dr = .7, alto = .74, m = 'roble' } = {}) => K.en(x, y, giro, () => { const S = new THREE.Shape([[0, 0], [d, 0], [d, l], [0, l], [0, dr], [-wr, dr], [-wr, 0]].map(([a, b]) => new THREE.Vector2(a, -b))), c = .005, g = new THREE.ExtrudeGeometry(S, { depth: .036 - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: 2 }); g.rotateX(-PI / 2); pon(m, kitUv(g), 0, 0, alto - .036 + c, 0, 0, 0, new THREE.ExtrudeGeometry(S, { depth: .036, bevelEnabled: false }).rotateX(-PI / 2));
    caja('robleV', .06, l - .11, d - .06, l - .06, 0, alto - .0365, .004); caja('robleV', d - .1, .06, d - .06, l - .111, 0, alto - .0365, .004); caja(m, -wr + .02, .05, -wr + .5, dr - .05, .1, alto - .0365, .003); plana('sombra', -wr + .06, .08, -wr + .46, dr - .09, 0, .1); plana('sombra', -wr + .03, dr - .0505, -wr + .49, dr - .0485, .105, alto - .042);
    for (let i = 0; i < 3; i++) frentes(-wr + .02, -wr + .5, dr - .03, .1 + i * .2, .1 + (i + 1) * .2 - .004, 1, m); });
  // monitor ultraancho; dentro de un K.en: x centro, y, z = cubierta
  K.monitor = (x, y, z, w = .86) => { bloque('negro', x, y, .24, .19, z + .001, z + .009, .02, .002); barra('negro', [x, y - .04, z + .008], [x, y - .035, z + .3], .013, 14); caja('negro', x - w / 2, y - .02, x + w / 2, y + .004, z + .115, z + .115 + w * .43, .004); pon('pantalla', new THREE.PlaneGeometry(w - .014, w * .43 - .014), x, y + .0048, z + .115 + w * .215); };
  // mueble de TV volado con pantalla al ras sobre panel. Origen: centro del paño del muro
  K.muroTV = (x, y, giro, { w = 1.9, d = .32, tv = 1.45, z = 1.22, panel = 'travertino', alto = null, n = 3 } = {}) => { if (panel) K.revestir(x, y, giro, -w / 2, w / 2, 0, alto || C.H1 - .004, { m: panel, g: .02, nx: 2, nz: 1 }); K.en(x, y, giro, () => K.pantalla(0, panel ? .0215 : .003, z - tv * .2813, z + tv * .2813, tv)); K.volado(x, y, giro, { w, d, z0: .26, z1: .5, n }); };
  // tramo de cocina contra muro: zoclo hundido, frentes lisos con uñero y cubierta de piedra con tarja y placa opcionales. Origen: centro del paño; w × d; tarja / placa: x en el marco
  K.barraMuro = (x, y, giro, { w = 3, d = .62, alto = .9, n = 5, m = 'robleV', cubierta = 'caliza', tarja = null, tw = .7, fondo = .05, salpica = null, huecos = [] } = {}) => K.en(x, y, giro, () => { const e = .03, zt = alto - e; plana('sombra', -w / 2 + .01, .02, w / 2 - .01, d - .08, 0, .1);
    const H = tarja == null ? [] : [{ x: tarja, y: d * .5, w: tw, d: .4, r: .02 }]; losaHuecos(cubierta, -w / 2, .002, w / 2, d, zt, alto, H, .003); H.forEach(h => { vaso('negro', h.x, h.y, h.w, h.d, alto - .008, .19, .02); grifo(h.x, .07, alto, .34, .19, 'negro'); });
    const cj = [...huecos.map(h => [h.x - h.w / 2, h.x + h.w / 2])].sort((a, b) => a[0] - b[0]), tr = []; let a = -w / 2; cj.forEach(([p, q]) => { if (p - a > .05) tr.push([a, p]); a = q; }); if (w / 2 - a > .05) tr.push([a, w / 2]);
    tr.forEach(([p, q]) => { const bajo = H.length && H[0].x > p && H[0].x < q ? .2 : 0; caja(m, p, .003, q, d - .042, .1, zt - .001 - bajo, .001); plana('sombra', p + .004, d - .0422, q - .004, d - .038, .104, zt - .004); frentes(p, q, d - .02, .1, zt - .024, Math.max(1, Math.round((q - p) / (w / n))), m); });
    if (salpica) caja(cubierta, -w / 2, .002, w / 2, .014, alto + .0005, salpica, .001); });
  // gabinete alto corrido, liso, con tira de luz abajo. Origen: centro del paño
  K.altos = (x, y, giro, { w = 3, d = .34, z0 = 1.5, z1 = C.H1 - .003, n = 5, m = 'laca' } = {}) => K.en(x, y, giro, () => { caja(m, -w / 2, .002, w / 2, d - .021, z0, z1, .001); plana('sombra', -w / 2 + .003, d - .0212, w / 2 - .003, d - .0192, z0 + .003, z1 - .003); frentes(-w / 2, w / 2, d, z0 - .012, z1, n, m); K.tira(-w / 2 + .03, .05, w / 2 - .03, .06, z0 - .007, z0 - .001); });
  // lavadora o secadora de frente; dentro de un K.en: x centro, frente en y
  K.lavadora = (x, y, d = .58, m = 'laca') => { caja(m, x - .297, y - d, x + .297, y, .012, .85, .006); plana('negro', x - .27, y + .0002, x + .27, y + .004, .765, .83); const g = r => pon(r[0], new THREE.CylinderGeometry(r[1], r[1], r[2], 56).rotateX(PI / 2), x, y + r[2] / 2 + r[3], .43); g(['negro', .205, .018, 0]); g(['pantalla', .168, .008, .0145]); };
  // parrilla de inducción al ras; dentro de un K.en
  K.placa = (x, y, w, d, z) => { plana('pantalla', x - w / 2, y - d / 2, x + w / 2, y + d / 2, z - .002, z + .0018); };
  // asador empotrado en una barra exterior; dentro de un K.en: tapa curva negra y panel de perillas al frente y1. Ocupa w × d sobre la cubierta z
  K.asador = (x, y, z, { w = .82, d = .5 } = {}) => { caja('negro', x - w / 2, y - d / 2, x + w / 2, y + d / 2, z + .001, z + .07, .006); pon('negro', new THREE.CylinderGeometry(d / 2 - .015, d / 2 - .015, w - .02, 40, 1, false, 0, PI).rotateZ(PI / 2), x, y, z + .068); barra('bronce', [x - w * .36, y + d / 2 - .005, z + .16], [x + w * .36, y + d / 2 - .005, z + .16], .011, 14); };
  // camastro bajo con respaldo levantado. Origen: centro; cabeza en -y. .72 × 1.95
  K.camastro = (x, y, giro, { tela = 'crudo', base = 'roble', w = .72, l = 1.95, sube = .5 } = {}) => K.en(x, y, giro, () => { bloque('sombra', 0, .05, w - .14, l - .3, 0, .1, .03, .002); bloque(base, 0, 0, w, l, .1, .17, .04, .006); const lr = .72, la = l - lr - .04; cojin(tela, 0, l / 2 - .02 - la / 2, .168, w - .04, la, .11, { r: .05, re: .04, copa: .008, ns: 9 });
    pon(tela, gCojin(w - .04, lr, .11, { r: .05, re: .04, copa: .01, hunde: 0 }), 0, -l / 2 + .02 + lr - Math.cos(sube) * lr / 2 - .0, .17 + Math.sin(sube) * lr / 2, sube, 0, 0, null); barra('negro', [-w * .3, -l / 2 + .16, .17], [-w * .3, -l / 2 + .2, .17 + Math.sin(sube) * lr * .8], .008, 8); barra('negro', [w * .3, -l / 2 + .16, .17], [w * .3, -l / 2 + .2, .17 + Math.sin(sube) * lr * .8], .008, 8); });
  // banca de piedra o concreto: losa volada sobre soporte hundido. Origen: centro del paño; cojin: material del colchoncillo
  K.banca = (x, y, giro, { w = 2, d = .45, alto = .42, e = .09, m = 'travertino', cojin: tc = null, luz = true, pie = true } = {}) => K.en(x, y, giro, () => { caja(m, -w / 2, .003, w / 2, d, alto - e, alto, .006); if (pie) [-1, 1].forEach(s => caja(m, s * (w / 2 - .3) - .05, .003, s * (w / 2 - .3) + .05, d - .12, 0, alto - e - .001, .004)); if (luz) K.tira(-w / 2 + .1, .05, w / 2 - .1, .06, alto - e - .006, alto - e - .001); if (tc) { const n = Math.max(1, Math.round(w / 1.3)), u = (w - .04) / n; for (let i = 0; i < n; i++) cojin(tc, -w / 2 + .02 + (i + .5) * u, d / 2 + .01, alto + .001, u - .008, d - .05, .085, { r: .04, re: .034, copa: .01, ns: 8, sem: i + 2 }); } });

  /* ---------- plantas ---------- */
  const { vHoja, vMalla, vTubo, vRama, G } = C;
  // maceta de piedra; dentro de un K.en
  K.maceta = (x, y, r = .2, h = .4, m = 'caliza') => { pon(m, anillos([{ a: r * .78, b: r * .78, r, z: 0 }, { a: r * .84, b: r * .84, r, z: .01 }, { a: r, b: r, r, z: h - .012 }, { a: r - .004, b: r - .004, r, z: h }, { a: r - .022, b: r - .022, r, z: h }, { a: r - .028, b: r - .028, r, z: h - .04 }], { nc: 9 }), x, y, 0, 0, 0, 0, borde(2 * r, 2 * r, h, r).translate(0, h / 2, 0)); disco('tierra', x, y, h - .05, h - .035, r - .026, r - .026, 30); };
  // planta alta de hoja grande (ave del paraíso) en maceta. s = tamaño (1 → 1.9 m). Las hojas no cuentan para el paso, la maceta sí
  K.planta = (x, y, s = 1, { r = .19, h = .38, sem = 1 } = {}) => { K.en(x, y, 0, () => K.maceta(0, 0, r, h)); { const g = G(x, y), L = [], T = [], R = k => .5 + .5 * seno(k, sem); for (let i = 0; i < 11; i++) { const k = i / 10, a = i * 2.39996 + (R(i) - .5) * .3, H = (1.5 - .8 * k) * s * (.94 + .12 * R(i + 20)), out = (.08 + .26 * k) * s, c = Math.cos(a), q = Math.sin(a), b = [c * out, h + H * .88, q * out];
      T.push(vTubo([[c * .03 * s, h - .05, q * .03 * s], [c * out * .35, h + H * .42, q * out * .35], b], (.0105 - .003 * k) * s, 6, 5)); L.push(vHoja(b, a, 1.25 - .35 * k, 1.0 + .5 * k, (.6 - .14 * k) * s, (.2 - .04 * k) * s, { nu: 6, nt: 9, fold: .22, tag: Math.min(9, Math.round(k * 9)), onda: .05 })); }
      vMalla(g, T, KM('strelStem')); vMalla(g, L, KM('strelLeaf')); C.topaMuros(g, x, y); } };
  // olivo plantado en el suelo: tronco torcido, tres brazos y copa abierta. alto total ≈ 3.3 s
  K.olivo = (x, y, s = 1, z = 0) => { const g = G(x, y), T = [vRama([[0, z, 0], [.07 * s, z + .5 * s, .05 * s], [-.02 * s, z + .95 * s, -.03 * s], [.05 * s, z + 1.35 * s, .02 * s]], .115 * s, .075 * s, 16, 10)], R = [[.62, .1, 2.25], [-.55, .3, 2.4], [.1, -.62, 2.35], [-.2, -.25, 2.75], [.3, .55, 2.55]]; R.forEach(([a, b, c], i) => T.push(vRama([[.04 * s, z + 1.28 * s, .02 * s], [a * .4 * s, z + (1.28 + (c - 1.28) * .5) * s, b * .4 * s], [a * s, z + c * s, b * s]], .05 * s, .013 * s, 10, 7)));
    vMalla(g, T, mat.corteza); R.forEach(([a, b, c], i) => C.crown(g, a * .95 * s, z + (c + .12) * s, b * .95 * s, .52 * s, 62, mat.oliveLeaf, .13 * s, .72)); return g; };
  K.agave = (x, y, s = 1, z = 0) => C.agave(G(x, y), 0, z, 0, s);
  // arbusto columnar contra un muro
  K.arbusto = (x, y, s = 1, z = 0, m = mat.oliveLeaf) => { const g = G(x, y); vMalla(g, [vRama([[0, z, 0], [.02, z + .35 * s, .01], [0, z + .7 * s, 0]], .022, .012, 6, 6)], mat.corteza); C.crown(g, 0, z + .82 * s, 0, .3 * s, 84, m, .085 * s, 1.35); return g; };
  // jardinera de concreto. Origen: centro
  K.jardinera = (x, y, w, d, h, giro = 0, m = 'concPot') => K.en(x, y, giro, () => { const t = .035; plana('sombra', -w / 2 + .03, -d / 2 + .03, w / 2 - .03, d / 2 - .03, 0, .03); caja(m, -w / 2, -d / 2, w / 2, -d / 2 + t, .025, h, .005); caja(m, -w / 2, d / 2 - t, w / 2, d / 2, .025, h, .005); caja(m, -w / 2, -d / 2 + t + .0005, -w / 2 + t, d / 2 - t - .0005, .025, h, .004); caja(m, w / 2 - t, -d / 2 + t + .0005, w / 2, d / 2 - t - .0005, .025, h, .004); plana('sombra', -w / 2 + t, -d / 2 + t, w / 2 - t, d / 2 - t, .03, h - .06); K.decor(() => plana('gravel', -w / 2 + t, -d / 2 + t, w / 2 - t, d / 2 - t, h - .06, h - .035)); });
  return K;
}
