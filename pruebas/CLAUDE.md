# Versión de PRUEBAS

Esta carpeta es la casa de pruebas: se abre en `/pruebas/` y con el botón ORIGINAL | PRUEBAS de la página. La original es la carpeta de arriba (`../index.html`, `../muebles`, `../recorrido`, `../luz`) y no se toca desde aquí. La guía técnica es `../CLAUDE.md`; aquí solo va lo que cambia.

- Es una copia completa: `index.html`, `muebles/`, `recorrido/`, `luz/`, `lintel/`, `tex/` y `tools/` propios. No importar nada de `../`, para que un cambio en una versión nunca afecte a la otra. Lo único compartido es `../obra.html`, que construye la casa con la planta alta original.
- La luz se hornea con `python pruebas/tools/servidor_luz.py` (sirve esta carpeta y escribe en `pruebas/luz/`). No copiar los `.bin` entre versiones.

## Planta alta rediseñada (2026-12-26)
Donde la guía hable de la planta alta de ARQ-02, aquí vale esto:
- Iguales y en su sitio: la doble altura (x 1.43–7.56, y 3.65–8.26), la escalera y el ducto de instalaciones.
- Máster a todo el frente: dormitorio (x 8.05–11.94, y 11.8–16.7), estancia con ventanal (x 5.79–12.49, y 16.7–19.93), vestidor (x 5.79–8.05, y 11.8–16.7) y baño (x 1.43–5.79, y 15.6–18.21). Sin balcón.
- Recámara 2 (x 1.43–5.79, y 11.8–15.6) y recámara 3 (x 7.56–12.49, y 0–5.23, con domo) sin baño propio; comparten el de x 8.8–12.49, y 5.23–8.23. Galería con barandal de vidrio en x 7.56–8.8.
- `ZONES` conserva 13 espacios de planta alta, con otros nombres. `ESTACIONES` son 18: se agregó `estancia`.

## Planta baja rediseñada (2026-12-26)
Donde la guía hable de la planta baja de ARQ-01, aquí vale esto:
- Cochera de muro a muro (x 5.79–12.49, y 13.86–19.93; 6.50 m libres). Ya no hay andador de acceso ni muro en x 6.97: la puerta principal (x 5.90–6.94, y 13.86) queda al fondo y abre hacia el vestíbulo, con bisagra a la izquierda vista desde afuera (tipo `mainI`; `main` es a la derecha).
- **A pie se entra por el patio frontal** (idea del usuario, 27 dic 2026; no regresar la puerta peatonal junto al portón ni el pasillo con muro): puerta de la calle `pedGate` (x 2.42–3.44, y 19.93, bisagra en x 2.42: abre a la izquierda) en medio de la barda → patio frontal de piedra de 2.40 m de fondo, abierto a la cochera → paso techado junto al muro de madera (x 5.88–6.90) → puerta principal en y 13.86. Portón eléctrico `porton` de lado a lado (x 5.90–12.38; `abrePorton(k)`, 0 = cerrado): seccional de cuatro paneles lisos color grafito que suben y se guardan bajo el techo; sin madera ni vidrio, elegido por el usuario; **siempre cerrado** (pedido del usuario, 27 dic 2026), así que entra en la luz calculada; solo `pedGate` va en `mover`. Los autos caben entre y 13.99 y 19.68 y dejan .60 libres por enfrente: es el único paso a la camioneta y a herramientas.
- El bloque recámara/estudio + baño va de y 10.92 a 17.31 (muros en 10.92, 15.71 y 17.31); el comedor, de y 8.26 a 10.92, con mesa para 8 y puras sillas. La fachada de planta baja está en `YB` = 17.43 y la de arriba en `YF` = 18.33: la planta alta vuela 90 cm sobre el patio.
- Al frente, contra la barda: a la izquierda de la puerta, basura con persiana a la calle (x 1.14–2.22, zona 6) y medidor de CFE (x .62). **Sin gas al frente**: su lugar está por decidir con el usuario.
- Baño del estudio de muro a muro (x 1.53–5.69). La cisterna de 5,000 L ya está bajo la cochera (`obra/casa.js`, `CIS`); aquí solo se ve su registro.
- El vestíbulo no lleva clóset y el muro x 7.56–9.03, y 4.25 es liso (el vidrio fijo parecía puerta).
- Patio trasero hasta y 4.25: el ventanal de la sala se remetió .60 solo en planta baja. El muro alto con las cuatro ventanas sigue en y 3.65, sobre una losa que por fuera es alero y por dentro repisa; la doble altura no cambió.
- Cocina de y 2.55 a 9.50, con isla de 2.40 m (y 5.25–7.65) y paso libre por los cuatro lados. Alacena en la esquina sureste (x 10.85–12.49, y 7.90–9.50) con puerta en diagonal.
- Escalera de dos tramos de 1.00 (y 9.56–11.72, ojo de .17), igual en los dos pisos. Las medidas están repetidas en `escalera`, `kBarandal`, los huecos de las losas, `TR`/`YM`, `toca`, `tramo` y `mapa`. Lo que soltó es, en planta alta, un rincón de lectura (y 8.29–9.44).
- El cuarto de lavado se queda donde está. No tomar en cuenta lo que hay en la terraza para decidir cambios en otras plantas.
- **Luz: por ahora solo mediodía** (pedido del usuario, 27 dic 2026: calcular las cuatro horas tarda demasiado). Hornear con `?horno=auto&horas=mediodia`. La constante `HORAS` de `index.html` dice qué horas se ofrecen; los `.bin` de las demás están atrasados. No calcular las otras hasta que las pida.

## Versión ligera para celulares (2026-12-27)

- `CALIDAD` (en `index.html`) decide al abrir: navegador de celular, pantalla táctil sin ratón, o tarjeta gráfica de celular con pantalla táctil. El botón `#calidad` guarda la elección (`ce-calidad`) y solo sale en celulares o si ya se eligió antes. Por dirección: `?calidad=ligera|completa`. `?medir` muestra el medidor. `MOBILE` = versión ligera; `?horno` siempre usa la completa.
- `ligera/ligera.js`: `aligera()` cambia los materiales por código por imágenes («estampas») con un solo programa; `recorta()` dibuja solo los muebles a la vista, y desde la calle omite la mitad de atrás (`fondo`). Sin espejos, sombra de 4 lecturas, un reflejo por pixel, menos matas en el campo.
- Si se agrega o cambia un material por código, rehacer las estampas con `tools/estampas.js` (servidor de `tools/servidor_luz.py`) y copiarlas a `ligera/`. Mover muebles no lo requiere.
- Todo cambio visual se revisa en las dos calidades.

## Caminar libre: tres vistas

`#vista` (dentro del mini plano) o la tecla V eligen `amplia` (gran angular), `real` (50° por el lado largo, tamaños naturales) o `tercera`; se recuerda en `localStorage['ce-vista']`. El cuerpo es `ESTATURA` en `recorrido/persona.js` (1.66 m, ojos a 1.55), `RADIO` .22 y paso de 1.35 m/s. La persona es una sola pieza articulada con color por vértice; no entra al horneado (con `?horno` no se crea) ni estorba en `mapa()` (`userData.persona`), así que cambiarla no pide recalcular la luz. La cámara de tercera va 2.3–2.5 m atrás, choca contra `MAPAS[l].A` (lo que hay entre 1.50 y 2.05 m) y vuelve a primera persona si no cabe o en la escalera. `DENTRO` sigue siendo la persona, no la cámara.
