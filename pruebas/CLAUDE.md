# Versión de PRUEBAS

Esta carpeta es la casa de pruebas: se abre en `/pruebas/` y con el botón ORIGINAL | PRUEBAS de la página. La original es la carpeta de arriba (`../index.html`, `../muebles`, `../recorrido`, `../luz`) y no se toca desde aquí. La guía técnica es `../CLAUDE.md`; aquí solo va lo que cambia.

- Es una copia completa: `index.html`, `muebles/`, `recorrido/`, `luz/`, `lintel/`, `tex/` y `tools/` propios. No importar nada de `../`, para que un cambio en una versión nunca afecte a la otra. Desde el 2026-12-29 la construcción también es propia: `obra.html` y `obra/` (abajo).
- La luz se hornea con `python pruebas/tools/servidor_luz.py` (sirve esta carpeta y escribe en `pruebas/luz/`). No copiar los `.bin` entre versiones.

## Alturas (2026-12-30)
Pedido del usuario: **todo a 3.00, menos el cuartito de la azotea, que se queda en 2.70**. Donde la guía general diga otra altura, aquí vale esto:
- De piso a techo 3.00 en las dos plantas y 2.70 en la caseta; losas de 25 cm; N.P.T. 0.00, 3.25 y 6.50; doble altura 6.25; escalera de 18 peraltes de 18 cm (9 + 9, con 17 quedaba empinada). Constantes `H1`, `F1`, `H2`, `F2`, `F3`, `BARDA` en `index.html`.
- Bardas (pasillo, jardín y calle) a 3.00, parejas. **El marco de la puerta de la calle jamás sale de la barda**: va remetido en su vano de 2.40 y la barda pasa 60 cm por encima. Portón de 2.40.
- La escalera se repite en `escalera`, `kBarandal`, `altoEsc` y `TR` (`index.html`), sus luces en `muebles/pb.js` y `obra/casa.js`: si cambian los peraltes, cambiar todas.
- Las alturas también están escritas en `SECO`/`MOJADO`, `NIV_Y` en `luz/luz.js` y `cuartoEn` en `tools/horno.js` (el corte entre plantas: si queda bajo, los techos salen oscuros), `sol/analisis.js`, `sol/vista.js`, `recorrido/guion.js`, los muebles que llegan al techo y, en la obra, `LV`, `TRABES`, `COLS`, los puntales de `world.js` y la cámara de `main.js`.

## Planta alta rediseñada (2026-12-26)
Donde la guía hable de la planta alta de ARQ-02, aquí vale esto:
- Iguales y en su sitio: la doble altura (x 1.43–7.56, y 4.25–8.26), la escalera y el ducto de instalaciones.
- Máster: dormitorio (x 8.05–11.94, y 11.8–16.7), estancia (x 5.79–12.49, y 16.7–19.93) con **una ventana de 3.60 × 1.90 a la calle** (x 7.30–10.90; el usuario rechazó el frente de cristal de 6.25 m por caro y excesivo: no debe pasar del ventanal de la sala), vestidor (x 5.79–8.05, y 11.8–16.7, con tragaluz) y baño al frente (x 1.43–5.79, y 15.6–18.21, con ventana a la calle). Sin balcón.
- Recámara 2 (x 1.43–5.79, y 11.8–15.6), sin ventana y con tragaluz. **No cambiar de lugar la máster, su baño ni la recámara 2**: el 28 dic 2026 se probó la recámara 2 al frente y el usuario la rechazó («lo mejor era que eso se quedara igual»). Recámara 3 (x 7.56–12.49, y 0–5.23). Sin baño propio; comparten el de x 8.8–12.49, y 5.23–8.23: un solo espacio abierto (30 dic 2026): piedra arena, mueble flotante de nogal con dos lavabos, espejo largo redondeado, regadera a ras de piso con muro acanalado y nicho, y el inodoro a la vista sobre un muro bajo de piedra. **No regresar el gabinete ni ningún muro que esconda el inodoro, ni el color verde** (rechazados). Junto a él, en lugar del rincón de lectura (rechazado), **blancos y guardado** con puerta (x 9.1–12.49, y 8.23–9.5). Galería con barandal de vidrio en x 7.56–8.8.
- `ZONES`: 17 espacios de planta baja, 14 de planta alta, `Salida a la azotea` (`T0` = 31, va antes para ganarle a la azotea) y `Azotea` (32). `ESTACIONES` son 16.
- **Sin ventanas a los costados en planta alta** (pedido del usuario, 28 dic 2026: hay vecinos, no es esquina). La luz entra por calle, jardín, doble altura o tragaluz. Reglas leídas ese día: Reglamento de Edificaciones de Ensenada (2025), art. 79 a 81: las recámaras necesitan ventana a la calle, azotea o patio de al menos 2.50 m medidos frente a la ventana; el pasillo lateral mide menos; los tragaluces solo se mencionan para baños, circulaciones y servicios. Código Civil de B.C., art. 837 y 839: en muro contiguo, solo huecos a 3 m del piso con reja; vistas de costado, a 1 m del lindero. La recámara 2 solo con tragaluz no cumple tal cual: falta decidirlo con el usuario.

