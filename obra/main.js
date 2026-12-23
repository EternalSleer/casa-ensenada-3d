// Basado en flat-to-3d/04-build-time-lapse de Sam Aing (MIT), ver LICENSE-flat-to-3d.txt.
// Secuencia de obra: un scroll por cuarenta semanas.
// El cargador es el programa escribiéndose. La hoja se dibuja semana a semana (los seis dibujos a la vez, cada uno hasta su semana).
// El scroll se zambulle en el dibujo 01 hasta la calle frente al terreno todavía vacío (la obra no arranca hasta que el terreno terminó de
// dibujarse) y luego recorre la obra mientras la casa sube, piso por piso: la cimentación paso a paso rodeando el lote (trazo, cepas, plantilla,
// acero, zapatas, contratrabes, impermeabilizante, relleno, drenaje, plástico, malla y firme), los muros de block de planta baja pegados hilada por hilada, la cimbra y el armado de la losa 2.80,
// los muros de planta alta, el bosque de puntales de la sala de doble altura, la terraza y la azotea desde arriba, los aplanados, el jardín y la cocina,
// y llega a la entrega en la semana 40; después se aleja hasta que la casa vuelve a ser el dibujo 06.
//   ?v=12.5  salta a una posición del scroll, en alturas de pantalla      ?still   se salta el cargador y el dibujo, para fotos
//   ?w=18    fuerza la semana de la obra                                  ?rays    revisa que la cámara no atraviese nada
//   ?offline el reloj es virtual y tools/offline.mjs lo avanza un cuadro a la vez
import * as THREE from 'three';
import { makeTextures, makeMaterials, buildWorld, U, PROG, TILES, WEEKS, V, propsAt } from './world.js';
import * as WORLD from './world.js';   // blocksAt es opcional: si world.js aún no lo exporta, el chip no cuenta piezas
import { CX, CZ } from './casa.js';
import { buildStage } from './stage.js';
import { buildDetalles } from './detalles.js';
import { makePipe, aim } from './pipe.js';

const SEQ = window.SEQ, pad = SEQ.pad;
const Q = new URLSearchParams(location.search);
const STILL = Q.has('still'), OFFLINE = Q.has('offline'), RAYS = Q.has('rays');
const WQ = Q.has('w') ? +Q.get('w') : null;
const PHONE = innerWidth <= 700;
const DPR = Math.min(+(Q.get('dpr') || devicePixelRatio || 1), PHONE ? 1.25 : 2);
let DPR_REAL = PHONE ? DPR : Math.min(DPR, 1.5);
const raf = () => new Promise((r) => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(f); setTimeout(f, 80); });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const setP = (p) => { SEQ.real = true; SEQ.progress = Math.max(SEQ.progress, p || 0); };
const stepRange = (a, b) => async (f) => { setP(a + (b - a) * f); await raf(); };
const C = (h) => new THREE.Color(h);
const DEG = Math.PI / 180;

// ---------------------------------------------------------------- arranque
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.setClearColor(0xefebe2, 1);
renderer.info.autoReset = false;   // un cuadro son varios render(): las llamadas se cuentan por cuadro, no por render
setP(0.34); await raf();

// cielo, sol y bruma. La mañana nítida mientras sube la obra y la luz dorada de la tarde en la entrega.
const sunDir = (az, el) => V(Math.cos(el * DEG) * Math.cos(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG) * Math.sin(az * DEG));
const SUN_AM = sunDir(70, 28), SUN_MID = sunDir(250, 40), SUN_PM = sunDir(212, 21);
const SKY = { am: { zen: C('#4274b0'), hor: C('#e2dbca'), glow: C('#ffcf94') }, pm: { zen: C('#4a6fa0'), hor: C('#edd4ae'), glow: C('#ffab5c') } };
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uSun: { value: SUN_AM.clone() }, uZen: { value: SKY.am.zen.clone() }, uHor: { value: SKY.am.hor.clone() }, uGlow: { value: SKY.am.glow.clone() }, uGround: { value: C('#746654') }, uEnv: { value: 0 }, uNight: { value: 0 }, uDrift: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform vec3 uSun, uZen, uHor, uGlow, uGround; uniform float uEnv, uNight; uniform vec2 uDrift; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = d.y;
      vec3 c = mix(uHor, uZen, pow(smoothstep(-.02, .55, h), .5));
      vec2 q = d.xz / max(d.y + .06, .02) * 1.6 + vec2(3.1, 7.4) + uDrift;
      float n = 0., a = .55; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 5; i++) { vec2 f = fract(q), ip = floor(q); f = f * f * (3. - 2. * f);
        float h00 = fract(sin(dot(ip, vec2(127.1, 311.7))) * 43758.5), h10 = fract(sin(dot(ip + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5);
        float h01 = fract(sin(dot(ip + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5), h11 = fract(sin(dot(ip + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5);
        n += a * mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y); q = m * q + uDrift * .35; a *= .5; }   // cada octava corre a su paso: la nube cambia de forma al avanzar
      float cl = smoothstep(.54, .80, n) * smoothstep(.0, .06, h) * (1. - smoothstep(.25, .6, h)) * (1. - uEnv);
      c = mix(c, mix(uHor * 1.06, vec3(1.), .5 * (1. - uNight)) * (1.04 - .16 * smoothstep(.66, .9, n)), cl * (.85 - .45 * uNight));   // el centro, más denso, se sombrea
      float s = max(dot(d, uSun), 0.);
      c += uGlow * (pow(s, 5.) * .32 + pow(s, 64.) * .5) * smoothstep(-.1, .2, h);
      if (uNight > .5) { vec3 g = d * 90., id = floor(g); float r = fract(sin(dot(id, vec3(12.9898, 78.233, 37.719))) * 43758.5453);   // pocas estrellas, fijas: no titilan
        if (r > .955) c += vec3(.85, .9, 1.) * smoothstep(.2, .07, length(fract(g) - .5)) * smoothstep(.5, .8, uNight) * smoothstep(.04, .25, h) * (.4 + 12. * (r - .955)); }
      if (uEnv > .5) c = mix(uGround, c, smoothstep(-.06, .02, h));
      gl_FragColor = vec4(c, 1.); }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMat);
sky.scale.setScalar(2400); sky.renderOrder = -1; sky.frustumCulled = false;
sky.userData.sets = { main: skyMat, paper: null, nd: null }; sky.userData.sky = true;

// los reflejos salen del mismo cielo, con la tierra bajo el horizonte
const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), skyMat));
skyMat.uniforms.uEnv.value = 1;
const ENV = new THREE.PMREMGenerator(renderer).fromScene(envScene, 0.02).texture;
skyMat.uniforms.uEnv.value = 0;
const T = await makeTextures(renderer, PHONE, stepRange(0.34, 0.48));
setP(0.48); await raf();

// ---------------------------------------------------------------- cámaras: llaves [pantallas, ojo (x, altura, y), mira (x, altura, y)] en coordenadas del plano
const cam = new THREE.PerspectiveCamera(2, 1, 1, 2000);
const EYE_FOV = PHONE ? 74 : 66;   // lente abierta: en cada cuarto se ve el cuarto, no un pedazo de muro
const PL = (x, h, y) => V(x - CX, h, y - CZ);   // plano [x, altura, y] -> mundo
// la axonometría de la hoja: centrada en la casa entera (de -0.95 a 8.20 m) para que las láminas 04–06 no se recorten
const K0 = { T: PL(6.245, 3.4, 10.3), az: 128, el: 33.5, h: 11.5, fov: 2 };
// dentro del dibujo 01, las cepas llenando la pantalla
const K1 = { T: PL(6.2, -0.5, 11.5), az: 128, el: 33.5, h: PHONE ? 15 : 8.0, fov: 2 };
const toK = (E, Tg, fov) => {
  const d = E.clone().sub(Tg), D = d.length();
  return { T: Tg.clone(), az: Math.atan2(d.z, d.x) * 180 / Math.PI, el: Math.asin(d.y / D) * 180 / Math.PI, h: D * Math.tan(fov * Math.PI / 360), fov };
};
const EDGE = [PL(6.40, 1.62, 25.0), PL(6.30, -0.4, 15.5)];   // a la altura de los ojos, en la calle frente a las cepas
const K3 = toK(EDGE[0], EDGE[1], EYE_FOV);
const lerpK = (a, b, t, o = {}) => {
  const tf = o.f ?? t, te = o.e ?? t, tt = o.T ?? t, th = o.h ?? t;
  return { T: a.T.clone().lerp(b.T, tt), az: lerp(a.az, b.az, te), el: lerp(a.el, b.el, te), h: lerp(a.h, b.h, th), fov: Math.exp(lerp(Math.log(a.fov), Math.log(b.fov), tf)) };
};

