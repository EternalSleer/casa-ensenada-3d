# Luz calculada: cómo montarla y cómo volver a hornear

`luz/luz.js` lee lo que calculó `tools/horno.js` y lo monta sobre los materiales que ya existen. Lo guardado es todo lo que **no** es sol directo: cielo, rebotes y lámparas. El sol directo y su sombra siguen en vivo.

| Archivo | Qué trae | Se publica |
|---|---|---|
| `luz/luz.js` | módulo de la página | sí |
| `luz/casa.bin` | UV2, cartas, cuartos y huellas de las mallas | sí |
| `luz/{manana,mediodia,dorada,noche}.bin` | mapa, volumen y reflejos de cada hora | sí |
| `tools/horno.js`, `tools/servidor_luz.py`, `tools/montar_luz.py`, `tools/captura.js` | hornear y probar | opcional |

## Volver a hornear (cada vez que cambie geometría, un material o `LOOKS`)

1. `python tools/montar_luz.py` hace `_luz.html` a partir de `index.html` (sobra cuando index.html ya traiga la integración).
2. `python tools/servidor_luz.py` sirve el proyecto en `127.0.0.1:8766` y recibe los archivos.
3. Abrir `http://localhost:8766/_luz.html?horno=auto` (o `index.html?horno=auto` ya integrado) en un navegador con WebGPU. Escribe los cinco `.bin` y termina con `HORNEADO` en la consola.

Opciones: `&horas=dorada,noche` hornea solo esas y `&muestras=256` da una prueba rápida. **Si cambia la geometría hay que hornear las cuatro**: cada hora lleva el sello de la geometría y una de otro horneado se rechaza. Si solo cambió `LOOKS` o un ajuste de una hora, basta hornear esa.

Si algo cambió y no se horneó, la consola avisa cuántas mallas no coinciden. Hasta 15 % de las mallas, las cambiadas leen el volumen (luz correcta, sin contacto fino); arriba de eso, `montarLuz` devuelve `null` y queda la luz de siempre. `?sinluz` la fuerza, para comparar.

La forma más segura de integrar es `python tools/montar_luz.py index.html index.html`: aplica todo lo de abajo buscando textos únicos, no escribe nada si alguno ya no aparece y dice cuál es. Correrlo una sola vez.

## Inserciones en index.html

1. **Importación**, junto a `Reflector`:
   `import { montarLuz } from './luz/luz.js';`

2. **Variables**, después de `let lookName = 'dorada';`:
   `let LZ = null, LZ_A = null;`

3. **Montaje**, antes de `const useBloom = !MOBILE;` (la escena ya está unida por `bake()` y `mergeStatic()`, los materiales ya pasaron por SWAP y todavía no se compila nada):

   ```js
   const HORNO = new URLSearchParams(location.search).has('horno'), SINLUZ = new URLSearchParams(location.search).has('sinluz');
   mat.tile.color.setRGB(1.55, 1.6, 1.65);
   mat.wall.color.setRGB(1.22, 1.25, 1.30);
   const LZ_CTX = { THREE, scene, renderer, camera, mat, KMAT, ZONES, LOOKS, U, sun, hemi, CX, CZ, MOBILE, mover: [pedGate, flames, HOJ0, HOJ1], PUERTAS, fuera: [backdrop, skyDome, ...mirrors], up1, up2, up3, perg, paIn, furn, paFurn, tFurn, pedGate, flames };
   LZ = HORNO || SINLUZ ? null : await montarLuz(LZ_CTX, lookName);
   ```

   `mover` es lo que se anima (no entra al horno) y `fuera` lo que no recibe luz calculada. Los dos colores son albedo: el aplanado medía 0.58 (beige) y el roble 0.25 (nogal); con luz real así se veían.

4. **`apply()`**, antes de `if (!LAMPS) LAMPS = …` (después de que se fija `toneMappingExposure`):
   `if (LZ) LZ.cuadro({ lit, de: LZ_A, a: lookName, k: ease(clamp((performance.now() - lookT0) / 1400)), fija });` (`fija`: exposición única para las maquetas; 0 = la del cuarto)

5. **`apply()`**, detalles que dependen de la exposición del cuarto:
   - tras `LAMPS.forEach(…)`: `if (LZ) LAMPS.forEach(([m]) => { m.emissiveIntensity *= LZ.brillo; });` y `if (LZ && KMAT['sheerLinen~2']) KMAT['sheerLinen~2'].emissiveIntensity *= LZ.brillo;` (el brillo del lino se vuelve a fijar en cada cuadro, antes de esta línea)
   - tras `dust.visible = …`: `if (LZ) dust.material.uniforms.uOn.value *= LZ.brillo * .35;`
   - viñeta: `u.uVig.value = (LZ ? .14 : .26) * walkK;` (con .26 los plafones se veían grises)

6. **`setLook(name)`**, al principio. Primero llega el archivo, luego corre el fundido:

   ```js
   if (LZ && !LZ.lista(name)) { LZ.carga(name, lookName).then(() => setLook(name), e => console.warn('[luz]', e.message)); return; }
   LZ_A = lookName;
   ```

