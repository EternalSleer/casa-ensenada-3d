# Versión de PRUEBAS

Esta carpeta es la casa de pruebas: se abre en `/pruebas/` y con el botón ORIGINAL | PRUEBAS de la página. La original es la carpeta de arriba (`../index.html`, `../muebles`, `../recorrido`, `../luz`) y no se toca desde aquí. La guía técnica es `../CLAUDE.md`; aquí solo va lo que cambia.

- Es una copia completa: `index.html`, `muebles/`, `recorrido/`, `luz/`, `lintel/`, `tex/` y `tools/` propios. No importar nada de `../`, para que un cambio en una versión nunca afecte a la otra. Lo único compartido es `../obra.html`, que construye la casa con la planta alta original.
- La luz se hornea con `python pruebas/tools/servidor_luz.py` (sirve esta carpeta y escribe en `pruebas/luz/`). No copiar los `.bin` entre versiones.

## Planta alta rediseñada (2026-12-26)
Donde la guía hable de la planta alta de ARQ-02, aquí vale esto:
- Iguales y en su sitio: la doble altura (x 1.43–7.56, y 3.65–8.26), la escalera y el ducto de instalaciones.
- Máster: dormitorio (x 8.05–11.94, y 11.8–16.7), estancia con ventanal (x 5.79–12.49, y 16.7–19.93), vestidor (x 5.79–8.05, y 11.8–16.7, con tragaluz) y baño al frente (x 1.43–5.79, y 15.6–18.21, con ventana a la calle). Sin balcón.
- Recámara 2 (x 1.43–5.79, y 11.8–15.6), sin ventana y con tragaluz. **No cambiar de lugar la máster, su baño ni la recámara 2**: el 28 dic 2026 se probó la recámara 2 al frente y el usuario la rechazó («lo mejor era que eso se quedara igual»). Recámara 3 (x 7.56–12.49, y 0–5.23). Sin baño propio; comparten el de x 8.8–12.49, y 5.23–8.23. Galería con barandal de vidrio en x 7.56–8.8.
- `ZONES`: 17 espacios de planta baja, 13 de planta alta y `Azotea` (`T0` = 30). `ESTACIONES` son 16.
- **Sin ventanas a los costados en planta alta** (pedido del usuario, 28 dic 2026: hay vecinos, no es esquina). La luz entra por calle, jardín, doble altura o tragaluz. Reglas leídas ese día: Reglamento de Edificaciones de Ensenada (2025), art. 79 a 81: las recámaras necesitan ventana a la calle, azotea o patio de al menos 2.50 m medidos frente a la ventana; el pasillo lateral mide menos; los tragaluces solo se mencionan para baños, circulaciones y servicios. Código Civil de B.C., art. 837 y 839: en muro contiguo, solo huecos a 3 m del piso con reja; vistas de costado, a 1 m del lindero. La recámara 2 solo con tragaluz no cumple tal cual: falta decidirlo con el usuario.

## Azotea libre con tragaluces (2026-12-28)
- Ya no hay tercer nivel (pedido del usuario; no regresar terraza, asador ni jacuzzi). La losa 5.60 lleva pretil de 50 cm, el ducto, una escotilla de mantenimiento y siete tragaluces: `TRAGALUZ` en `index.html` es la única lista (hueco de la losa, brocal, vidrio y cubierta salen de ahí). El resto queda libre para paneles, tinaco e instalaciones, por definir con el usuario.
- `up3`, `perg` y `tFurn` son grupos vacíos que se conservan porque otras partes los nombran. `muebles/terraza.js` ya no se usa; `kit-terraza.js` sí (materiales de exterior).
- La escalera termina en planta alta: en `anda()` y `mapa()` solo une los niveles 0 y 1. A la azotea se llega con el botón o el índice.
- El murete de 1.00 m entre la escalera y el rincón de lectura es bajo para que los dos compartan tragaluz.
- Luz de planta baja: ventana alta del baño del estudio (x 1.43, y 16.05–16.95), vidrio alto del medio baño al cubo de la escalera, puerta de vidrio de la cocina (tercer valor de `eje` = 1 en `wall`) y ventana alta horizontal en el muro x 7.56–9.03 (nunca hasta el piso).