## Azotea libre con tragaluces (2026-12-28)
- Ya no hay tercer nivel (pedido del usuario; no regresar terraza, asador ni jacuzzi). La losa 6.50 lleva pretil de 50 cm, el ducto, la caseta de la escalera y seis tragaluces: `TRAGALUZ` en `index.html` es la única lista (hueco de la losa, brocal, vidrio y cubierta salen de ahí). El resto queda libre para paneles, tinaco e instalaciones, por definir con el usuario.
- `up3`, `perg` y `tFurn` son grupos vacíos que se conservan porque otras partes los nombran. `muebles/terraza.js` ya no se usa; `kit-terraza.js` sí (materiales de exterior).
- **La escalera sí sube a la azotea** (pedido del usuario; no volver a quitarla): segundo tramo `escalera(F1, F2 - F1, paIn)` y caseta de 2.35 m libres (`CAS`, x 7.85–12.49, y 9.5–11.8) con puerta de vidrio, ventana hacia la propia azotea y tragaluz (`DOMO`). Por ahí baja la luz a los tres pisos.
- Luz de planta baja: ventana alta del baño del estudio (x 1.43, y 16.05–16.95), puerta de vidrio de la cocina (tercer valor de `eje` = 1 en `wall`) y ventana alta horizontal en el muro x 7.56–9.03 (nunca hasta el piso).

## Puertas que abren y cierran (2026-12-28)
- `recorrido/puertas.js` saca las 16 hojas de sus muros y las deja en `HOJ0` (planta baja), `HOJ1` (alta, dentro de `paIn`) y `HOJ2` (azotea, dentro de `up2`); `window.__puertas` las expone. En «Caminar libre» se toca la puerta, o la tecla P / botón `#bPta` para la más cercana; `.bPtas` abre o cierra todas (mini plano y panel SOL). Arrancan abiertas.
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
- Patio trasero hasta y 4.25: el ventanal de la sala se remetió .60 solo en planta baja. El muro alto con las cuatro ventanas va a plomo con él, en y 4.25 (pedido del usuario, 28 dic 2026): sin alero ni repisa. Sin palmeras al frente (quitadas a pedido). El medio baño no tiene ventana a la escalera.
- Cocina de y 2.55 a 9.50, con isla de 2.40 m (y 5.25–7.65) y paso libre por los cuatro lados. Alacena en la esquina sureste (x 10.85–12.49, y 7.90–9.50) con puerta en diagonal.
- Escalera de dos tramos de 1.00 (y 9.56–11.72, ojo de .17), igual en los dos pisos. Las medidas están repetidas en `escalera`, `kBarandal`, los huecos de las losas, `TR`/`YM`, `toca`, `tramo` y `mapa`.
- El cuarto de lavado se queda donde está.
- **Luz: por ahora solo mediodía** (pedido del usuario, 27 dic 2026: calcular las cuatro horas tarda demasiado). Hornear con `?horno=auto&horas=mediodia`. La constante `HORAS` de `index.html` dice qué horas se ofrecen; los `.bin` de las demás están atrasados. No calcular las otras hasta que las pida.

