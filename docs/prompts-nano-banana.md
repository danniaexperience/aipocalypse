# Prompts para Nano Banana: hojas de animación y texturas del escenario

Este documento sirve para pedir a Nano Banana el arte que le falta al juego:
- **Hojas de animación** de los cuatro héroes y de los dos enemigos, con cinco direcciones.
- **Texturas del escenario:** suelo, fachadas, azoteas, muros, cajas y calcas.

El juego las recortará y las montará solo con `npm run assets` (`scripts/build-assets.mjs`). Por eso lo importante es que **todas sigan el mismo formato**.

> **Estado del script:** las hojas de animación ya se cortan (`scripts/sheet-cutter.mjs`, desde la fase 2a.5): cada hoja nueva sustituye a la animación antigua del mismo nombre. Las texturas de `referencias/texturas/` todavía no.

Los bloques para pegar están en inglés porque Nano Banana sigue mejor las instrucciones técnicas en inglés. Las explicaciones están en español.

---

## 1. Por qué hoy los sprites parpadean

Las hojas maestras actuales son muy buenas como ficha de personaje, pero no como hoja de animación:

1. **El fondo es gris azulado oscuro**, casi del mismo color que la ropa oscura (botas, pantalones, capuchas). Al quitar el fondo, el script borra trozos distintos en cada fotograma, y el personaje parece temblar o perder partes.
2. **El fondo tiene degradados, marcos y etiquetas de texto** dentro de las filas.
3. **Son JPG:** la compresión ensucia los bordes.
4. **Cambian el tamaño y la posición en cada fotograma.** Además, las estelas del arma cambian la caja del dibujo y el personaje «salta» al centrarlo.
5. **Los fotogramas son pequeños:** miden unos 110 px de alto y el juego los amplía hasta unos 190 px en un monitor de 1080p. Por eso se ven borrosos.
6. **Solo hay vista lateral:** el personaje no puede mirar hacia arriba, hacia abajo ni en diagonal.

## 2. Reglas del formato nuevo

| Regla | Valor | Por qué |
|---|---|---|
| Fondo | **Magenta puro `#FF00FF`, liso**, o **transparente de verdad** (PNG con canal alfa) | El magenta no aparece en ningún personaje. El verde se confundiría con Codecs y con los brillos cian; el negro y el gris, con la ropa oscura; un blanco opaco, con los brillos. Si Nano Banana devuelve la imagen ya transparente (en el chat se ve con fondo blanco), también sirve: el script lo detecta solo. |
| Formato | **PNG** | Sin compresión que ensucie los bordes. |
| Resolución | **4K, apaisado 16:9** (Nano Banana Pro) | El personaje de pie debe medir **300 px o más** en la imagen. El juego lo reduce a unos 200 px, el tamaño que se ve nítido en un monitor de 1080p. |
| Una imagen por animación | 5 filas (una por dirección) × N fotogramas | Si salen 10 filas en una imagen, los fotogramas quedan pequeños y se mezclan. |
| Direcciones | **5 dibujadas:** abajo, abajo-derecha, derecha, arriba-derecha y arriba | Las otras 3 (izquierda, abajo-izquierda y arriba-izquierda) las saca el juego volteando la imagen. |
| Separación | Entre fotogramas, **1/4 del ancho** del personaje como mínimo; entre filas, **1/3 de su altura**; con el borde de la imagen, **1/6 de su altura** | El script corta por las columnas y filas vacías: si dos fotogramas se tocan, no puede separarlos. Los acompañantes que flotan (el dron de Nemty, el orbe de Codecs) no molestan mientras queden dentro de su columna. |
| Dirección «derecha» | **Perfil puro**: se ve un solo ojo y el pecho apunta a la derecha | Si se dibuja de 3/4 como la fila 2, al andar en horizontal no se nota el giro. |
| Línea de los pies | La misma en toda la fila, y el personaje anima **en el sitio** | El juego alinea por los pies; así no tiembla. |
| Efectos | **Sin estelas, polvo, chispas, arcos de corte ni sombra en el suelo** | Los pone el motor en 3D, con brillo y con luz. Los brillos propios del personaje (núcleo del martillo, escudo de energía) sí valen, pero opacos y pegados al cuerpo. |
| Texto | Ninguno | Ni títulos, ni números, ni rejillas. |
| Mismos detalles | El traje, el arma y los accesorios **idénticos en todos los fotogramas** y en las dos imágenes de una misma animación | En la animación se repiten sin parar: si una pieza aparece en unos fotogramas y en otros no (como el núcleo del pecho de Nemty), se ve parpadear. |