// guion: la cámara, la semana de obra y la hora del día en una sola tabla. Cada llave:
//   [pantallas desde la anterior, semana, ojo x, altura, y, mira x, altura, y, sol?]   sol = [elevación°, azimut°, noche 0–1]
// La cámara recorre todas las llaves en UNA curva continua; las tomas de dron (D1–D7) muestran la casa entera mientras pasa algo grande.
const DIVE = 6; // la zambullida ocupa las primeras seis alturas de pantalla
const ORB = (th, r, h, L = [6.5, 2.5, 11]) => [+(L[0] + 0.84 * r * Math.cos(th * DEG)).toFixed(2), +(h * 0.94).toFixed(2), +(L[2] + 0.84 * r * Math.sin(th * DEG)).toFixed(2), ...L];   // órbita: θ 0 oriente, 90 calle, 180 poniente, 270 jardín
const GUION = [
  // A  cimentación completa (sem 0→6.4), rodeando el lote por fuera a 4–6.5 m
  [0, 0, 6.40, 1.62, 25.0, 6.30, -0.4, 15.5, [27, 70, 0]], [0.7, 0.5, 5.00, 3.60, 25.5, 6.0, -0.3, 12.0], [0.7, 1.05, 0.50, 5.50, 24.0, 6.2, -0.5, 11.0],
  [0.75, 1.6, -4.50, 6.50, 17.0, 6.3, -0.8, 10.0], [0.75, 2.15, -4.50, 6.00, 7.0, 6.3, -0.9, 8.5], [0.75, 2.65, -2.00, 5.50, -2.5, 6.5, -0.9, 8.0, [36, 80, 0]],
  [0.75, 3.15, 5.00, 5.00, -3.5, 7.5, -0.7, 8.5], [0.7, 3.7, 6.40, 4.60, 1.0, 6.6, -0.4, 11.0], [0.9, 4.2, 6.30, 4.40, 1.5, 6.3, -0.3, 9.0],
  [1.0, 4.6, 5.00, 4.00, 6.0, 10.5, -0.5, 8.0], [1.1, 5.0, 3.00, 4.00, 12.5, 7.0, -0.2, 6.5], [0.7, 5.45, 4.00, 3.60, 16.5, 8.0, -0.2, 12.5],
  [0.6, 5.85, 6.45, 2.40, 19.5, 7.5, -0.2, 14.5], [0.4, 6.0, 6.40, 1.64, 17.6, 4.2, 0.0, 14.6], [0.7, 6.4, 6.40, 1.65, 14.8, 6.0, 0.6, 10.0, [42, 100, 0]],
  // D1  sube sobre el firme limpio y rodea de la calle al oriente mientras arrancan los muros de planta baja
  [0.8, 6.6, 6.4, 6.5, 19.0, 6.3, 0.5, 11.0],
  [0.9, 6.9, ...ORB(80, 21, 11.5, [6.3, 1, 10.5]), [36, 120, 0]],
  [0.9, 7.4, ...ORB(52, 22, 11.5, [6.3, 1, 10.5])],
  [0.9, 7.9, ...ORB(22, 21.5, 11, [6.3, 1, 10.5]), [40, 80, 0]],
  // B  muros de planta baja por dentro: baja por arriba (aún no hay losa), muro y = 11.82, estudio, sala y cocina
  [0.84, 8.15, 14.5, 7.5, 13.5, 5.0, 0.8, 11.2],
  [0.85, 8.35, 7.4, 4.2, 9.8, 3.2, 0.8, 12.4],
  [0.76, 8.55, 6.7, 3.2, 9.4, 2.6, 0.7, 13.4, [46, 100, 0]],
  [0.58, 8.7, 6.3, 3.0, 10.4, 2.2, 0.8, 14.0],
  [0.58, 8.82, 6.4, 2.9, 11.2, 2.4, 0.8, 14.8],
  [0.58, 8.92, 6.2, 2.9, 12.0, 2.2, 0.8, 15.0],
  [0.4, 9.0, 5.6, 2.9, 12.4, 1.9, 0.8, 13.4],
  [0.53, 9.15, 4.8, 2.9, 12.6, 1.8, 0.8, 11.2],
  [0.53, 9.3, 5.6, 3.0, 12.6, 2.0, 0.8, 9.5],
  [0.61, 9.42, 6.4, 3.1, 12.2, 2.6, 0.8, 8.2],
  [0.4, 9.5, 6.45, 3.0, 11.2, 2.4, 0.8, 7.0],
  [0.61, 9.6, 5.2, 3.0, 10.2, 2.0, 0.8, 6.0],
  [0.9, 9.72, 4.6, 3.0, 7.6, 4.0, 1.0, 2.0],
  [1.05, 9.85, 6.4, 3.0, 6.8, 9.4, 1.0, 4.6, [48, 130, 0]],
  // D2  planta baja a corona: sube de la cocina y orbita del poniente al jardín
  [0.94, 10.0, -3.0, 7.5, 8.0, 7.0, 1.0, 9.5],
  [0.77, 10.15, ...ORB(188, 20.5, 11.5), [40, 155, 0]],
  [0.85, 10.4, ...ORB(230, 20, 11.5)],
  [0.77, 10.65, ...ORB(264, 19, 10), [34, 195, 0]],
  // C  bajo la cimbra de la losa 2.80: entra por el ventanal del jardín y sale de reversa
  [0.72, 10.8, 5.6, 4.4, -2.5, 5.8, 1.6, 8.0],
  [0.72, 11.0, 5.0, 1.62, 2.4, 5.6, 2.0, 10.0],
  [0.72, 11.2, 5.2, 1.62, 6.2, 6.8, 2.4, 12.0],
  [0.64, 11.35, 5.0, 1.62, 4.6, 7.0, 2.2, 11.0],
  [0.64, 11.45, 5.2, 3.3, 0.3, 7.0, 2.4, 9.0],
  // D3  casetón y armado, el colado de la 2.80 barre de punta a punta, anochece mientras fragua y amanece
  [1.04, 11.8, ...ORB(250, 19.5, 11.5), [36, 190, 0]],
  [1.14, 12.55, ...ORB(232, 20, 12.5), [30, 185, 0]],
  [0.76, 13.1, ...ORB(217, 20.5, 13), [20, 188, 0]],
  [0.57, 13.55, ...ORB(206, 21, 13), [8, 192, 0]],
  [0.7, 13.62, ...ORB(196, 21, 12.5), [3, 192, 1]],
  [0.6, 13.68, ...ORB(188, 20.5, 12.5), [3, 40, 1]],
  [0.85, 13.8, ...ORB(178, 20, 12), [12, 45, 0]],
  // E  muros de planta alta cuarto por cuarto (todavía sin losa encima): baja desde el poniente, siempre por las puertas
  [0.72, 13.9, -1.0, 9.5, 13.5, 6.5, 3.0, 8.0],
  [0.72, 14.05, 5.5, 6.2, 11.3, 4.5, 3.5, 5.0, [30, 60, 0]],
  [0.58, 14.15, 6.00, 5.40, 9.6, 4.0, 3.4, 3.65],
  [0.5, 14.3, 7.00, 5.40, 9.2, 9.6, 3.2, 4.4],
  [0.43, 14.4, 7.90, 5.40, 9.2, 9.6, 3.2, 4.4],
  [0.4, 14.5, 8.10, 5.40, 8.0, 10.0, 3.2, 3.6],
  [0.58, 14.65, 9.00, 5.60, 7.4, 11.0, 3.0, 2.4],
  [1.6, 15.1, 8.00, 5.40, 9.8, 5.5, 3.2, 4.5, [50, 90, 0]],
  [1.6, 15.3, 6.45, 5.20, 11.3, 3.5, 3.4, 12.6],
  [0.3, 15.4, 6.35, 5.60, 12.42, 3.0, 3.2, 13.6],
  [0.35, 15.55, 4.90, 5.90, 12.46, 2.8, 3.0, 15.4],
  [0.3, 15.7, 4.55, 6.00, 13.6, 2.6, 3.0, 17.4],
  [0.6, 15.9, 3.40, 6.00, 15.0, 0.5, 3.0, 15.5],
  [0.75, 16.1, 4.90, 6.20, 12.46, 7.0, 2.9, 16.0],
  [0.35, 16.25, 6.30, 6.30, 12.40, 8.2, 2.9, 15.5],
  [0.25, 16.35, 6.38, 6.30, 12.55, 7.0, 2.9, 16.2],
  [0.25, 16.45, 6.33, 6.30, 13.2, 6.33, 2.9, 16.0],
  [0.3, 16.6, 6.33, 6.00, 14.6, 8.0, 3.0, 18.4],
  [0.3, 16.7, 6.60, 5.20, 14.8, 9.8, 3.2, 18.5],
  [0.45, 16.85, 6.00, 6.20, 14.2, 10.6, 3.0, 16.0],
  [0.6, 17.0, 5.80, 5.80, 14.8, 9.6, 3.2, 10.0],
  [0.6, 17.08, 6.20, 5.40, 13.2, 7.4, 3.6, 9.4, [40, 130, 0]],
  // D4  sale por arriba antes de que llegue la cimbra: dos plantas de block desde la calle
  [0.85, 17.15, 6.5, 8.8, 18.5, 6.6, 3.0, 11.0],
  [0.94, 17.35, ...ORB(96, 22, 11.5, [6.3, 2.5, 11]), [34, 145, 0]],
  [0.94, 17.75, ...ORB(76, 22, 10.5, [6.3, 2.5, 11])],
  // D5  cimbra, armado y colado de la 5.60, segundo anochecer
  [1.4, 18.3, ...ORB(92, 21, 13, [6.5, 3, 11]), [34, 165, 0]],
  [1.17, 18.8, ...ORB(105, 21, 14, [6.5, 3, 11]), [27, 182, 0]],
  [1.17, 19.35, ...ORB(120, 21.5, 14, [6.5, 3, 11]), [16, 190, 0]],
  [0.82, 19.75, ...ORB(131, 21.5, 13.5, [6.5, 3, 11]), [8, 195, 0]],
  [0.91, 19.82, ...ORB(141, 21.5, 13, [6.5, 3, 11]), [3, 195, 1]],
  [0.6, 19.88, ...ORB(149, 21, 13, [6.5, 3, 11]), [3, 40, 1]],
  [0.75, 20.0, ...ORB(159, 20.5, 12.5, [6.5, 3, 11]), [12, 45, 0]],
  // H  terraza: muros del volumen y pretiles a pie, y la subida a ver armar la azotea
  [0.96, 20.3, 0.0, 10.5, 9.5, 7.0, 6.0, 11.5, [28, 60, 0]],
  [0.8, 20.7, 4.20, 7.20, 9.0, 6.0, 6.4, 12.0],
  [0.64, 21.1, 4.30, 7.20, 10.2, 5.67, 6.5, 11.0],
  [0.8, 21.9, 3.00, 7.20, 6.0, 6.5, 6.6, 12.0, [46, 100, 0]],
  [0.88, 22.8, 3.40, 10.0, 7.8, 8.4, 7.9, 12.0],
  // D6  azotea armada y colada, la casa completa en bruto y el tercer anochecer
  [1.17, 23.2, ...ORB(194, 20.5, 14, [6.5, 3.5, 11]), [28, 188, 0]],
  [0.9, 23.8, ...ORB(182, 21, 15, [6.5, 3.5, 11]), [17, 196, 0]],
  [0.63, 24.3, ...ORB(170, 21.5, 14.5, [6.5, 3.5, 11]), [8, 200, 0]],
  [0.7, 24.45, ...ORB(159, 21.5, 14, [6.5, 3.5, 11]), [3, 200, 1]],
  [0.6, 24.5, ...ORB(150, 21.5, 14, [6.5, 3.5, 11]), [3, 55, 1]],
  [0.75, 24.65, ...ORB(139, 21.5, 13.5, [6.5, 3.5, 11]), [12, 60, 0]],
  // D7  el aplanado cubre el block, lambrín, cancelería y barandales: calle, poniente y jardín
  [0.92, 25.5, ...ORB(116, 21, 11.5, [6.5, 3, 11]), [28, 68, 0]],
  [1.01, 26.6, ...ORB(137, 21, 10.5, [6.5, 3, 11])],
  [1.01, 27.6, ...ORB(163, 21, 10.5, [6.5, 3, 11]), [45, 105, 0]],
  [1.01, 28.8, ...ORB(195, 20.5, 11, [6.5, 3, 11])],
  [0.92, 29.8, ...ORB(224, 20, 11, [6.5, 3, 11]), [45, 165, 0]],
  [0.92, 30.8, ...ORB(250, 19, 11.5, [6.5, 3, 11])],
  // I  acabados con tiempo: terraza, bajada por fuera, jardín, cocina, comedor, sala
  [0.96, 31.4, 4.5, 11.5, 0.5, 6.0, 5.8, 9.0],
  [0.88, 31.9, 3.4, 10.0, 8.6, 3.2, 5.8, 15.0, [50, 115, 0]],   // loseta y sala exterior
  [1.12, 32.5, 4.8, 8.6, 10.8, 2.6, 5.8, 16.6],
  [1.88, 33.0, 5.2, 8.6, 10.2, 2.2, 5.9, 10.0],   // comedor exterior
  [1.7, 33.45, 4.0, 8.8, 9.4, 4.6, 5.6, 4.6],   // asador y barra
  [1.0, 33.7, 7.4, 10.8, 10.4, 6.4, 5.6, 4.8],   // libra el pretil del volumen
  [1.0, 34.0, 10.8, 8.9, 7.8, 7.8, 5.4, 5.0],   // jardinera y jacuzzi llenandose
  [0.5, 34.5, 10.2, 9.3, 7.6, 8.0, 5.4, 4.9],
  [1.5, 34.95, 4.5, 9.8, 9.0, 2.4, 5.6, 4.6, [46, 135, 0]],   // por encima del volumen y de la pergola
  [1.0, 35.0, 3.8, 9.8, 3.6, 1.6, 4.2, 3.0],
  [1.0, 35.05, 4.0, 7.0, 1.4, 0.8, 3.0, 3.5],
  [0.88, 35.15, 5.0, 4.4, -0.6, 2.8, 1.5, 5.0],
  [0.88, 35.4, 6.00, 1.70, 1.6, 6.2, 1.5, 5.8],
  [0.7, 35.55, 7.85, 1.70, 2.62, 11.0, 1.25, 4.0],   // de frente al vano antes de cruzarlo: la cocina se ve por la puerta
  [0.4, 35.7, 9.02, 1.71, 3.08, 11.2, 1.2, 4.1, [38, 150, 0]],
  [0.75, 36.0, 9.60, 1.72, 3.13, 10.4, 0.95, 5.4],
  [0.7, 36.35, 9.05, 1.74, 4.25, 10.3, 0.9, 5.6],
  [1.55, 37.4, 7.25, 1.70, 4.25, 2.0, 1.5, 7.8],
  [0.88, 37.95, 7.20, 1.75, 7.6, 3.6, 1.0, 10.2, [28, 150, 0]],
  [0.8, 38.2, 7.10, 1.75, 8.2, 3.5, 1.1, 9.2],
  [0.88, 38.8, 7.00, 1.75, 8.3, 3.4, 1.8, 5.6],
  [0.88, 39.5, 6.60, 1.70, 8.0, 2.8, 2.8, 5.2],
  [0.8, 40.0, 7.20, 1.70, 8.10, 2.2, 1.5, 4.2, [21, 148, 0]],
];
// en celular la lente vertical corta los lados: las tomas lejanas se alejan un poco más
const farOut = (e, l) => {
  if (!PHONE) return e;
  const d = e.map((v, i) => v - l[i]), f = 1 + 0.28 * sm(13, 19, Math.hypot(...d));
  return e.map((v, i) => l[i] + d[i] * f);
};
// la toma de la fachada: en celular, más atrás para que quepa
const FRONT_EYE = PHONE ? [2.4, 1.9, 35.2] : [4.0, 1.65, 29.6];
const KEYS = [], DAY_KEYS = [];
{
  let v = DIVE;
  for (const r of GUION) {
    v += r[0];
    const l = [r[5], r[6], r[7]], e = farOut([r[2], r[3], r[4]], l);
    KEYS.push({ v, week: r[1], e, l });
    if (r[8]) DAY_KEYS.push([v, ...r[8]]);
  }
}
const CAM_P = new THREE.CatmullRomCurve3(KEYS.map((k) => PL(...k.e)), false, 'centripetal');
const CAM_L = new THREE.CatmullRomCurve3(KEYS.map((k) => PL(...k.l)), false, 'centripetal');
// v -> índice de llave con velocidad continua (Hermite monótona): la cámara no da tirones al pasar por una llave
const SLOPE = KEYS.map((k, i) => {
  const h0 = i ? k.v - KEYS[i - 1].v : 0, h1 = i < KEYS.length - 1 ? KEYS[i + 1].v - k.v : 0;
  if (!i) return 0.4 / h1;
  if (!h1) return 0.6 / h0;
  const a = 2 * h1 + h0, b = h1 + 2 * h0;
  return (a + b) / (a * h0 + b * h1);
});
const V_END = KEYS[KEYS.length - 1].v;   // la entrega
function rawAt(x) {
  let i = 0; while (i < KEYS.length - 2 && x > KEYS[i + 1].v) i++;
  const h = KEYS[i + 1].v - KEYS[i].v, t = (x - KEYS[i].v) / h, t2 = t * t, t3 = t2 * t;
  const f = (-2 * t3 + 3 * t2) + (t3 - 2 * t2 + t) * h * SLOPE[i] + (t3 - t2) * h * SLOPE[i + 1];
  const u = clamp((i + f) / (KEYS.length - 1), 0, 1);
  return { P: CAM_P.getPoint(u), L: CAM_L.getPoint(u) };
}
// la mirada se promedia en ±0.9 pantallas (menos junto a los extremos): así ningún giro es brusco
function walkAt(v) {
  const x = clamp(v, DIVE, V_END), c = rawAt(x), w = Math.min(0.9, x - DIVE, V_END - x);
  if (w < 1e-3) return c;
  const sum = V(0, 0, 0);
  for (let i = -5; i <= 5; i++) { const r = i ? rawAt(x + (w * i) / 5) : c; sum.addScaledVector(r.L.clone().sub(r.P).normalize(), 6 - Math.abs(i)); }
  const d = c.L.distanceTo(c.P);
  return { P: c.P, L: sum.setLength(d).add(c.P) };
}
// la semana en cada punto del scroll. La zambullida termina en la semana 0: el terreno vacío. La obra empieza a moverse cuando la cámara ya está en la calle.
const W_DIVE = 0;
const WEEK_KEYS = KEYS.map((k) => [k.v, k.week]);
function weekAt(v) {
  if (v <= WEEK_KEYS[0][0]) return WEEK_KEYS[0][1];
  for (let i = 1; i < WEEK_KEYS.length; i++) if (v <= WEEK_KEYS[i][0]) {
    const [a, wa] = WEEK_KEYS[i - 1], [b, wb] = WEEK_KEYS[i];
    return lerp(wa, wb, sm(0, 1, (v - a) / (b - a)) * 0.35 + (v - a) / (b - a) * 0.65);
  }
  return WEEKS;
}
const weekToV = (w) => { let a = DIVE, b = V_END; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (weekAt(m) < w) a = m; else b = m; } return b; };
// face: la cámara sale de la casa, sube sobre ella y baja a la calle mientras cae la hora azul; faceHold: la casa encendida; out: sale a la hoja
const E0 = V_END;
const END = { face: [E0, E0 + 5.6], faceHold: [E0 + 5.6, E0 + 7.2], out: [E0 + 7.2, E0 + 8.9], unpour: [E0 + 8.9, E0 + 9.9], zoom: [E0 + 9.9, E0 + 11], total: E0 + 11.6 };
// hora del día en v: { el, az, n }
const NIGHT_END = 0.74;
function dayAt(v) {
  if (v > V_END) {
    const f = clamp((v - END.face[0]) / (END.face[1] - END.face[0]), 0, 1), back = sm(END.out[0], END.out[0] + 1.5, v);
    return { el: lerp(lerp(21, 7, sm(0, 0.8, f)), 24, back), az: 148, n: NIGHT_END * sm(0.25, 1, f) * (1 - back) };
  }
  const K = DAY_KEYS;
  let i = 1; while (i < K.length - 1 && v > K[i][0]) i++;
  const a = K[i - 1], b = K[i], t = clamp((v - a[0]) / (b[0] - a[0]), 0, 1);
  return { el: lerp(a[1], b[1], t), az: lerp(a[2], b[2], t), n: lerp(a[3], b[3], sm(0, 1, t)) };
}
const KW = toK(...(() => { const w = walkAt(V_END); return [w.P, w.L, EYE_FOV]; })());
const KF = toK(PL(...FRONT_EYE), PL(6.7, 3.5, 19.3), EYE_FOV);   // la fachada principal desde la calle (eje 9)
const KF_EYE = 1.65;
// del final del recorrido (dentro de la cocina) la cámara sale por la puerta del jardín por donde entró, sube por detrás de la casa, la
// rodea por el poniente mirándola y baja a la calle frente a la fachada. La mirada gira siempre hacia el mismo lado (≈320° en total),
// así no hay vaivenes. Llaves [t 0–1, ojo x, altura, y, mira x, altura, y] del plano, curva suave como LEGS.
const FACE_KEYS = [
  [0, 7.20, 1.70, 8.10, 2.2, 1.5, 4.2], [0.11, 8.55, 1.74, 4.45, 5.47, 1.45, 0.51], [0.18, 9.55, 1.75, 3.55, 5.31, 1.6, 0.9], [0.25, 9.45, 1.75, 3.12, 5.59, 1.7, 2.08], [0.35, 8.30, 1.85, 3.08, 4.31, 1.9, 3.36],
  [0.405, 7.00, 2.3, 1.8, 2.27, 2.3, 5.78], [0.59, 5.55, 4.6, -1.4, 5.49, 2.8, 9.52], [0.67, -1.5, 9.5, 1.0, 6.6, 3.0, 10.0], [0.79, -6.5, 13.0, 12.5, 6.8, 2.15, 13.0], [0.885, -2.0, 10.0, 26.0, 6.8, 3.3, 17.5], [1.0, ...FRONT_EYE, 6.7, 3.5, 19.3],
];
const FACE_P = new THREE.CatmullRomCurve3(FACE_KEYS.map((k) => PL(k[1], k[2], k[3])), false, 'centripetal');
const FACE_L = new THREE.CatmullRomCurve3(FACE_KEYS.map((k) => PL(k[4], k[5], k[6])), false, 'centripetal');
function faceRaw(f) {
  const t = lerp(f, ease(f), 0.15), n = FACE_KEYS.length;
  let i = 0; while (i < n - 2 && t > FACE_KEYS[i + 1][0]) i++;
  const u = (i + clamp((t - FACE_KEYS[i][0]) / (FACE_KEYS[i + 1][0] - FACE_KEYS[i][0]), 0, 1)) / (n - 1);
  return { P: FACE_P.getPoint(u), L: FACE_L.getPoint(u) };
}
// como en walkAt: la mirada se promedia (menos junto a los extremos) para que ningún giro sea un latigazo
function faceAt(f) {
  const c = faceRaw(f), w = Math.min(0.14, f, 1 - f);
  if (w < 1e-4) return toK(c.P, c.L, EYE_FOV);
  const sum = V(0, 0, 0);
  for (let i = -6; i <= 6; i++) { const r = i ? faceRaw(f + (w * i) / 6) : c; sum.addScaledVector(r.L.clone().sub(r.P).normalize(), 7 - Math.abs(i)); }
  return toK(c.P, sum.setLength(c.L.distanceTo(c.P)).add(c.P), EYE_FOV);
}