## Versión ligera para celulares (2026-12-27)

- `CALIDAD` (en `index.html`) decide al abrir: navegador de celular, pantalla táctil sin ratón, o tarjeta gráfica de celular con pantalla táctil. El botón `#calidad` guarda la elección (`ce-calidad`) y solo sale en celulares o si ya se eligió antes. Por dirección: `?calidad=ligera|completa`. `?medir` muestra el medidor. `MOBILE` = versión ligera; `?horno` siempre usa la completa.
- `ligera/ligera.js`: `aligera()` cambia los materiales por código por imágenes («estampas») con un solo programa; `recorta()` dibuja solo los muebles a la vista, y desde la calle omite la mitad de atrás (`fondo`). Sin espejos, sombra de 4 lecturas, un reflejo por pixel, menos matas en el campo.
- Si se agrega o cambia un material por código, rehacer las estampas con `tools/estampas.js` (servidor de `tools/servidor_luz.py`) y copiarlas a `ligera/`. Mover muebles no lo requiere.
- Todo cambio visual se revisa en las dos calidades.

## La colonia real (`entorno/barrio.js`, 2026-12-28)

Pedido del usuario: ver la casa en su terreno, con lo que de verdad tiene a los lados, atrás y enfrente. (La guía general dice «sin vecindario ni calle»: vale para la ORIGINAL, no aquí.)
- Los vecinos inmediatos (`pasillo`, `cochera`, `atras`, `diagonal`, `frente`), el resto de la cuadra (`cuadra`), postes y cables están a la medida de la foto aérea, en metros de plano; de ahí hacia afuera (`lejos`) la retícula de calles y lotes es la real, pero cada casa es genérica. Plantas de las casas: ±0.7 m; alturas: ±0.5 m, sacadas de vistas de esquina de 2023 y 2026. No hay fotos de la calle frente al lote.
- El lote exacto es el que está al norte del punto que marca el mapa al buscar la dirección.
- **Quién es quién** (corregido por el usuario el 28 dic 2026 y comprobado en Google Earth 3D; vista desde la calle): a la **derecha**, lado de la cochera, la casa **naranja** de dos pisos con terraza de teja y dos tinacos; a la **izquierda**, lado del pasillo, una azul grisáceo de un piso con techo de dos aguas bajo y su cochera **sin techo**, corrida de la calle hasta atrás; **enfrente**, un edificio de **cuatro departamentos** de dos pisos con hueco naranja y escalera al centro (`departamentos`), y a su lado el lote con palmas. No volver a cambiarlos de lado.
- **Privacidad:** nada de nombres de calles, números, letreros, marcas ni placas en el código o el sitio. No usar imágenes de mapas como textura: solo geometría propia.
- `taller()` arma todo en una malla por grupo con color por vértice y tipo de superficie en `aDat.x`; `GLSL_CIUDAD` pinta muros, lámina, block y teja, y `GLSL_SUELO` las calles de tierra dentro de `suelo('seco')`. Cuesta unos 45,000 triángulos y 30 llamadas; en celular, menos casas en los cerros.
- Sale con la ola de afuera (`uOutR`) y al final se aplana (`uCi`, `scale.y`) para volver a la lámina.
- **Cuenta para la luz:** `BARRIO.horno()` da los vecinos cercanos al horno (tapan y rebotan, sin guardar luz propia). Mover o cambiar la altura de un vecino cercano pide hornear; lo de `lejos`, no.
- La sombra en vivo alcanza 24 m adentro de la casa y 64 m afuera (34 en celular a ras de calle): `sombraDe`.
- La fachada tiene tres tomas; la segunda es la casa en su calle, desde arriba. «Caminar libre» llega hasta la otra acera (`REJ_C`: x −9.4 a 21.2, y hasta 30.5).
- Hay un poste con transformador junto a la esquina de la cochera (x ≈ 13.2, y ≈ 21.2): no tapa el portón, pero hay que medirlo en el sitio.