## Puertas que abren y cierran (2026-12-28)
- `recorrido/puertas.js` saca las 15 hojas de sus muros y las deja en `HOJ0` (planta baja) y `HOJ1` (alta, dentro de `paIn`); `window.__puertas` las expone. En «Caminar libre» se toca la puerta, o la tecla P / botón `#bPta` para la más cercana; `.bPtas` abre o cierra todas (mini plano y panel SOL). Arrancan abiertas.
- La casa se hornea **sin hojas** (van en `mover`), o sea, abierta. Al cerrar, el sol directo lo corta la sombra en vivo y la luz indirecta baja por cuarto según `luz/puertas.json`: lo que pierde cada cuarto al cerrar cada puerta y todas, en cuatro capas. `LZ.puertas()` lo escribe en la tabla de cuartos (`lzF` en el sombreador). Es un promedio por cuarto, no un cálculo punto por punto.
- Hornear: después de las capas, `HORNO.puertas()`. Todo junto: `HORNO.todo(['mediodia']).then(() => HORNO.todo(['capas'])).then(() => HORNO.puertas())`. Si `puertas.json` es de otro horneado, las puertas se mueven pero solo cambia el sol directo.
- `mapa(l)` guarda la casa sin hojas en `BASES` y `cierraMapa(l)` le suma las puertas como están; una puerta cerrada no deja pasar.

## Planta baja rediseñada (2026-12-26)
Donde la guía hable de la planta baja de ARQ-01, aquí vale esto:
- Cochera de muro a muro (x 5.79–12.49, y 13.86–19.93; 6.50 m libres). Ya no hay andador de acceso ni muro en x 6.97: la puerta principal (x 5.90–6.94, y 13.86) queda al fondo y abre hacia el vestíbulo, con bisagra a la izquierda vista desde afuera (tipo `mainI`; `main` es a la derecha).
- **A pie se entra por el patio frontal** (idea del usuario, 27 dic 2026; no regresar la puerta peatonal junto al portón ni el pasillo con muro): puerta de la calle `pedGate` (x 2.42–3.44, y 19.93, bisagra en x 2.42: abre a la izquierda) en medio de la barda → patio frontal de piedra de 2.40 m de fondo, abierto a la cochera → paso techado junto al muro de madera (x 5.88–6.90) → puerta principal en y 13.86. Portón eléctrico `porton` de lado a lado (x 5.90–12.38; `abrePorton(k)`, 0 = cerrado): seccional de cuatro paneles lisos color grafito (0x43464b, sin metal: con el tono anterior, en sombra salía negro) que suben y se guardan bajo el techo; sin madera ni vidrio, elegido por el usuario; **siempre cerrado** (pedido del usuario, 27 dic 2026), así que entra en la luz calculada; solo `pedGate` va en `mover`. Los autos caben entre y 13.99 y 19.68 y dejan .60 libres por enfrente: es el único paso a la camioneta y a herramientas.
- El bloque recámara/estudio + baño va de y 10.92 a 17.31 (muros en 10.92, 15.71 y 17.31); el comedor, de y 8.26 a 10.92, con mesa para 8 y puras sillas. La fachada de planta baja está en `YB` = 17.43 y la de arriba en `YF` = 18.33: la planta alta vuela 90 cm sobre el patio.
- Al frente, contra la barda: a la izquierda de la puerta, basura con persiana a la calle (x 1.14–2.22, zona 6) y medidor de CFE (x .62). **Sin gas al frente**: su lugar está por decidir con el usuario.
- Baño del estudio de muro a muro (x 1.53–5.69). La cisterna de 5,000 L ya está bajo la cochera (`obra/casa.js`, `CIS`); aquí solo se ve su registro.
- El vestíbulo no lleva clóset. El muro x 7.56–9.03, y 4.25 solo lleva una ventana alta (un vidrio fijo hasta el piso parecía puerta y se quitó).
- Patio trasero hasta y 4.25: el ventanal de la sala se remetió .60 solo en planta baja. El muro alto con las cuatro ventanas sigue en y 3.65, sobre una losa que por fuera es alero y por dentro repisa; la doble altura no cambió.
- Cocina de y 2.55 a 9.50, con isla de 2.40 m (y 5.25–7.65) y paso libre por los cuatro lados. Alacena en la esquina sureste (x 10.85–12.49, y 7.90–9.50) con puerta en diagonal.
- Escalera de dos tramos de 1.00 (y 9.56–11.72, ojo de .17), igual en los dos pisos. Las medidas están repetidas en `escalera`, `kBarandal`, los huecos de las losas, `TR`/`YM`, `toca`, `tramo` y `mapa`. Lo que soltó es, en planta alta, un rincón de lectura (y 8.29–9.44).
- El cuarto de lavado se queda donde está.
- **Luz: por ahora solo mediodía** (pedido del usuario, 27 dic 2026: calcular las cuatro horas tarda demasiado). Hornear con `?horno=auto&horas=mediodia`. La constante `HORAS` de `index.html` dice qué horas se ofrecen; los `.bin` de las demás están atrasados. No calcular las otras hasta que las pida.