// los puntales se dejan pasillo donde pasa la cámara: muestras de su camino cada 0.1 de scroll
const SAMPLES = [];
for (let v = DIVE; v <= V_END + 1e-6; v += 0.1) { const w = walkAt(v); SAMPLES.push({ x: w.P.x, y: w.P.y, z: w.P.z, w: weekAt(v) }); }

const R = makeMaterials(T, ENV);
const scene = new THREE.Scene();
const world = await buildWorld({ R, T, phone: PHONE, samples: SAMPLES }, stepRange(0.5, 0.62));
scene.add(world);
const stage = buildStage(R);
scene.add(stage, buildDetalles(R), sky);
setP(0.62); await raf();

scene.fog = new THREE.Fog(SKY.am.hor.clone(), 160, 1400);
const sun = new THREE.DirectionalLight(0xffe7cc, 3.2);
const sunAt = V(0, 2, 0);
sun.position.copy(sunAt).addScaledVector(SUN_AM, 140); sun.target.position.copy(sunAt);
sun.castShadow = true; sun.shadow.mapSize.set(PHONE ? 2048 : 4096, PHONE ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 40, far: 260 });
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04;
const hemi = new THREE.HemisphereLight(0xd2e0ee, 0x8b7a63, 0.88);
scene.add(sun, sun.target, hemi);
const lamps = stage.userData.lights.map((l) => { const p = new THREE.PointLight(0xffc288, 0, 0, 2); p.position.copy(l.p); p.userData.k = l.k; scene.add(p); return p; });
U.real.value = W_DIVE;