**Si solo tienes 2K:** pide cada animación en **dos imágenes**: filas 1 a 3 (abajo, abajo-derecha y derecha) y filas 4 y 5 (arriba-derecha y arriba). Si no, el personaje sale demasiado pequeño. Guárdalas con `-1` y `-2` al final: `nemty-reposo-1.png` y `nemty-reposo-2.png`. El script las junta y, si el personaje sale a distinto tamaño en cada una, las iguala.

**Fotogramas:** 8 en reposo y andar, y 6 u 8 en los golpes, son suficientes. Lo que hoy parece poco fluido es sobre todo el parpadeo y el salto entre fotogramas, no que falten dibujos. Si cuando estén limpios andar sigue pareciendo brusco, se pide a 12.

## 3. Qué generar y en qué orden

Guárdalas en `referencias/animaciones/` con el nombre de la tabla (por ejemplo, `nemty-andar.png`).

| Tanda | Imágenes por héroe (×4) | Imágenes por enemigo (×2) | Total |
|---|---|---|---|
| **1. Lo que más se nota** | `-reposo`, `-andar` | `-reposo`, `-andar` | 12 |
| **2. Combate** | `-golpe1`, `-golpe2`, `-fuerte`, `-esquiva` | `-ataque`, `-habilidad` | 20 |
| **3. Reacciones y acciones** | `-dano`, `-extras` | `-dano`, `-extras` | 16 |
| 4. Especiales (fase 2b) | Se piden cuando se diseñen | — | — |

## 4. Cómo pedirlas

1. **Abre una conversación nueva por personaje** y adjunta sus referencias:
   - Su hoja maestra de `referencias/` (por ejemplo, `hoja-mordaz.jpg`).
   - Su ficha recortada de `referencias/seleccion.jpg`.
2. **Para la primera imagen,** pega por este orden:
   1. El **bloque común** (sección 5).
   2. El **bloque del personaje** (sección 6).
   3. El **bloque de la animación** (sección 7).
3. **Pide las siguientes animaciones en la misma conversación.** Empieza con la frase *"Same character, same scale, same style and same layout rules as the previous sheet."* y añade el bloque de la animación.
   - Para la segunda mitad de una animación partida en dos, empieza con *"Second image of the same animation: rows 4 and 5 only (UP-RIGHT and UP). Same character size, same armor colors, same weapon and same details as the first image."*
4. **Antes de guardar, revisa:**
   - Que haya 5 filas y el número de fotogramas pedido.
   - Que nada se toque.
   - Que el fondo sea liso.
   - Que no haya texto.
   - Que ninguna pieza aparezca o desaparezca entre fotogramas.

   Si algo falla, pide: *"Same sheet, but [lo que falle]."*

---

## 5. Bloque común (pegar siempre al principio)

```text
Create a 2D game ANIMATION SPRITE SHEET for an original top-down co-op action game called "Aipocalypse".
Use the attached character sheet as the ONLY reference for the character's identity: same face, hair,
outfit, colors, proportions and weapon. Keep the same painterly, hand-painted style as the reference,
with clean readable silhouettes and a subtle dark outline.

CAMERA: elevated 3/4 top-down view (camera looking down at about 35 degrees), like the game
Children of Morta. Orthographic look: no perspective distortion, same size in every frame.

GRID LAYOUT (the sheet is cut automatically by a script, follow it exactly):
- 5 ROWS, one per facing direction, in this exact order from top to bottom:
  1. facing DOWN (toward the viewer, front view)
  2. facing DOWN-RIGHT (3/4 front view)
  3. facing RIGHT (pure side profile: only one eye visible, chest pointing right; clearly different
     from row 2)
  4. facing UP-RIGHT (3/4 back view)
  5. facing UP (away from the viewer, back view)
- Each row has exactly the number of frames requested, left to right, evenly spaced, in animation order.
- CONSISTENCY: the outfit, weapon and accessories are IDENTICAL in every frame and every row (same armor
  pieces, same chest plate, same weapon head). Never add, remove or redesign a part between frames.
- Every frame shows the full body. The character has the same size in every frame and every row:
  standing, it is about 60% of the row height.
- In each row all the feet rest on the same invisible ground line, at about 85% of the row height.
  The character animates IN PLACE (it does not travel across the row).
- Leave empty space between frames of at least 1/4 of the character's width, and between rows of at
  least 1/3 of the character's height (do not stretch the rows to fill the image: the empty bands
  between rows matter more than the character's size). Keep a margin to the image border of at least
  1/6 of the character's height. Nothing (weapon, hair, cape, drone, effect) may touch another frame
  or the image border.
- A floating companion (drone, orb) is allowed: keep it inside its own frame's column, never above
  the previous row's feet or below the next row's head.

BACKGROUND: one solid, flat, pure magenta color (#FF00FF) filling the whole image.
No gradient, no texture, no vignette, no floor, no cast shadow, no scenery, no checkerboard.
- Do NOT use magenta, pink or purple anywhere on the character.
- No motion trails, speed lines, dust clouds, sparks or slash arcs: the game engine adds them.
  The character's own glowing parts (energy cores, runes, energy shields) are allowed, but drawn
  solid and attached to the character.
- No text, no labels, no numbers, no frame borders, no grid lines.

OUTPUT: PNG, landscape 16:9, highest resolution available (4K).
```