## Versión ligera para celulares (2026-12-27)

- `CALIDAD` (en `index.html`) decide al abrir: navegador de celular, pantalla táctil sin ratón, o tarjeta gráfica de celular con pantalla táctil. El botón `#calidad` guarda la elección (`ce-calidad`) y solo sale en celulares o si ya se eligió antes. Por dirección: `?calidad=ligera|completa`. `?medir` muestra el medidor. `MOBILE` = versión ligera; `?horno` siempre usa la completa.
- `ligera/ligera.js`: `aligera()` cambia los materiales por código por imágenes («estampas») con un solo programa; `recorta()` dibuja solo los muebles a la vista, y desde la calle omite la mitad de atrás (`fondo`). Sin espejos, sombra de 4 lecturas, un reflejo por pixel, menos matas en el campo.
- Si se agrega o cambia un material por código, rehacer las estampas con `tools/estampas.js` (servidor de `tools/servidor_luz.py`) y copiarlas a `ligera/`. Mover muebles no lo requiere.
- Todo cambio visual se revisa en las dos calidades.

## Caminar libre: tres vistas

`#vista` (dentro del mini plano) o la tecla V eligen `amplia` (gran angular), `real` (50° por el lado largo, tamaños naturales) o `tercera`; se recuerda en `localStorage['ce-vista']`. El cuerpo es `ESTATURA` en `recorrido/persona.js` (1.66 m, ojos a 1.55), `RADIO` .22 y paso de 1.35 m/s. La persona es una sola pieza articulada con color por vértice; no entra al horneado (con `?horno` no se crea) ni estorba en `mapa()` (`userData.persona`), así que cambiarla no pide recalcular la luz. La cámara de tercera va 2.3–2.5 m atrás, choca contra `MAPAS[l].A` (lo que hay entre 1.50 y 2.05 m) y vuelve a primera persona si no cabe o en la escalera. `DENTRO` sigue siendo la persona, no la cámara.

## Estudio solar (`sol/`, solo en PRUEBAS)

Botón SOL del menú. Se carga al tocarlo; cerrado no cuesta nada. `window.__sol` lo expone para pruebas.