// ---------------------------------------------------------------- pipeline
const pipe = makePipe(renderer, scene, cam, { ao: !PHONE, samples: 4 });
pipe.onAim = (c) => {
  const D = c.userData.D; scene.fog.near = D + 110; scene.fog.far = D + 1450;
  sky.position.copy(c.position);
  // cerros: solo si el cuadro alcanza a ver su pie; con el teleobjetivo de la hoja quedan fuera (estorbarían) y así no aparecen de golpe
  const topEl = Math.asin(c.getWorldDirection(sunAt.clone()).y) + Math.atan((1 + c.projectionMatrix.elements[9]) / c.projectionMatrix.elements[5]);
  world.userData.hills.visible = D < 450 && topEl > -Math.atan(Math.max(0, c.position.y) / (620 + D));
};
let W = innerWidth, H = innerHeight;
pipe.setSize(W, H, DPR, DPR_REAL);

// ---------------------------------------------------------------- la hoja
const sheet = document.getElementById('sheet');
const frames = [...document.querySelectorAll('.frame')], caps = [...document.querySelectorAll('figcaption')];
const prog = document.getElementById('prog'), nowEl = prog.querySelector('.now'), nowTag = nowEl.querySelector('b');
const dones = [...prog.querySelectorAll('.done')];
const chip = document.getElementById('chip'), notes = document.getElementById('notes'), hint = document.getElementById('hint'), bar = document.querySelector('.bar');
let REST = [];
const measure = () => {
  sheet.style.transform = 'none';
  REST = frames.map((f) => { const r = f.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
};
measure();

function clock(week, show) {
  prog.classList.toggle('clock', show);
  const f = clamp(week / WEEKS, 0, 1);
  nowEl.style.left = `calc(var(--lab) + (100% - var(--lab)) * ${f})`;
  nowTag.textContent = 'Sem ' + pad(clamp(Math.ceil(week - 1e-3), 0, WEEKS));
  nowTag.style.transform = `translateX(${-f * 100}%)`;   // en los extremos la etiqueta no se sale de la fila
  PROG.forEach(([, a, b], i) => { dones[i].style.transform = `scaleX(${clamp((week - a) / (b - a), 0, 1)})`; });
}

// ---------------------------------------------------------------- la luz según el punto del scroll (hora) y la semana (lámparas)
let shadowKey = '';
const MOON = sunDir(112, 46);
const NIGHT = { zen: C('#122451'), hor: C('#46629a'), glow: C('#8fa8e6'), dusk: C('#e0875a') };
const SUNC = { am: C('#ffe7cc'), low: C('#ffa663'), moon: C('#a4bcf2') };
const HEMI = { day: [C('#d2e0ee'), C('#8b7a63')], night: [C('#7d9be0'), C('#514a5c')] };
const GLASS = { day: C('#cfe2e6'), lit: C('#ffb35c') };
// la obra de noche: las lámparas de la entrega sirven de lámparas de obra y se mudan de etapa cuando están apagadas [x, altura, y]
const WORK = [
  [[3.8, 1.9, 6.0], [9.5, 4.2, 9.5], [3.8, 1.9, 14.5], [6.0, 4.2, 16.0]],
  [[3.8, 4.4, 6.0], [9.5, 6.9, 10.0], [3.8, 4.4, 15.0], [7.0, 6.9, 17.0]],
  [[3.8, 7.0, 6.0], [9.0, 7.2, 11.5], [4.0, 4.4, 15.0], [10.0, 9.4, 13.0]],
].map((l) => l.map((p) => PL(...p)));
const FRONT = [[9.75, 2.2, 17.6], [3.6, 1.9, 15.6], [8.0, 4.4, 17.2], [3.6, 4.4, 15.6]].map((p) => PL(...p));   // al final, la casa encendida hacia la calle
const bulbs = lamps.map(() => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 2) })); b.scale.setScalar(1e-3); scene.add(b); return b; });
// los reflejos salen del cielo de día: de noche se bajan
const ENVMATS = new Map();
scene.traverse((o) => { const m = o.userData.sets && o.userData.sets.main; if (m && m.isMeshStandardMaterial) ENVMATS.set(m, m.envMapIntensity); });
for (const m of Object.values(R)) if (m && m.isMeshStandardMaterial) ENVMATS.set(m, m.envMapIntensity);
let envN = 0;
function lightFor(v, week) {
  const { el, az, n } = dayAt(v), warm = 1 - sm(9, 34, el), moon = n >= 0.5;
  const dir = moon ? MOON : sunDir(az, el);
  sun.position.copy(sunAt).addScaledVector(dir, 140);   // solo cambia de sol a luna con intensidad cero
  if (moon) { sun.color.copy(SUNC.moon); sun.intensity = 1.35 * sm(0.5, 0.92, n); }
  else { sun.color.copy(SUNC.am).lerp(SUNC.low, warm); sun.intensity = lerp(3.15, 3.5, warm) * (1 - sm(0.02, 0.5, n)); }
  hemi.intensity = lerp(lerp(0.88, 0.76, warm), 1.05, n);
  hemi.color.copy(HEMI.day[0]).lerp(HEMI.night[0], n); hemi.groundColor.copy(HEMI.day[1]).lerp(HEMI.night[1], n);
  renderer.toneMappingExposure = lerp(1.04, 1.45, sm(0.2, 1, n));
  const u = skyMat.uniforms, dusk = sm(0, 0.3, n) * (1 - sm(0.35, 0.72, n));
  u.uSun.value.copy(dir); u.uNight.value = n;
  u.uZen.value.copy(SKY.am.zen).lerp(SKY.pm.zen, warm).lerp(NIGHT.zen, sm(0.12, 0.85, n));
  u.uHor.value.copy(SKY.am.hor).lerp(SKY.pm.hor, warm).lerp(NIGHT.dusk, dusk * 0.6).lerp(NIGHT.hor, sm(0.3, 0.92, n));
  if (moon) u.uGlow.value.copy(NIGHT.glow); else u.uGlow.value.copy(SKY.am.glow).lerp(SKY.pm.glow, warm);
  u.uGlow.value.multiplyScalar(sm(0, 0.3, Math.abs(n - 0.5)) * (moon ? 0.45 : 1));
  scene.fog.color.copy(u.uHor.value);
  world.userData.hills.children[0].material.color.setRGB(lerp(1, 0.2, n), lerp(1, 0.26, n), lerp(1, 0.46, n));
  if (n !== envN) { envN = n; for (const [m, k] of ENVMATS) m.envMapIntensity = k * (1 - 0.72 * n); }
  const interior = sm(37, 39.5, week), work = sm(0.15, 0.7, n) * (1 - sm(33, 34, week));
  const set = week < 16 ? 0 : week < 22 ? 1 : 2, front = sm(E0 + 0.3, E0 + 2.6, v);
  lamps.forEach((l, i) => {
    const s = stage.userData.lights[i % stage.userData.lights.length];
    if (week < 34) { l.position.copy(WORK[set][i % 4]); l.intensity = 36 * work; }
    else { l.position.copy(s.p).lerp(FRONT[i % 4], front); l.intensity = 7.5 * l.userData.k * interior * (1 + 1.8 * n); }
    bulbs[i].position.copy(l.position); bulbs[i].scale.setScalar(week < 34 && work > 0.001 ? work : 1e-3);
  });
  R.shade.emissiveIntensity = 2.6 * interior * (1 + 0.4 * n);
  R.led.emissiveIntensity = 2.4 * interior * (1 + 0.5 * n);
  const lit = sm(29, 31, week) * sm(0.3, 0.75, n);
  R.glass.color.copy(GLASS.day).lerp(GLASS.lit, lit); R.glass.opacity = lerp(0.09, 0.5, lit); R.glass.reflectivity = 0.26 * (1 - lit);
  U.uLit.value = lit;
  // barandales y canceles interiores: transparentes; de noche no reflejan el cielo de dia
  R.glassR.color.copy(GLASS.day).multiplyScalar(1 - 0.65 * n); R.glassR.reflectivity = 0.26 * (1 - 0.85 * n);
  U.uCeil.value = sm(24.6, 26, week) * (1 - 0.6 * n);
  const mx = world.userData.mixer; if (mx) mx.rotation.y = week * 21;   // revuelve mientras pasan las semanas
  const q = 0.15 * DEG;
  const key = [Math.round(week * 50), moon ? 'L' : Math.round(Math.atan2(dir.z, dir.x) / q), moon ? '' : Math.round(Math.asin(dir.y) / q), sun.intensity > 0.01].join();
  if (key !== shadowKey) { shadowKey = key; renderer.shadowMap.needsUpdate = true; }
}