## 6. Bloques por personaje

Van después del bloque común. Describen cómo se mueve cada uno; el aspecto lo da la hoja adjunta.

**Nemty**
```text
CHARACTER: Nemty (see the attached sheet). Heavy tank: bulky, slow and powerful. Every movement has
weight. Wields his huge hammer with both hands. If the reference shows his support drone, it hovers
near his shoulder in every frame, always inside the frame's space.
```

**Pippo**
```text
CHARACTER: Pippo (see the attached sheet). Fast and agile: light, low, crouched stance, quick
snappy movements. Fights with his two daggers.
```

**Codecs**
```text
CHARACTER: Codecs (see the attached sheet). Martial artist: balanced, fluid and precise movements.
Fights bare-handed with his fighting hand wraps (strikes and kicks), as in the reference: dark gi
with red sash, keyboard strapped to his thigh. His floating tech orb hovers near his shoulder in
every frame, always inside the frame's space.
```

**Mordaz**
```text
CHARACTER: Mordaz (see the attached sheet). Shield-and-axe guardian: sturdy and disciplined. Axe in
one hand, energy shield in the other, in every frame.
```

**Zombi (enemigo lento)**
```text
CHARACTER: the zombie from the attached enemy sheet. Slow, shambling, heavy dragging steps, arms
reaching forward, head tilted.
```

**Robot (enemigo medio)**
```text
CHARACTER: the combat robot from the attached enemy sheet. Mechanical, stiff and precise movements,
faster than the zombie. Keep the serrated circular saw built into its forearm and its red optic, as
in the reference.
```

## 7. Bloques por animación

Van después del bloque del personaje. En el nombre del archivo, cambia `nemty` por el personaje que toque.

### Héroes

**`nemty-reposo.png`**
```text
ANIMATION: IDLE, 8 frames per row, looping. Breathing, weapon ready, subtle weight shift.
The last frame flows back into the first one.
```

**`nemty-andar.png`**
```text
ANIMATION: WALK / RUN CYCLE, 8 frames per row, looping, in place (treadmill). A full stride:
both feet step once. The last frame flows back into the first one.
```

**`nemty-golpe1.png`**
```text
ANIMATION: BASIC ATTACK 1, 6 frames per row: 1 anticipation, 2 strike, 3 impact (weapon fully
extended), 4 follow-through, 5-6 return to guard.
BIG, READABLE MOTION: the weapon travels a long way between frames, and the attack must read clearly
in EVERY row, also in the front views (rows 1 and 2), not only in the side view.
```

**`nemty-golpe2.png`**
```text
ANIMATION: BASIC ATTACK 2 (second hit of the combo), 6 frames per row, a different motion from
attack 1 (e.g. a backhand or overhead strike): 1 anticipation, 2 strike, 3 impact, 4 follow-through,
5-6 return to guard.
BIG, READABLE MOTION: the weapon travels a long way between frames, and the attack must read clearly
in EVERY row, also in the front views (rows 1 and 2), not only in the side view.
```

**`nemty-fuerte.png`**
```text
ANIMATION: HEAVY ATTACK, 8 frames per row: 1-3 big wind-up (weapon raised high), 4-5 powerful
impact (weapon hits the ground in front of the character), 6-8 heavy recovery.
BIG, READABLE MOTION: the weapon travels a long way between frames, and the attack must read clearly
in EVERY row, also in the front views (rows 1 and 2), not only in the side view.
```

**`nemty-esquiva.png`**: usa el bloque que toque según el personaje:

```text
ANIMATION: DODGE ROLL, 6 frames per row: crouch, dive forward, roll over the shoulder, roll,
land, back on guard. The character travels as little as possible inside the frame.
(Nemty: heavy armored shoulder roll. Pippo: long, low acrobatic dive-roll. Codecs: quick
martial-arts dodge flip.)
```

```text
ANIMATION (Mordaz only): SHIELD DASH, 6 frames per row: brace behind the raised shield, charge
forward with the shield in front, shield bash, brace, back to guard. No roll: he never drops the shield.
```

**`nemty-dano.png`**
```text
ANIMATION: HURT, 3 frames per row: recoil from a hit coming from the front, flinch, recover.
```

**`nemty-extras.png`**: es la excepción a la regla de las direcciones: cada fila es una animación distinta y todas miran abajo-derecha.
```text
EXCEPTION TO THE GRID LAYOUT: in this sheet each ROW is a different animation, and ALL rows face
DOWN-RIGHT (3/4 front view). Same size, spacing, background and rules as before.
ROWS (4):
1. DOWNED - 6 frames: hit hard, drop to one knee, collapse; the last 2 frames lie wounded on the ground.
2. GET UP - 4 frames: from lying on the ground back to standing (being revived).
3. WORK WITH HANDS - 6 frames, looping: kneeling, working with both hands on something on the ground
   (used to help up a teammate and to force open a chest).
4. HACK - 6 frames, looping: standing, typing on a small holographic screen projected from the wrist.
```

### Enemigos

Con el bloque del zombi o del robot. Archivos `zombi-...` y `robot-...`.

**`zombi-reposo.png`**
```text
ANIMATION: IDLE, 6 frames per row, looping: swaying in place.
```

**`zombi-andar.png`**
```text
ANIMATION: WALK CYCLE, 8 frames per row, looping, in place.
```

**`zombi-ataque.png`**
```text
ANIMATION: ATTACK, 6 frames per row: lunge and claw (zombie) / punch with the free arm (robot), then
recover.
```

**`zombi-habilidad.png`**
```text
ANIMATION: SPECIAL ATTACK, 6 frames per row. Zombie: bites, leaving a short solid green poison drool
attached to the mouth. Robot: slashes with the serrated saw on its forearm (causes bleeding); the saw
may look spun up, but no sparks.
```

**`zombi-dano.png`**
```text
ANIMATION: HURT, 3 frames per row: recoil, flinch, recover.
```

**`zombi-extras.png`**
```text
EXCEPTION TO THE GRID LAYOUT: in this sheet each ROW is a different animation, and ALL rows face
DOWN-RIGHT (3/4 front view). Same size, spacing, background and rules as before.
ROWS (2):
1. DEATH - 8 frames: hit, stagger back, fall; the last 2 frames lie still on the ground.
2. SPAWN - 6 frames: zombie climbs up from the ground / robot powers on from a crouched position.
```

---

## 8. Texturas del escenario

Hoy el suelo y los edificios usan texturas pintadas en código. Con estas texturas el mapa pasa a parecer una ciudad en ruinas.

**Cómo las usa el juego**
- En 3D no hace falta un *tileset* con bordes y esquinas como en 2D. Se usan **texturas repetibles** (sin costuras), que se repiten por el suelo y por las paredes, y encima se ponen **calcas** (sangre, grietas, alcantarillas…) para romper la repetición.
- De cada textura, el script saca automáticamente un **mapa de relieve** (normales). Así los fuegos y el sol marcan las juntas de las losas, los ladrillos y las grietas.
- Las ventanas encendidas de las fachadas se detectan por su color y brillan en la oscuridad.
- **Escala:** 1 casilla del juego ≈ 1 m, y un personaje ocupa 1 casilla.

**Cómo pedirlas**
1. Conversación aparte, con la **portada** (`referencias/portada.jpg`) adjunta como referencia de estilo.
2. Pega el **bloque común de texturas** y debajo el bloque de la textura.
3. Guárdalas en `referencias/texturas/` con el nombre de la tabla.

Si una textura sale con costura al repetirla, no pasa nada: el script mezcla los bordes. Lo importante es que la luz sea plana.

### Bloque común de texturas