- `astro.js`: posición del sol (Meeus/NOAA). `sitio.js`: coordenadas, orientación, cerros y vecinos supuestos. `analisis.js`: celdas, horas de sol y kWh/m². `rayos.js`: trabajador con los rayos (BVH). `vista.js`: panel, cámara, trayectoria, brújula y mapa de calor. `clima.bin`: GHI, DNI y DHI por hora; lo hace `tools/epw.py` con el EPW `MEX_BCN_Ensenada.760500_TMYx` (climate.onebuilding.org).
- **Orientación:** la fachada mira al oriente (80.5°), el jardín al poniente, el pasillo lateral al sur y la cochera al norte. El mapa y la flecha de norte de los planos ARQ están mal: no usarlos.
- **Privacidad:** el sitio es público. Coordenadas a 0.01° y nunca el domicilio ni el nombre de la calle.
- Los números salen de rayos contra los triángulos del visor, nunca de las sombras dibujadas.
- **Luz por capas** (28 dic 2026, pedido del usuario: sombra que se vea como sombra, sol real por las ventanas, noche oscura y sin azul, y botón de luces). Con SOL abierto no se usa `mediodia.bin`: se suman `luz/sol_cielo.bin`, `luz/sol_luces.bin` y `luz/sol_rebote.bin` (rebote del sol en 27 posiciones, se mezclan las más cercanas) más el sol directo en vivo. La fuerza de cada una está en escala real (5 = 127,500 lux): `luz`, `cieloLux` y `LUCES` en `sol/vista.js`; la exposición, en `LZ.SOL` y `cuadroSol` de `luz/luz.js`. No regresar al ajuste que igualaba cuartos claros y oscuros.
- Hornear las capas: `?horno=auto&horas=capas` (unos 7 min; una sola: `&capa=sol_rebote`). Lo piden los mismos cambios que piden `mediodia`. Cambiar la orientación desde el panel deja el rebote aproximado: está calculado para la real. Todo junto en una sola pasada: abrir `?horno=1` y en la consola `HORNO.todo(['mediodia']).then(() => HORNO.todo(['capas']))`. No abrir la página hasta que termine la última capa: se corta el cálculo.
- El botón «Luces de la casa» (tecla L) apaga lámparas, tiras, pantallas y chimenea. Un material que brille sin ser lámpara debe seguir a `uLzEm`, o de noche se verá encendido.
- **La cochera es un cuarto techado y cerrado para la luz** (`ABIERTO` y `cuartos()` en `tools/horno.js`): su volumen termina en la cara de adentro del portón. Tratada como patio, salía negra. Con el portón cerrado recibe luz natural solo por el patio frontal (penumbra). Un patio cuenta como asoleado según lo que le llega de sol (`luz` en `cuadroSol`). El portón es grafito por fuera y **gris claro por dentro**, como las puertas de verdad: en negro, media cochera se veía como un hoyo.
- **Reglas de brillo que no hay que deshacer** (`luz/luz.js`): el rebote guarda 17 diafragmas (`PASOS` en `tools/horno.js`; con 12 salían manchas de colores en cuartos oscuros) y lo casi negro se desatura; `lzE` conserva el color de la lámpara de espaldas a ella (si no, manchas cafés); `uLzAd` aclara el interior de un cuarto en penumbra visto desde un patio de día, y `ab` evita oscurecer dos veces los patios en sombra. La segunda capa se lee con cuatro muestras para que las tiras de luz no salgan en zigzag (solo en la versión completa).
- Con SOL abierto no hay polvo flotando y la sombra usa un filtro redondo (en `index.html`, cuando `shadowRadius` pasa de 3): con el cuadrado, las hojas daban sombras cuadradas. Todo material debe existir cuando se usa: si no, sale el blanco de fábrica y de noche brilla (pasó con el vidrio del medidor de CFE).
- Si cambian los volúmenes de la casa, actualizar `DENTRO` en `analisis.js` (lo que mira hacia adentro no es fachada).
- **Comprobado (27 dic 2026):** sol contra NREL SPA, error menor a 0.012°; sombra de un muro de 5 m, 7.20 m contra 7.195 exactos; radiación sin obstáculos contra pvlib, Hay-Davies: horizontal 2101/2106, norte 401/423, oriente 885/925, sur 1330/1349, poniente 1317/1320 kWh/m² al año (aquí se descuentan los cerros).
- **Comprobado otra vez (28 dic 2026):** 36 horas de los solsticios y el equinoccio contra sunearthtools.com, diferencia máxima 0.01°; Shadowmap da el mismo azimut del sol y la calle a 170°. Shadowmap no tiene las casas de la zona en su versión gratuita.
- **Límites:** vecinos estimados de una foto aérea, sin medir; sin postes ni árboles de la calle; las hojas tapan por completo; sin rebotes entre muros; el clima da 7 % más al año que NASA POWER (14 % en junio).