// ---------------------------------------------------------------- calentamiento detrás del cargador
const screenRect = () => ({ x: 0, y: 0, w: W, h: H });
// compila los sombreadores de cada conjunto (papel, normales y sitio) sin bloquear el hilo, con el destino que usará cada uno
const setOf = (set) => scene.traverse((o) => {
  if (!o.isMesh) return;
  const s = o.userData.sets;
  if (!s) { o.visible = set === 'main'; return; }
  if (!s[set]) o.visible = false; else { o.visible = true; o.material = s[set]; }
});
{
  const sets = [['paper', pipe.paperRT, 0.66], ['nd', pipe.ndRT, 0.71], ['main', pipe.comp.readBuffer, 0.76]];
  for (const [set, rt, p] of sets) {
    setOf(set); renderer.setRenderTarget(rt);
    await renderer.compileAsync(scene, cam);
    renderer.setRenderTarget(null);
    setP(p); await raf();
  }
}
pipe.draw(TILES.map((t, i) => ({ rect: REST[i], cam: K0, now: t.w1, newFrom: t.w0 })));
setP(0.78); await raf();
{
  const warm = [[WEEKS, KW], [WEEKS, KF], [18, K3], [5.2, K3], [2.5, K3], [W_DIVE, K1]];
  for (let i = 0; i < warm.length; i++) {
    const [w, k] = warm[i];
    U.real.value = w; lightFor(k === KF ? END.faceHold[0] : DIVE, w); renderer.shadowMap.needsUpdate = true;
    pipe.real({ cam: k, rect: screenRect() });
    setP(0.78 + 0.16 * (i + 1) / warm.length); await raf();
  }
}
lightFor(DIVE, W_DIVE);
await document.fonts.ready;
setP(1);
// el cargador termina de llenarse solo (sube a lo más 90 % por segundo); el tope evita esperar si la pestaña está oculta
if (!OFFLINE) { const tw = performance.now(); while (SEQ.shown < 0.995 && performance.now() - tw < 5000) await raf(); SEQ.shown = Math.max(SEQ.shown, 1); }

// ---------------------------------------------------------------- la portada: se acomoda, aterriza y se dibuja
const S = { now: -1.6, drawT: -1, drawn: false };
const DRAW_S = 5.8;
const nowAt = (t) => -1.6 + (WEEKS + 1.6) * (t <= 0 ? 0 : t >= 1 ? 1 : (1 - Math.cos(Math.PI * Math.pow(t, 1.12))) / 2);
const LOADER_MS = 1900;
let heroT0 = OFFLINE ? LOADER_MS : Math.max(performance.now() + 300, LOADER_MS);
const HERO = [
  [0, () => {
    SEQ.docked = true;
    prog.querySelectorAll('.plan').forEach((p) => p.classList.add('in'));
    prog.classList.add('fly'); SEQ.place('dock'); prog.classList.add('docked');
    document.body.classList.add('ready');
  }],
  [350, () => document.body.classList.add('sheeton')],
  [520, () => document.body.classList.add('landed')],
  [1050, (t) => { prog.classList.remove('fly'); S.drawT = t; caps.forEach((c) => c.classList.add('go')); }],
];
let heroStep = 0;
function heroTick(t) {
  if (OFFLINE && t < LOADER_MS) { SEQ.progress = Math.min(1, t / (LOADER_MS - 300)); SEQ.shown = SEQ.progress; }
  while (heroStep < HERO.length && t >= heroT0 + HERO[heroStep][0]) HERO[heroStep++][1](heroT0 + HERO[heroStep - 1][0]);
}
if (STILL) {
  SEQ.docked = true; SEQ.place('dock'); prog.classList.add('docked');
  document.body.classList.add('ready', 'landed', 'sheeton'); caps.forEach((c) => c.classList.add('go', 'done')); hint.classList.add('on');
  S.now = WEEKS; S.drawn = true; heroStep = HERO.length;
}
if (OFFLINE) { SEQ.real = true; SEQ.progress = 0; SEQ.shown = 0; }

// ---------------------------------------------------------------- scroll
const track = document.getElementById('track');
track.style.height = (END.total + 1) * 100 + 'vh';
if (Q.has('v')) { history.scrollRestoration = 'manual'; scrollTo(0, +Q.get('v') * innerHeight); }
let sv = scrollY / innerHeight, last = OFFLINE ? 0 : performance.now();

// notas dentro del dibujo 01, con un halo de papel para que ninguna línea atraviese el texto. Puntos [x, altura, y] del plano.
const NOTES = [
  { p: PL(6.4, 0, 16.9), t: '±0.00 N.P.T. PLANTA BAJA', dx: 26, dy: -30 },
  { p: PL(3.0, -1.05, 11.82), t: '-1.05 FONDO DE CEPA', dx: -26, dy: 30 },
  { p: PL(1.43, -0.80, 6.0), t: 'ZAPATA CORRIDA 0.90 × 0.20 M', dx: -28, dy: 40, acc: true },
  { p: PL(12.49, -0.4, 9.0), t: 'CONTRATRABE 0.20 × 0.77 M', dx: 24, dy: 34 },
  { p: PL(9.73, -2.05, 16.9), t: 'CISTERNA 5,000 L · FONDO -2.20', dx: 30, dy: 34 },
  { p: PL(7.66, -1.0, 3.65), t: 'ZAPATA AISLADA 1.50 × 1.50 M · C2', dx: 26, dy: -34 },
  { p: PL(6.2, 0, 19.93), t: 'EJE 9 · CALLE', dx: -22, dy: 28 },
  { p: PL(4.5, 0, 0), t: 'EJE 1 · JARDÍN', dx: 24, dy: -28 },
];
notes.innerHTML = NOTES.map((n) => `<g><circle r="2.2" fill="#1d1d1f"/><line stroke="#1d1d1f" stroke-width=".9"/><rect class="nbg" rx="1" height="14"/><text ${n.acc ? 'class="acc"' : ''}>${n.t}</text></g>`).join('');
const noteEls = [...notes.children];
function drawNotes(alpha) {
  // pantalla oculta o sin medir (W, H o la lamina en 0): la camara queda con NaN; no se dibuja ninguna nota
  if (!(alpha > 0.001) || !(W > 0 && H > 0)) { notes.style.opacity = 0; return; }
  notes.style.opacity = alpha;
  const v = new THREE.Vector3();
  NOTES.forEach((n, i) => {
    v.copy(n.p).project(cam);
    const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, g = noteEls[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) { g.style.display = 'none'; return; }
    g.style.display = '';
    let dx = n.dx; if (x + dx < 140 && dx < 0) dx = -dx; if (x + dx > W - 170 && dx > 0) dx = -dx;
    const tx = x + dx, ty = y + n.dy;
    g.children[0].setAttribute('cx', x); g.children[0].setAttribute('cy', y);
    const ln = g.children[1]; ln.setAttribute('x1', x); ln.setAttribute('y1', y); ln.setAttribute('x2', tx); ln.setAttribute('y2', ty);
    const tt = g.children[3], bg = g.children[2];
    const txText = tx + (dx < 0 ? -5 : 5), tyText = ty + (n.dy < 0 ? -4 : 9);
    tt.setAttribute('x', txText); tt.setAttribute('y', tyText); tt.setAttribute('text-anchor', dx < 0 ? 'end' : 'start');
    const bw = n.t.length * 6.8 + 8;
    bg.setAttribute('x', dx < 0 ? txText - bw + 3 : txText - 3);
    bg.setAttribute('y', tyText - 10.5);
    bg.setAttribute('width', bw);
  });
}