```text
Create a SEAMLESS TILEABLE TEXTURE for an original top-down post-apocalyptic action game called
"Aipocalypse": a ruined small city overrun by zombies and robots. Match the painterly, hand-painted
style and the muted, dirty color palette of the attached cover art.
- View: perfectly flat and orthographic, seen straight-on (no perspective, no horizon).
- Lighting: flat and even, like an albedo / base color map. No baked shadows, no highlights,
  no fire glow, no vignette: the game engine adds all the lighting.
- Seamless: the left edge continues on the right edge and the top edge continues on the bottom edge,
  with no visible seams.
- Even detail across the whole image with no single big focal element, so it does not look repetitive
  when tiled.
- No text, no logos, no watermark, no border.
- Square 1:1, highest resolution available, PNG.
```

### Bloques por textura

| Archivo | Bloque |
|---|---|
| `suelo-asfalto.png` | `TEXTURE: cracked dark asphalt street seen from directly above, covering an area of 8 x 8 meters. Faded fragments of road paint, oil stains, small gravel, ash.` |
| `suelo-losas.png` | `TEXTURE: square concrete paving slabs seen from directly above, each slab 1 x 1 meter, exactly 8 x 8 slabs in the image. Cracked and chipped slabs, dirt and weeds in the gaps.` |
| `suelo-adoquines.png` | `TEXTURE: old cobblestone pavement seen from directly above, covering 8 x 8 meters. Some stones missing, dirt and ash in the gaps.` |
| `suelo-tierra.png` | `TEXTURE: packed dirt with small rubble, ash and dry mud seen from directly above, covering 8 x 8 meters.` |
| `fachada-ladrillo.png` | `TEXTURE: front elevation of a red-brown brick building wall, 8 meters wide and 8 meters tall, with 2 rows of 4 windows. Most windows dark, broken or boarded up; 2 or 3 windows with warm orange interior light. Soot stains, cracks, exposed bricks.` |
| `fachada-hormigon.png` | `TEXTURE: front elevation of a grey concrete building wall, 8 x 8 meters, with rusty metal shutters, faded graffiti, rust streaks and cracks.` |
| `fachada-metal.png` | `TEXTURE: front elevation of a warehouse wall made of corrugated metal panels, 8 x 8 meters, rusty, dented, with peeling paint.` |
| `azotea.png` | `TEXTURE: flat building rooftop seen from directly above, 8 x 8 meters: gravel, tar patches, small vents and puddles, debris.` |
| `muro-hormigon.png` | `TEXTURE: rough chipped concrete barrier surface, 4 x 4 meters, with a horizontal band of faded yellow and black hazard stripes across the middle.` |
| `caja.png` | `TEXTURE: one face of a reinforced wooden supply crate, filling the whole image edge to edge (this one does NOT need to be seamless): planks, metal corners and bolts, stenciled marks without readable text.` |

**`calcas.png`**: es la excepción: no es repetible y lleva fondo magenta.
```text
EXCEPTION: this is NOT a seamless texture. Create a sticker sheet of 12 separate ground decals seen from
directly above, in a 4 x 3 grid, on one solid flat pure magenta background (#FF00FF). Each decal
is isolated, with empty space around it, nothing touches. Flat lighting, no cast shadows.
Decals: 1 dried blood pool, 2 blood splatter, 3 scorch mark, 4 large crack in the ground, 5 round manhole
cover, 6 drain grate, 7 faded painted road arrow, 8 scattered papers, 9 broken glass, 10 small flat rubble
pile, 11 dirty puddle, 12 tire skid marks.
```

---

## 9. Qué hará el juego con todo esto

Al ejecutar `npm run assets` (las texturas, cuando estén):

**Hojas de animación**
1. Quita el fondo magenta por tono, no por distancia al color medio. Limpia el reborde rosado de los bordes.
2. Separa los fotogramas por las filas y columnas vacías, no por manchas sueltas. Así el dron de Nemty o el orbe de Codecs se quedan con su fotograma aunque floten separados del cuerpo.
3. Alinea cada fotograma por los pies y por el centro del cuerpo, no por la caja entera, para que el arma no lo haga saltar.
4. Iguala la escala de todas las imágenes de un personaje y las reduce a unos 200 px de alto.
5. Monta un atlas por personaje con sus 8 direcciones.

**Texturas**
- Mezcla los bordes si hace falta.
- Genera los mapas de relieve.
- Detecta las ventanas encendidas.
- Reparte varias texturas de suelo para que no se note la repetición.

**Memoria en móvil**
- Cada personaje tendrá unos 240 fotogramas.
- Para que quepa en la memoria de un móvil de gama media, los atlas se comprimirán (KTX2) o se cargará una versión más pequeña en móvil.