7. **`LOOKS.dorada`** (valores de la primera integración; los vigentes están en index.html): `warm: .3` (era 1) y `sunCol: 0xffc792` (era `0xffb36e`). Los muros con sol salían durazno. **`LOOKS.noche`**: `warm: .25` (era −.35, enfriaba la luz de las lámparas). Si se cambia de nuevo, hornear.

8. **Compositor**: después de `composer.addPass(gtao);` va `if (LZ) LZ.oclusion(gtao);`, que deja del GTAO solo el contacto fino (el mapa ya trae la oclusión). Y el compositor se crea con `samples: 4`: hoy no tiene suavizado de bordes, porque `antialias: true` no llega a sus buffers.

9. **Horno**, después de `window.__ready = true;`:
   `if (HORNO) import('./tools/horno.js').then(m => m.abrir(LZ_CTX));`

## Qué hace el módulo solo

- **Hemisferio y entorno** se apagan donde hay luz calculada; en papel (`swS` = 0) vuelven, así que el escaneo papel→real no cambia. Papel, tinta, filo naranja, rótulos y marcadores conservan la exposición del dibujo.
- **Muro o mueble con el mismo material**: el atributo `aLuz` trae el lugar en el mapa; vale (0, 0) o falta en muebles y ahí se lee el volumen.
- **Color sin manchas**: el volumen y el color del mapa se guardan sin pérdida, y el horno promedia el color (no la luz) de cada punto con sus vecinos. Si vuelven manchas rosas o verdes en telas claras, buscar ahí.
- **Materiales con `onBeforeCompile` propio**: `luz.js` conserva la llave de caché del original; sin eso dos materiales comparten programa.
- **Exposición por cuarto**: el ojo se acostumbra a la luz media de donde está la cámara. `LZ.EXP` (general), `LZ.adapta` (0 a 1, cuánto se iguala un cuarto oscuro con uno claro) y `LZ.porHora` se cambian en vivo desde la consola con `__LZ`.
- **Sombra del sol**: los muros pasan a proyectar con sus dos caras (`shadowSide`) y molduras y marcos a recibirla. Con solo la cara trasera entraba una raya de sol por la junta del muro con el plafón.

## Imagen: tono, ventanas y paisaje (pasada final)

- **Tono**: `TONO` en index.html. El papel conserva la curva ACES; lo real se revela con AgX más contraste y saturación (`uTono`: exposición previa, contraste, saturación, ganancia). `uTonoK` pasa de una a otra.
- **Ventanas**: `LZ.VENTANA` limita la exposición de lo que está afuera visto desde un cuarto (`LZ.afuera`, uniforme `uLzAf`). Los cuartos abiertos llevan su marca en `lzFila(c, 5).w`; cielo, suelo y matorral la leen con `AIRE.uAf`.
- **Paisaje**: `cerro(x, z)` es el terreno, `suelo('seco')` pinta suelo y chaparral lejano y `AIRE` es la bruma, la misma del cielo. Nada de eso entra al horno.
- **Horas**: `LOOKS.*.fog / fogS / zen` son horizonte, horizonte hacia el sol y cenit. Cambiar `az`, `el` o `sunCol` pide hornear; esos tres no.
- **Cambio de hora**: `LZ.carga` prepara la hora en ratos de 3 ms y de una en una.
- Calidad del horno: 512 muestras previas, 2048 finales y un paso más de filtro. Prueba rápida: `&previas=128&muestras=256`.

## Capas del estudio solar

`horas=capas` hornea cielo, lámparas y rebote del sol por separado, sin la ganancia de interiores (`GANA`). `LZ.abreCapas` las carga en los dos lugares de la tarjeta, `LZ.cuadroSol` las suma en cada cuadro (`uLzG`, `uLzT`, `uLzRb`) y `LZ.cierraCapas` regresa la hora normal. Fuera del estudio solar nada de esto cambia la imagen.

## Reglas para no romperla

- Geometría determinista (`_sd`, `inkR()`), como ya pide CLAUDE.md. Celular y escritorio deben dar las mismas mallas.
- Las puertas (`HOJ0`, `HOJ1`) van en `mover`; después de las capas hay que correr `HORNO.puertas()`, que escribe `puertas.json` con lo que pierde cada cuarto al cerrarlas (unos 4 min). `HORNO.puertas({ capa, puerta })` mide una sola sin guardar.
- Algo nuevo que se mueva u oculte va en `mover` y en las exclusiones de `mergeStatic()`.
- Un material nuevo con `onBeforeCompile` propio no necesita nada si ya está en la escena al montar; si se crea después, `LZ.parche(material)`.
- Un emisor nuevo entra solo al horno si tiene su fila en `EMITE`; lo que lleva `userData.transmite` deja pasar luz. `__huella().total` cambia cuando la luz está montada (se duplican algunos vértices en los cantos): comparar huellas con `?sinluz`.
- `CIELOS`, `FLUJO`, `NIT`, `LINO`, `GANA` y `AJ`, al inicio de `tools/horno.js`, son los ajustes de cielo, lámparas, ganancia interior y calidad.