// lo que dice la letra chica en cada punto
// cuartos de planta baja y alta (rectángulos de plano de los ZONES de index.html): el letrero dice en cuál va la cámara
const ROOMS = [
  [0, 'Vestíbulo', 5.82, 11.82, 9.03, 13.86], [0, 'Estudio', 1.43, 11.82, 5.82, 16.61], [0, 'Comedor', 1.43, 8.26, 5.82, 11.82],
  [0, 'Sala', 1.43, 3.65, 7.4, 8.26], [0, 'Cocina', 7.4, 3.65, 12.6, 7.08], [0, 'Pasillo y escalera', 5.82, 8.26, 12.6, 11.82],
  [0, 'Andador de acceso', 5.82, 13.86, 6.93, 19.93], [0, 'Cochera', 6.93, 13.86, 12.6, 19.93], [0, 'Jardín', -0.3, -0.3, 9.03, 3.65],
  [1, 'Baño de la recámara 3', 7.56, 0, 12.49, 1.8], [1, 'Vestidor de la recámara 3', 10.25, 1.8, 12.49, 3.63], [1, 'Salita de la recámara 3', 7.56, 1.8, 10.25, 3.63],
  [1, 'Recámara 3', 7.56, 3.63, 12.49, 8.23], [1, 'Sala TV', 1.43, 8.26, 6.6, 11.8], [1, 'Pasillo', 6.6, 8.23, 9.21, 13.84], [1, 'Pasillo', 5.79, 11.8, 6.6, 13.84],
  [1, 'Vestidor de la recámara 2', 1.43, 16.14, 3.91, 18.21], [1, 'Recámara 2', 1.43, 11.8, 5.79, 18.21], [1, 'Baño completo', 9.21, 11.8, 12.49, 13.84],
  [1, 'Recámara principal', 5.79, 13.84, 9.83, 18.69], [1, 'Vestidor principal', 9.83, 13.84, 12.49, 16.14], [1, 'Baño principal', 9.83, 16.14, 12.49, 19.93],
  [1, 'Balcón', 5.79, 18.69, 9.86, 20.03],
];
const roomAt = (x, y, lv) => {
  const r = ROOMS.find((q) => q[0] === lv && x >= q[2] && x <= q[4] && y >= q[3] && y <= q[5]);
  return r ? ' · ' + r[1] : '';
};
const rowOf = (w) => { let n = PROG[0][0]; for (const [name, a] of PROG) if (w >= a) n = name; return n; };
const fmt = (n) => n.toLocaleString('es-MX');
function chipFor(v, week, pour, diving) {
  const ph = (long, short) => (PHONE ? short : long);   // en celular caben ~40 letras
  const wk = `${ph('Semana', 'Sem')} ${pad(clamp(Math.ceil(week - 1e-3), 1, WEEKS))} &nbsp;//&nbsp; `;
  if (v >= END.zoom[0] + 0.3) return '';
  if (v >= V_END + 0.15 && v < END.out[0]) return ph('Semana', 'Sem') + ' 40 &nbsp;//&nbsp; <i>Entrega · fachada a la calle</i>';
  if (v >= END.out[0] + 0.15) return `Dibujo 06 &nbsp;//&nbsp; ${ph(TILES[5].name + ' &nbsp;//&nbsp; ', '')}<i>Sem ${pad(TILES[5].w0 + 1)}–40</i>`;
  if (v > DIVE + 0.5) {
    if (week >= 39.8) return 'Semana 40 &nbsp;//&nbsp; <i>Entrega</i>';
    const n = propsAt(week);
    // la planta según la altura del ojo; fuera del lote o muy arriba es una toma general
    const P = walkAt(v).P, eye = P.y, px = P.x + CX, py = P.z + CZ;
    const drone = eye > 10.8 || px < -1 || px > 13.6 || py < -2 || py > 21.5;
    // la planta nunca va por delante de la obra; mirando desde muy arriba de la planta en curso es una vista general
    const top = week < 13.6 ? 0 : week < 19.8 ? 1 : 2, lv = Math.min(top, eye < 2.6 ? 0 : eye < 5.4 ? 1 : 2);
    const room = roomAt(px, py, lv), air = drone || (top < 2 && eye > top * 2.8 + 5) || (top === 2 && lv > 0 && !room && (px < 1.43 || py < 3.6));
    const floor = week < 6.3 ? 'Cimentación' : air ? 'Vista general' : ['Planta baja', 'Planta alta', 'Terraza'][lv] + room;
    const pre = wk + (PHONE ? '' : floor + ' &nbsp;//&nbsp; ');
    const B = WORLD.blocksAt ? WORLD.blocksAt(week) : null;   // { pb: [n, N], pa: [n, N], t: [n, N] }
    const pz = (k, txt) => (B && B[k] && B[k][0] > 0 ? `${txt} · ${fmt(B[k][0])} de ${fmt(B[k][1])}${ph(' piezas', ' pzas')}` : txt);
    let t;
    if (week < 0.55) t = ph('Trazo y nivelación · cal, niveletas e hilos', 'Trazo y nivelación');
    else if (week < 1.2) t = ph('Despalme y excavación de cepas · fosa de la cisterna', 'Excavación de cepas y cisterna');
    else if (week < 1.75) t = ph('Afine de cepas y plantilla de concreto pobre · 5 cm', 'Plantilla de concreto pobre · 5 cm');
    else if (week < 2.3) t = ph('Acero de zapatas · parrilla y fronteras de madera', 'Acero de zapatas y fronteras');
    else if (week < 2.8) t = ph('Colado de zapatas · armado de contratrabes', 'Colado de zapatas y contratrabes');
    else if (week < 3.6) t = ph('Cimbra y colado de contratrabes · anclas de castillo', 'Colado de contratrabes y anclas');
    else if (week < 4.05) t = ph('Descimbrado e impermeabilizante asfáltico', 'Descimbrado e impermeabilizante');
    else if (week < 4.45) t = 'Relleno compactado en capas';
    else if (week < 4.8) t = ph('Drenaje sanitario · tubo de PVC en zanja y registros', 'Drenaje sanitario de PVC');
    else if (week < 5.2) t = ph('Barrera de vapor · polietileno negro con traslapes', 'Barrera de vapor · polietileno');
    else if (week < 5.6) t = ph('Malla electrosoldada 6×6-10/10 · calzas y poliducto', 'Malla electrosoldada y poliducto');
    else if (week < 5.9) t = ph('Cisterna de 5,000 L · colado de la tapa', 'Cisterna · colado de la tapa');
    else if (week < 6.3) t = 'Firme de planta baja · 10 cm';
    else if (week < 10.6) t = pz('pb', ph('Muros de block 15 × 20 × 40 · hilada por hilada', 'Block'));
    else if (week < 11.2) t = `${ph('Cimbra de losa N.P.T. 2.80', 'Cimbra 2.80')}${n ? ` · ${n} puntales` : ''}`;
    else if (week < 12.5) t = ph('Armado de losa · casetón, nervaduras y malla', 'Armado de losa 2.80');
    else if (week < 13.6) t = 'Colado de losa N.P.T. 2.80';
    else if (week < 17.2) t = pz('pa', ph('Muros de block de planta alta · castillos y dalas', 'Block PA'));
    else if (week < 17.9) t = `${ph('Cimbra de losa N.P.T. 5.60', 'Cimbra 5.60')}${n ? ` · ${n} puntales` : ''}`;
    else if (week < 18.8) t = 'Armado de losa N.P.T. 5.60';
    else if (week < 19.8) t = 'Colado de losa N.P.T. 5.60';
    else if (week < 22.6) t = pz('t', ph('Muros y pretiles de la terraza', 'Terraza'));
    else if (week < 23.8) t = 'Cimbra y armado de azotea N.P.T. 8.20';
    else if (week < 24.55) t = 'Colado de azotea';
    else if (week < 26.6) t = ph('Impermeabilizante y aplanados de mortero', 'Impermeabilizante y aplanados');
    else if (week < 28) t = 'Aplanados sobre el block · pérgola';
    else if (week < 30.9) t = ph('Cancelería, lambrín y barandales', 'Cancelería y barandales');
    else if (week < 32.2) t = 'Pisos · duela de roble y travertino';
    else if (week < 34.6) t = ph('Terraza · sala, asador, barra y jacuzzi', 'Terraza · sala, asador y jacuzzi');
    else if (week < 35.0 && eye > 8) t = ph('Pérgola y azotea de la terraza, desde arriba', 'La pérgola desde arriba');
    else if (week < 34.9) t = 'Puertas · muebles de baño';
    else if (week < 35.7) t = ph('Jardín · pasto, arbustos y agaves', 'Jardín · pasto y agaves');
    else if (week < 37.2) t = 'Cocina y clósets';
    else if (week < 38.3) t = 'Comedor y recámaras';
    else t = 'Sala · doble altura';
    if (dayAt(v).n > 0.45) t = 'La losa fragua de noche';
    return pre + '<i>' + t + '</i>';
  }
  if (v > DIVE * 0.93 || pour > 0) return ph('Semana 01 &nbsp;//&nbsp; <i>El terreno, antes del trazo</i>', 'Sem 01 &nbsp;//&nbsp; <i>El terreno, antes del trazo</i>');
  if (diving) return ph('Dibujo 01 &nbsp;//&nbsp; Excavación y cimentación &nbsp;//&nbsp; <i>Sem 01–05</i>', 'Dibujo 01 &nbsp;//&nbsp; <i>Sem 01–05</i>');
  return '';
}

