/* Posición del sol. Módulo puro: no sabe nada del visor ni de la casa.
   Fórmulas de Meeus («Astronomical Algorithms», cap. 25; las mismas de la calculadora de NOAA): error menor a 0.02° entre 1950 y 2050.
   Azimut desde el norte geográfico, en el sentido del reloj (90 = oriente). Elevación sobre el horizonte plano. */
const R = Math.PI / 180, sen = a => Math.sin(a * R), cos = a => Math.cos(a * R), g360 = a => ((a % 360) + 360) % 360;

function ecl(ms) {   // longitud aparente, declinación, ascensión recta y distancia
  const d = ms / 864e5 + 2440587.5 - 2451545 + 69 / 86400, T = d / 36525;   // 69 s: del reloj civil al tiempo de las efemérides
  const L0 = 280.46646 + T * (36000.76983 + T * .0003032), M = 357.52911 + T * (35999.05029 - T * .0001537), e = .016708634 - T * .000042037;
  const C = sen(M) * (1.914602 - T * .004817) + sen(2 * M) * (.019993 - T * .000101) + sen(3 * M) * .000289, om = 125.04 - 1934.136 * T;
  const lam = L0 + C - .00569 - .00478 * sen(om), eps = 23.4392911 - T * .0130042 + .00256 * cos(om);
  return { lam: g360(lam), dec: Math.asin(sen(eps) * sen(lam)) / R, ar: Math.atan2(cos(eps) * sen(lam), cos(lam)) / R, r: 1.000001018 * (1 - e * e) / (1 + e * cos(M + C)), eq: -.00478 * sen(om) * cos(eps) };
}
/** Sol en un instante (ms UTC). el: elevación aparente (con refracción); elGeo: sin ella. */
export function sol(ms, lat, lon) {
  const q = ecl(ms), d = ms / 864e5 + 2440587.5 - 2451545, H = 280.46061837 + 360.98564736629 * d + q.eq + lon - q.ar;
  const s = sen(lat) * sen(q.dec) + cos(lat) * cos(q.dec) * cos(H), elGeo = Math.asin(Math.max(-1, Math.min(1, s))) / R;
  const az = g360(Math.atan2(sen(H), cos(H) * sen(lat) - Math.tan(q.dec * R) * cos(lat)) / R + 180);
  const ref = elGeo > -1 ? 1.02 / Math.tan((elGeo + 10.3 / (elGeo + 5.11)) * R) / 60 : 0;   // Sæmundsson, atmósfera normal
  return { az, el: elGeo + ref, elGeo, dec: q.dec, r: q.r };
}

/* ---------- hora local: la da el navegador, con el horario de verano de la zona ---------- */
const FMT = new Map();
export function desfase(ms, zona) {   // minutos que la zona lleva respecto a UTC en ese instante
  if (!FMT.has(zona)) FMT.set(zona, new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const o = {}; FMT.get(zona).formatToParts(ms).forEach(p => { o[p.type] = +p.value; });
  return Math.round((Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute, o.second) - Math.floor(ms / 1000) * 1000) / 60000);
}
/** Fecha y minutos de reloj locales → ms UTC */
export function aUTC({ a, m, d }, min, zona) { const t = Date.UTC(a, m - 1, d) + min * 6e4; let u = t - desfase(t, zona) * 6e4; u = t - desfase(u, zona) * 6e4; return u; }

/** Amanecer, mediodía solar y ocaso (minutos de reloj; null si no hay). horizonte(az): altura de los cerros en grados. */
export function dia(f, lat, lon, zona, horizonte) {
  const en = min => sol(aUTC(f, min, zona), lat, lon), corte = g => { const v = []; let a = g(0); for (let t = 5; t <= 1440; t += 5) { const b = g(t); if ((a < 0) !== (b < 0)) { let x = t - 5, y = t; for (let i = 0; i < 14; i++) { const z = (x + y) / 2; (g(z) < 0) === (a < 0) ? x = z : y = z; } v.push((x + y) / 2); } a = b; } return v; };
  const plano = corte(t => en(t).elGeo + .833), real = horizonte ? corte(t => { const s = en(t); return s.el - Math.max(horizonte(s.az), 0); }) : plano;
  let alto = 0, me = -99; for (let t = 600; t <= 840; t += 1) { const e = en(t).elGeo; if (e > me) { me = e; alto = t; } }
  return { sale: plano[0] ?? null, pone: plano[plano.length - 1] ?? null, salePorCerros: real[0] ?? null, ponePorCerros: real[real.length - 1] ?? null, mediodia: alto, elMax: en(alto).el };
}
/** Equinoccios y solsticios del año, en fecha local: marzo, junio, septiembre, diciembre */
export function estaciones(a, zona) {
  return [[3, 0], [6, 90], [9, 180], [12, 270]].map(([m, L]) => { let x = Date.UTC(a, m - 1, 15), y = Date.UTC(a, m - 1, 27); const g = t => ((ecl(t).lam - L + 540) % 360) - 180;
    for (let i = 0; i < 40; i++) { const z = (x + y) / 2; g(z) < 0 ? x = z : y = z; } const l = new Date(x + desfase(x, zona) * 6e4); return { a, m, d: l.getUTCDate(), ms: x }; });
}
/** Dirección hacia el sol en ejes locales: [oriente, arriba, norte] */
export const vector = (az, el) => [cos(el) * sen(az), sen(el), cos(el) * cos(az)];
