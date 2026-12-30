/* Dónde está la casa y hacia dónde mira. Lo único que hay que tocar si se mide mejor en el terreno.
   Este sitio es público: la latitud y la longitud van redondeadas a 0.01° (1 km). Al sol le mueve menos de 0.01°; no poner aquí el domicilio ni más decimales.
   azJardin: azimut hacia donde apunta el fondo del terreno (del portón al jardín).
     · Sale de la ubicación que dio el usuario (27 dic 2026) y de la foto aérea: el lote está en la acera poniente y su calle corre a 170.5° (OpenStreetMap).
       La fachada mira al oriente y el jardín al poniente.
     · El mapa y la flecha de norte de los planos ARQ son de otra dirección, equivocada: no usarlos. */
export const SITIO = { lat: 31.79, lon: -116.58, zona: 'America/Tijuana', husoClima: -8, azJardin: 260.5, altitud: 31 };
/* Altura de los cerros (grados) cada 5° desde el norte. Calculada con el modelo de elevación Terrain Tiles (AWS; 16 m de detalle cerca, 130 m lejos)
   hasta 70 km, con la curvatura de la Tierra. No incluye casas ni árboles. */
export const CERROS = [3.9,4.5,4.6,4.8,5.3,5.4,5.3,6.0,6.2,6.8,7.4,7.4,7.4,6.9,6.5,6.5,5.5,5.2,5.3,5.4,5.3,4.9,4.4,4.1,3.1,2.7,2.4,2.2,1.9,1.9,1.9,2.1,2.6,2.9,3.2,2.8,3.4,3.5,3.1,2.5,2.4,2.1,1.7,1.4,0.7,0.8,0.9,0.9,0.6,1.0,1.2,0,0,0,0,0,0,0,0,0,0,0,0.3,1.2,0.7,0.8,1.1,1.4,1.7,1.7,2.1,2.6];
export const horizonte = az => { const x = (((az % 360) + 360) % 360) / 5, i = Math.floor(x), t = x - i; return CERROS[i % 72] * (1 - t) + CERROS[(i + 1) % 72] * t; };
/* Vecinos: las casas de entorno/barrio.js, con su altura (la del techo más alto, en metros). Contornos de la foto aérea y alturas calculadas por ángulo
   desde las fotos de las esquinas: ±0.5 m. En el panel se puede estirar o quitar cada una. id: el grupo en `cerca` */
export const VECINOS = [
  { id: 'pasillo', nombre: 'Junto al pasillo', h: 3.1 },
  { id: 'cochera', nombre: 'Junto a la cochera', h: 6.1 },
  { id: 'atras', nombre: 'Atrás del jardín', h: 3.3 },
  { id: 'diagonal', nombre: 'Atrás, en diagonal', h: 6.2 },
  { id: 'frente', nombre: 'Enfrente, cruzando la calle', h: 6.4 }
];