// ---------------------------------------------------------------- controles: reproducir, etapas y teclado
const playBtn = document.getElementById('play'), tools = document.getElementById('tools');
const AUTO = { on: false, pos: 0 };
const AUTO_S = 102;   // de principio a fin; las noches y la entrega van más despacio
const autoRate = (v) => (v > DIVE && (v <= V_END ? dayAt(v).n > 0.08 : v < END.faceHold[1]) ? 0.68 : 1);
let autoWeight = 0; for (let v = 0; v < END.total; v += 0.05) autoWeight += 0.05 / autoRate(v);
const autoSpeed = (v) => autoRate(v) * autoWeight / AUTO_S;
function autoLabel() { playBtn.textContent = AUTO.on ? '❚❚ Pausar' : '▶ Ver la obra sola'; playBtn.setAttribute('aria-pressed', AUTO.on); }
function autoStop() { if (AUTO.on) { AUTO.on = false; veil.classList.remove('on'); autoLabel(); } }
function autoPlay() {
  AUTO.pos = scrollY / innerHeight; if (AUTO.pos > END.total - 0.3) AUTO.pos = 0;
  AUTO.on = true; autoLabel();
  AUTO.i = CUTS.findIndex((v) => v > AUTO.pos + 0.15) - 1; if (AUTO.i < -1) AUTO.i = -1; AUTO.t = HOLD_S - 0.6;
}
function jump(v) { autoStop(); scrollTo(0, v * innerHeight); sv = v; lastKey = ''; }
// la v de cada etapa del programa (la misma que usan las filas) y la entrega
const STAGE_V = [0.6, 2.6, 7.3, 12.9, 14.45, 19.0, 21.2, 26.2].map(weekToV);
// además de las etapas, paradas en terraza, jardín, cocina y sala
const STOPS = [0, ...STAGE_V, ...[33.0, 35.15, 36.35, 38.8].map(weekToV), END.faceHold[0] + 0.3].sort((a, b) => a - b);
// con "reducir movimiento" la reproducción no desplaza: muestra cada parada y cambia con un fundido
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)'), veil = document.getElementById('veil');
const CUTS = [...STOPS, END.total - 0.05], HOLD_S = 3.6, FADE_S = 0.35;
const step = (d) => { const x = scrollY / innerHeight, to = d > 0 ? STOPS.find((s) => s > x + 0.15) : [...STOPS].reverse().find((s) => s < x - 0.15); if (to !== undefined) jump(to); };
playBtn.addEventListener('click', () => (AUTO.on ? autoStop() : autoPlay()));
document.getElementById('prev').addEventListener('click', () => step(-1));
document.getElementById('next').addEventListener('click', () => step(1));
prog.querySelectorAll('button.row').forEach((b, i) => b.addEventListener('click', () => jump(STAGE_V[i])));
for (const ev of ['wheel', 'touchstart', 'pointerdown']) addEventListener(ev, (e) => { if (!(e.target instanceof Node && playBtn.contains(e.target))) autoStop(); }, { passive: true, capture: true });
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const onControl = e.target.closest && e.target.closest('button, a');
  if (e.key === ' ' && !onControl) { e.preventDefault(); if (!e.repeat) { if (AUTO.on) autoStop(); else autoPlay(); } }
  else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (!(onControl && (e.key === 'Enter' || e.key === ' ' || e.key === 'Tab' || e.key === 'Shift'))) autoStop();
});

// ---------------------------------------------------------------- el cuadro
let lastKey = '';
let LAST_INFO = { calls: 0, triangles: 0 };
function frame(now) {
  if (!OFFLINE) requestAnimationFrame(frame);
  heroTick(now);
  if (now - last > 120 && S.drawT > 0) (window.__hitches || (window.__hitches = [])).push([Math.round(now - last), +sv.toFixed(2), +S.now.toFixed(1)]);
  const dt = Math.min(0.1, (now - last) / 1000), gap = Math.min(0.5, Math.max(0, (now - last) / 1000)); last = now;
  if (AUTO.on && REDUCE.matches) {   // por etapas: quieto, fundido a papel, salto
    AUTO.t += gap;
    if (AUTO.t >= HOLD_S) veil.classList.add('on');
    if (AUTO.t >= HOLD_S + FADE_S) {
      if (++AUTO.i >= CUTS.length) autoStop();
      else { AUTO.pos = sv = CUTS[AUTO.i]; scrollTo(0, sv * innerHeight); AUTO.t = 0; veil.classList.remove('on'); }
    }
  } else if (AUTO.on) {   // reproducción: avanza por tiempo, no por cuadro
    AUTO.pos = Math.min(END.total, AUTO.pos + gap * autoSpeed(AUTO.pos));
    scrollTo(0, AUTO.pos * innerHeight); sv = AUTO.pos;
    if (AUTO.pos >= END.total) autoStop();
  } else {
    const target = clamp(scrollY / innerHeight, 0, END.total);
    sv = STILL ? target : sv + (target - sv) * (1 - Math.exp(-dt * 5.5));
    if (Math.abs(target - sv) < 1e-5) sv = target;
  }
  const ps = clamp(sv / DIVE, 0, 1);

  if (S.drawT > 0 && !S.drawn) {
    const t = (now - S.drawT) / 1000 / DRAW_S * (ps > 0.01 ? 3 : 1);
    if (ps > 0.01) S.drawT -= dt * 1000 * 2;
    S.now = nowAt(t);
    if (t >= 1) { S.drawn = true; S.now = WEEKS; hint.classList.add('on'); window.__heroDone = true; }
    caps.forEach((c, i) => c.classList.toggle('done', S.now >= TILES[i].w1));
  }
  if (STILL) window.__heroDone = true;

  const ending = sv >= END.out[0];
  const facing = !ending && sv > V_END;
  const live = ending ? 5 : 0;
  let z, c, pour, l = 0, k, week, realOnly, rectL;
  const Rl = REST[live], sC = Math.max(W / Rl.w, H / Rl.h);
  const cL = { x: Rl.x + Rl.w / 2, y: Rl.y + Rl.h / 2 }, c1 = { x: W / 2, y: H / 2 };
  const F = { x: (c1.x - cL.x * sC) / (1 - sC), y: (c1.y - cL.y * sC) / (1 - sC) };
  const coverH = Rl.h * sC;
  if (!ending) {
    z = ease(sm(0.035, 0.24, ps)); c = sm(0.23, 0.40, ps);
    pour = lerp(-0.8, 5.6, clamp((ps - 0.36) / 0.30, 0, 1));
    l = clamp((ps - 0.62) / (0.975 - 0.62), 0, 1);
    week = sv > DIVE ? weekAt(sv) : W_DIVE;   // mientras el terreno se dibuja, la obra no se mueve
    realOnly = pour >= 5.55;
    k = c > 0 ? lerpK(K0, K1, c) : K0;
    if (l > 0) k = lerpK(K1, K3, l, { f: sm(0, 0.62, l), e: sm(0.22, 1, l), T: sm(0.18, 1, l), h: sm(0.18, 1, l) });
    if (sv > DIVE) { const w = walkAt(sv); k = toK(w.P, w.L, EYE_FOV); }
    if (facing) {   // KW -> jardín -> sobre la casa -> KF
      const f = clamp((sv - END.face[0]) / (END.face[1] - END.face[0]), 0, 1);
      k = faceAt(f);
      week = WEEKS;
    }
  } else {
    week = WEEKS;
    const lo = clamp((sv - END.out[0]) / (END.out[1] - END.out[0]), 0, 1);
    const lu = clamp((sv - END.unpour[0]) / (END.unpour[1] - END.unpour[0]), 0, 1);
    const lz = clamp((sv - END.zoom[0]) / (END.zoom[1] - END.zoom[0]), 0, 1);
    const K06s = { T: K0.T, az: K0.az, el: K0.el, h: K0.h * H / coverH, fov: 2 };
    k = lerpK(KF, K06s, lo, { f: sm(0, 0.78, lo), e: sm(0.3, 1, lo), T: sm(0.22, 1, lo), h: sm(0.22, 1, lo) });
    // del ojo en la calle (el) negativo al alejarse la lente dejaba la cámara bajo el terreno: nunca baja de la altura de partida y sube como grúa
    const Dk = k.h / Math.tan(k.fov * DEG / 2), minY = KF_EYE + 14 * sm(0, 0.5, lo);
    k.el = Math.max(k.el, Math.asin(clamp((minY - k.T.y) / Dk, -1, 1)) / DEG);
    pour = lerp(WEEKS + 0.8, -1.8, ease(lu));
    realOnly = lu <= 0;
    z = 1 - ease(lz); c = lz > 0 ? 1 : 0;
    if (lz > 0) k = K0;
  }
  if (WQ !== null) week = WQ;
  U.real.value = week; lightFor(sv, week); scene.userData.week = week;
  skyMat.uniforms.uDrift.value.set(1, 0.4).multiplyScalar(week * 0.07 + sv * 0.02);   // las nubes corren con el avance (mismo punto, mismo cielo)

  const s = Math.exp(Math.log(sC) * z);
  const zr = (r) => ({ x: F.x + (r.x - F.x) * s, y: F.y + (r.y - F.y) * s, w: r.w * s, h: r.h * s });
  sheet.style.transform = z > 0 ? `translate(${F.x * (1 - s)}px, ${F.y * (1 - s)}px) scale(${s})` : 'none';
  sheet.style.opacity = 1 - sm(0.5, 0.92, z);
  const rects = REST.map(zr);
  const cover = rects[live];
  if (!ending) rectL = c > 0 ? { x: lerp(cover.x, 0, c), y: lerp(cover.y, 0, c), w: lerp(cover.w, W, c), h: lerp(cover.h, H, c) } : cover;
  else rectL = sv < END.zoom[0] ? screenRect() : cover;
  rects[live] = rectL;

  const diving = z > 0.02 && !ending;
  document.body.classList.toggle('closing', ending && sv > END.zoom[0] + 0.45);
  const onSite = (pour > -0.5 || sv > DIVE) && !(ending && sv > END.unpour[0] + 0.3);
  if (onSite) {
    if (!prog.classList.contains('hud')) { prog.classList.add('hud'); placeHud(); }
    prog.style.opacity = ending ? 1 - sm(END.unpour[0], END.unpour[0] + 0.3, sv) : clamp((pour + 0.5) / 0.8, 0, 1);
    clock(sv > DIVE ? week : clamp(pour, 0, W_DIVE), true);
  } else {
    if (prog.classList.contains('hud')) { prog.classList.remove('hud'); SEQ.place('dock'); }
    if (ending) { SEQ.place('dock'); prog.style.opacity = sm(END.zoom[0] + 0.4, END.zoom[1], sv); clock(WEEKS, true); }
    else { prog.style.opacity = !diving ? 1 : 1 - clamp(z * 3, 0, 1); clock(S.now, S.drawT > 0 && !diving); }
  }
  const site = onSite && (!ending || sv < END.unpour[0] + 0.5);
  bar.classList.toggle('over', site); document.body.classList.toggle('site', site);
  if (prog.inert !== !(onSite && !ending)) prog.inert = !(onSite && !ending);
  if (playBtn.classList.contains('atsheet') !== sv < 0.3) playBtn.classList.toggle('atsheet', sv < 0.3);
  if (tools.classList.contains('onsite') !== (sv >= DIVE - 0.5 && !ending)) tools.classList.toggle('onsite', sv >= DIVE - 0.5 && !ending);
  const chipTxt = chipFor(sv, week, pour, diving);
  if (chip.dataset.t !== chipTxt) { chip.innerHTML = chipTxt; chip.dataset.t = chipTxt; }
  chip.classList.toggle('on', !!chipTxt);
  hint.classList.toggle('on', S.drawn && sv < 0.3);

  const key = [W, H, sv.toFixed(4), S.now.toFixed(3), WQ].join(',');
  aim(cam, k, rectL, W, H);
  drawNotes(ending ? 0 : c * (1 - clamp((pour + 0.8) / 1.2, 0, 1)));
  if (key === lastKey) return;
  lastKey = key;
  renderer.info.reset();
  const realOn = ending ? sv < END.zoom[0] : pour > -0.8;
  if (!realOnly) {
    const allTiles = !(ending ? sv < END.zoom[0] : c > 0.02);
    pipe.draw(TILES.map((t, i) => ({
      rect: rects[i], cam: i === live ? k : K0, hidden: i !== live && !allTiles,
      now: diving || ending ? t.w1 : Math.min(S.now, t.w1), newFrom: t.w0,
    })));
  }
  if (pipe.shafts) {
    // los rayos de sol: solo con la cámara dentro de la casa
    const eyeNow = walkAt(sv).P, inHouse = sv > DIVE + 4 && !ending ? (1 - sm(V_END, V_END + 0.4, sv)) * (1 - sm(7, 11, Math.hypot(eyeNow.x + 1.9, eyeNow.z + 4.0))) * (1 - dayAt(sv).n) : 0;
    const dens = inHouse * (0.018 * sm(17.6, 18.4, week) * (1 - sm(23.0, 24.0, week)) + 0.006 * sm(37, 39, week));
    pipe.shafts.enabled = realOn && dens > 1e-4;
    if (pipe.shafts.enabled) {
      const u = pipe.shafts.uniforms;
      u.uDensity.value = dens; u.tShadow.value = sun.shadow.map ? sun.shadow.map.texture : null;
      u.uShadowMat.value.copy(sun.shadow.matrix); u.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity);
      u.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize();
      if (!u.tShadow.value) pipe.shafts.enabled = false;
    }
  }
  if (realOn) pipe.real({ cam: k, rect: rectL });
  pipe.show({ rect0: rectL, now: diving || ending ? 99 : S.now, glow: diving || ending ? 0 : 1, pour, realOn, realOnly });
  LAST_INFO = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
}
function placeHud() {
  const w = PHONE ? W - 28 : Math.min(580, W - 48);
  prog.style.transform = 'none'; prog.style.width = w + 'px';
  prog.style.left = (PHONE ? 14 : 24) + 'px';
  prog.style.top = H - prog.querySelector('.rows').offsetHeight - (PHONE ? 20 : 26) + 'px';
}
if (!OFFLINE) requestAnimationFrame(frame);
const animStart = new WeakMap();
window.__frame = (vt) => {
  frame(vt);
  for (const a of document.getAnimations()) { if (!animStart.has(a)) animStart.set(a, vt); a.pause(); a.currentTime = Math.max(0, vt - animStart.get(a)); }
};