## Los tres perros (`recorrido/perros.js`, 2026-12-28)

Los perros del usuario, cruza de pastor alemán con husky: quiere ver si caben corriendo en lo libre de la casa. Uno negro con café, el más peludo; uno negro con blanco, peludo; y una perrita apenas más chica, negra con gris y blanco, la de menos pelo. La tabla `PERROS` guarda talla, largo del pelo y velocidad; `mantos`, los colores.
- **Por dónde andan** (`LIBRES`): patio trasero, pasillo lateral, patio frontal y cochera. Nunca la calle ni adentro. El mapa sale de `holgura` (el mismo de la caminata) y se calcula detrás de la pantalla de carga. `window.__modos.JAURIA.AREA` da los m² libres y el largo de la vuelta.
- **Qué hacen**: solos, uno guía una vuelta (`VUELTAS`) y los otros lo persiguen; luego huelen, se sientan y uno invita a jugar. En «Caminar libre» saludan a la persona, caminan con ella (en fila donde es angosto), se sientan a verla si se queda quieta y, si está adentro, la esperan en la puerta. Tecla C, botón «LLAMARLOS» o tocar a un perro los llama.
- **Cuerpo**: una malla con huesos por perro, color por vértice y mechones hechos con triángulos; patas con cinemática inversa. Paso, trote y galope según la velocidad.
- No entran al horno (`?horno` no los crea) ni al mapa de paso (`userData.persona`). En la completa rehacen la sombra del sol en cada cuadro (cerca de 1 ms); en la ligera solo llevan mancha de contacto y la mitad del pelo.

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
- **Vecinos:** los deslizadores de altura estiran las casas reales de `BARRIO.cerca`, y los rayos usan esas mismas mallas (`tapan()`). «Ver las casas de alrededor» las esconde sin quitar su sombra.
- **Límites:** alturas de vecinos estimadas, sin medir; los cables, las rejas y los árboles de la calle no cuentan; las hojas tapan por completo; sin rebotes entre muros; el clima da 7 % más al año que NASA POWER (14 % en junio).

## La construcción de PRUEBAS (`obra.html`, `obra/`)
Copia aparte de la obra original (`../obra.html`), que no se toca. Construye esta versión de la casa, dentro de la colonia real, y termina amueblada como el recorrido. Usa three 0.160; `index.html` usa 0.170: no compartir módulos entre las dos.
- `obra/casa.js`: muros, losas, trabes, tragaluces y caseta con las medidas de `index.html`. Si cambia la geometría del recorrido, cambiarla también aquí. `obra/block.js` levanta el block, los castillos y las losas; `obra/detalles.js`, los detalles de azotea y fachada.
- `obra/muebles.js` y `obra/muebles/`: los muebles, plantas, coches y puertas del recorrido. `CUARTOS` dice en qué semanas se amuebla cada lugar, al paso de la cámara. Si cambia un mueble, una puerta o un material, volver a sacarlos con `tools/exporta_obra.js` (instrucciones en su cabecera).
- `obra/entorno.js`: la misma colonia de `entorno/`. En la lámina está plana; sube al bajar al terreno y se retira al volver al dibujo.
- `obra/main.js`: cámara (`GUION`, `FACE_KEYS`), semanas, hora del día y letreros. El vecino naranja tiene dos pisos: los giros de dron van del lado contrario.
- Revisar: `obra.html?still&offline` y `tools/captura_obra.js` (`capturas([v…], 'prefijo')`, `recorte(…)`). `choques()` da los tramos en que la cámara pasa a menos de 22 cm de algo: debe salir vacío, en escritorio y en 375 × 812.
- En los huecos de una losa el contorno va al revés que el exterior (`shapeOf` ya lo corrige); si no, el canto se ve hueco.
- Pendiente de ingeniería: la esquina de la doble altura (x 7.56, y 8.26) no tiene apoyo abajo.