addEventListener('resize', () => {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false); pipe.setSize(W, H, DPR, DPR_REAL);
  measure(); if (prog.classList.contains('hud')) placeHud(); else SEQ.place(SEQ.docked ? 'dock' : 'loader'); lastKey = '';
});
window.__seq = { faceAt, props: () => WORLD.propsGaps, chipFor, pipe, cam, scene, U, S, renderer, END, R, KEYS, AUTO, STOPS, walkAt, weekAt, dayAt, V_END, get sv() { return sv; } };
// llamadas de dibujo y triángulos del último cuadro dibujado
window.__info = () => ({ ...LAST_INFO, week: +U.real.value.toFixed(2), v: +sv.toFixed(2) });

// ---------------------------------------------------------------- ?rays: la cámara no debe atravesar nada
// Cada 0.05 de scroll, con la semana de ese punto (se ignoran las caras que el shader descartaría), se lanza un rayo del ojo
// al ojo siguiente (choque) y ocho rayos horizontales de 25 cm (rozón).
function runRays() {
  const meshes = [], mats = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isMesh && o.userData.sets && o.userData.sets.main && !o.userData.sky) { meshes.push(o); mats.push(o.material.side); o.material.side = THREE.DoubleSide; } });
  const rc = new THREE.Raycaster(), names = new Map(Object.entries(R).map(([k, m]) => [m, k]));
  const alive = (h, week) => {
    const g = h.object.geometry, aw = g.attributes.aWeek, ao = g.attributes.aOut;
    if (!aw) return true;
    const i = h.face.a, w = aw.getX(i), o = ao ? ao.getX(i) : 0;
    return !(w > week + 1e-4 || (o > 0.5 && week >= o));
  };
  const probe = (from, dir, far, week) => {
    rc.set(from, dir); rc.far = far;
    for (const h of rc.intersectObjects(meshes, false)) if (alive(h, week)) return h;
    return null;
  };
  const out = { crash: [], graze: [] }, dirs = [];
  for (let a = 0; a < 8; a++) dirs.push(V(Math.cos(a * Math.PI / 4), 0, Math.sin(a * Math.PI / 4)));
  const step = 0.05;
  let nSamples = 0;
  for (let v = DIVE; v <= V_END + 1e-6; v += step) {
    const week = weekAt(v), P = walkAt(v).P, Pn = walkAt(Math.min(v + step, V_END)).P, d = Pn.clone().sub(P), len = d.length();
    nSamples++;
    const name = (h) => names.get(h.object.material) || '?';
    if (len > 1e-5) {
      const h = probe(P, d.clone().normalize(), len + 0.05, week);
      if (h) out.crash.push({ v: +v.toFixed(2), week: +week.toFixed(2), obj: name(h), dist: +h.distance.toFixed(2), at: [+h.point.x.toFixed(2), +h.point.y.toFixed(2), +h.point.z.toFixed(2)] });
    }
    for (const dr of dirs) {
      const h = probe(P, dr, 0.25, week);
      if (h) { out.graze.push({ v: +v.toFixed(2), week: +week.toFixed(2), obj: name(h), dist: +h.distance.toFixed(2), at: [+h.point.x.toFixed(2), +h.point.y.toFixed(2), +h.point.z.toFixed(2)] }); break; }
    }
  }
  // tramo face: la cámara sale por la puerta del jardín, sobrevuela la casa y baja a la calle (casa terminada, semana final)
  for (let u = 0; u < 1 - 1e-6; u += 0.004) {
    const P = FACE_P.getPoint(u), d = FACE_P.getPoint(u + 0.004).sub(P), len = d.length(); nSamples++;
    const name = (h) => names.get(h.object.material) || '?', v = +(END.face[0] + u * (END.face[1] - END.face[0])).toFixed(2);
    const h = probe(P, d.clone().normalize(), len + 0.05, WEEKS);
    if (h) out.crash.push({ v, face: true, obj: name(h), dist: +h.distance.toFixed(2), at: [+h.point.x.toFixed(2), +h.point.y.toFixed(2), +h.point.z.toFixed(2)] });
    for (const dr of dirs) { const g = probe(P, dr, 0.25, WEEKS); if (g) { out.graze.push({ v, face: true, obj: name(g), dist: +g.distance.toFixed(2), at: [+g.point.x.toFixed(2), +g.point.y.toFixed(2), +g.point.z.toFixed(2)] }); break; } }
  }
  meshes.forEach((m, i) => { m.material.side = mats[i]; });
  out.samples = nSamples;
  window.__raysResult = out;
  console.log(`[rays] ${nSamples} muestras: ${out.crash.length} choques, ${out.graze.length} rozones (<25 cm)`);
  for (const r of out.crash) console.log('[rays] CHOQUE', JSON.stringify(r));
  for (const r of out.graze) console.log('[rays] rozón', JSON.stringify(r));
  return out;
}
window.__rays = runRays;
if (RAYS) { await raf(); runRays(); }
window.__ready = true;
