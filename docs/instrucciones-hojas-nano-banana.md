# Instrucciones para Nano Banana: hojas de sprites de Aipocalypse

Objetivo: redibujar a los 4 héroes y a los 2 enemigos en **hojas de sprites ilustradas, al estilo de Hades**, reimaginando las referencias que ya tenemos. El juego las recorta, las escala y las anima solo (`npm run assets`), así que lo importante es que **todas sigan el mismo formato**.

## 1. Qué hay que generar

| Archivo (en `referencias/hojas/`) | Contenido |
|---|---|
| `nemty-1-movimiento.png`, `pippo-1-…`, `codecs-1-…`, `mordaz-1-…` | Reposo, andar, rodar, recibir daño y caer |
| `nemty-2-ataques.png`, … | Golpe 1, golpe 2 (combo) y golpe fuerte |
| `nemty-3-especiales.png`, … | Especial 1 y especial 2 |
| `zombi.png` | Enemigo lento |
| `robot.png` | Enemigo rápido |

En total son **14 imágenes**: 3 por héroe y 1 por enemigo. Se piden por separado porque una sola imagen con 10 filas sale peor: los fotogramas quedan pequeños y se mezclan.

**Cómo pedirlas:**
1. Abre una conversación nueva por personaje y adjunta sus referencias:
   - Su ficha de `referencias/seleccion-de-personaje.jpg` (recorta solo su panel).
   - La portada `referencias/portada-aipocalypse.jpg`.
   - Opcional: `referencias/nemty-hoja-sprites-ejemplo.png` como ejemplo de formato (no de estilo).
2. Pega el **bloque común** (sección 2) seguido del bloque de la imagen que toque (sección 3 o 4).
3. Pide primero la imagen 1 (movimiento). Cuando te guste, pide la 2 y la 3 **en la misma conversación**, con la frase: *"Same character, same scale and style as the previous sheet."*
4. Guarda cada imagen con el nombre exacto de la tabla en `referencias/hojas/` y ejecuta `npm run assets`. Si una fila sale con un número de fotogramas distinto, el juego lo acepta y lo avisa en la consola. Si no encuentra las filas, el error dice cuántas vio.

**Calidad:** pide la máxima resolución disponible (2K o 4K) y formato apaisado 16:9. El juego reduce cada personaje a unos 50–60 px de alto en un lienzo de 960×540, así que cuanto más grande y limpio salga, mejor queda la reducción.

Los bloques para pegar están en inglés porque Nano Banana sigue mejor las instrucciones técnicas en inglés. Las explicaciones están en español.

## 2. Bloque común (pegar siempre al principio)

```text
Create a 2D game SPRITE SHEET for an original top-down co-op action game called "Aipocalypse".
Reimagine the attached character (keep their identity: face, hair, beard, outfit, colors and weapon)
in a hand-painted illustrated style inspired by the game Hades: bold dark ink outlines, painterly
flat color shapes with strong cel shading, dramatic high contrast, vivid rim light, slightly
exaggerated heroic proportions, crisp readable silhouettes. Original character, not a character from Hades.

STRICT LAYOUT RULES (the sheet is cut automatically by a script):
- Camera: 3/4 top-down view, slightly elevated (about 30 degrees), like an isometric action game.
- The character always FACES RIGHT. Full body visible in every frame, feet on the same ground line.
- Same character size and scale in every frame and every row.
- Rows from top to bottom in EXACTLY the order listed below; frames in each row from left to right,
  evenly spaced, with exactly the number of frames requested.
- Leave clear empty space between frames (at least 1/4 of the character's width) and between rows
  (at least 1/3 of the character's height). Frames must never touch or overlap each other or the image border.
- Background: ONE solid flat pure magenta color (#FF00FF) filling the whole image. No gradient,
  no checkerboard, no floor, no cast shadow, no scenery.
- Do NOT use magenta or hot pink anywhere on the character or the effects.
- No text, no labels, no numbers, no frame borders, no grid lines.
- Visual effects (sparks, energy, dust, motion trails) are welcome but must stay close to the character,
  inside that frame's space.
- The FIRST frame of the FIRST row is the neutral standing pose holding the weapon.
- Landscape 16:9, highest resolution available.
```

## 3. Bloques por héroe

En cada héroe hay tres bloques, uno por imagen. Pega el que toque después del bloque común.

### Nemty: tanque con martillo y dron
Fuerza 9, velocidad 3, vida 9. Es el más grande y pesado: sus movimientos son lentos y contundentes.

**Imagen 1: `nemty-1-movimiento.png`**
```text
CHARACTER: Nemty, a heavy tank hero. Bulky gunmetal power armor with glowing cyan accents, short dark
hair, beard, glasses. Wields a huge hydraulic sledgehammer with a glowing cyan energy core. A small
hovering support drone with a cyan light floats near his shoulder in every frame. Slow, heavy, powerful.

ROWS (5):
1. IDLE — 8 frames: breathing loop, hammer resting on the ground, drone bobbing.
2. WALK — 8 frames: heavy stomping walk cycle carrying the hammer.
3. ROLL — 6 frames: heavy dodge: crouch, shoulder dive forward, roll on the armor, get back up.
4. HURT — 3 frames: recoils backwards from a hit, then recovers.
5. DOWNED — 4 frames: drops to one knee, collapses; the last frame is lying wounded on the ground.
```

**Imagen 2: `nemty-2-ataques.png`**
```text
Same character, same scale and style as the previous sheet.
ROWS (3):
1. ATTACK 1 — 6 frames: first combo hit, horizontal hammer sweep. Frames 1-2 windup, 3-4 impact, 5-6 recovery.
2. ATTACK 2 — 6 frames: second combo hit, overhead hammer slam into the ground. Frames 1-2 windup, 3-4 impact, 5-6 recovery.
3. HEAVY — 8 frames: charged heavy blow. Frames 1-4 raising and charging the hammer with cyan energy,
   5-6 devastating slam with a burst of energy, 7-8 recovery.
```

**Imagen 3: `nemty-3-especiales.png`**
```text
Same character, same scale and style as the previous sheets.
ROWS (2):
1. SPECIAL 1 "Hydraulic Smash" — 8 frames: leaps slightly and smashes the hammer down, creating a
   circular shockwave ring on the ground around him. Frames 1-3 windup, 4-6 impact and ring, 7-8 recovery.
2. SPECIAL 2 "Drone Overcharge" — 8 frames: the drone fires a cyan laser beam into the hammer, the hammer
   glows brightly, he slams it and fan-shaped energy waves travel forward along the ground.
   Frames 1-3 laser charging, 4-6 slam and waves, 7-8 recovery.
```

### Pippo: velocista con dos dagas
Fuerza 5, velocidad 9, vida 4. Es el más ágil y ligero: sus movimientos son rápidos, bajos y acrobáticos.

**Imagen 1: `pippo-1-movimiento.png`**
```text
CHARACTER: Pippo, a fast rogue speedster. Dark blue hooded cloak, light leather armor, beard,
an arm-mounted detector gadget on his forearm that glows softly. Dual-wields two curved daggers with
glowing cyan edges. Slim, quick, acrobatic.

ROWS (5):
1. IDLE — 8 frames: light bouncing combat stance, daggers ready, cloak moving.
2. WALK — 8 frames: fast light running cycle, cloak flowing.
3. ROLL — 6 frames: quick acrobatic forward roll, low to the ground.
4. HURT — 3 frames: recoils backwards from a hit, then recovers.
5. DOWNED — 4 frames: stumbles and collapses; the last frame is lying wounded on the ground.
```

**Imagen 2: `pippo-2-ataques.png`**
```text
Same character, same scale and style as the previous sheet.
ROWS (3):
1. ATTACK 1 — 6 frames: fast forward slash with the right dagger. Frames 1-2 windup, 3-4 slash, 5-6 recovery.
2. ATTACK 2 — 6 frames: crossed double slash with both daggers. Frames 1-2 windup, 3-4 slash, 5-6 recovery.
3. HEAVY — 8 frames: lunging double stab with a dash forward. Frames 1-4 crouch and charge,
   5-6 lunge and stab with a motion trail, 7-8 recovery.
```

**Imagen 3: `pippo-3-especiales.png`**
```text
Same character, same scale and style as the previous sheets.
ROWS (2):
1. SPECIAL 1 "Cyclone Run" — 8 frames: runs in a tight circle slashing everything around him, with
   circular motion trails and afterimages; ends with an outward burst that pushes enemies away.
2. SPECIAL 2 "Blade Storm" — 8 frames: jumps high and throws glowing magic blades in all directions
   from mid-air, then lands. Frames 1-2 jump, 3-6 throwing blades in the air, 7-8 landing.
```

### Codecs: artista marcial con teclado
Fuerza 6, velocidad 6, vida 6. Es equilibrado y el que más veces puede rodar: sus movimientos son precisos, de artes marciales.

**Imagen 1: `codecs-1-movimiento.png`**
```text
CHARACTER: Codecs, a martial artist. Dark martial-arts gi, light boots, beard. His weapons are
gauntlets / gloves with mechanical keyboard keys that glow cyan. A small hovering orb-like drone with
cyan light floats near him in every frame. Balanced, precise, disciplined.

ROWS (5):
1. IDLE — 8 frames: martial arts guard stance, calm breathing, drone bobbing.
2. WALK — 8 frames: light, controlled walking cycle in guard.
3. ROLL — 6 frames: fast agile forward roll (he is the best dodger), quick recovery.
4. HURT — 3 frames: recoils backwards from a hit, then recovers.
5. DOWNED — 4 frames: falls to his knees and collapses; the last frame is lying wounded on the ground.
```

**Imagen 2: `codecs-2-ataques.png`**
```text
Same character, same scale and style as the previous sheet.
ROWS (3):
1. ATTACK 1 — 6 frames: straight punch with the keyboard gauntlet, keys flashing. Frames 1-2 windup, 3-4 impact, 5-6 recovery.
2. ATTACK 2 — 6 frames: spinning roundhouse kick. Frames 1-2 windup, 3-4 impact, 5-6 recovery.
3. HEAVY — 8 frames: charged palm strike: both gauntlets glow, energy gathers, a powerful double-palm
   blast forward. Frames 1-4 charge, 5-6 blast, 7-8 recovery.
```

**Imagen 3: `codecs-3-especiales.png`**
```text
Same character, same scale and style as the previous sheets.
ROWS (2):
1. SPECIAL 1 "Pull and Pillar" — 8 frames: extends one hand projecting a cone of cyan energy that pulls
   enemies in (frames 1-4), then punches the ground creating a circular pillar of energy around him (frames 5-8).
2. SPECIAL 2 "Lotus Meditation" — 8 frames: sits down into a floating lotus pose (frames 1-2), meditates
   inside a glowing healing aura with floating keyboard glyphs (frames 3-6, loopable), then stands up
   powered-up, slightly larger and glowing (frames 7-8).
```

### Mordaz: guerrero con hacha y escudo
Fuerza 9, velocidad 3, vida 6. Es un bárbaro pesado, con hacha y escudo.

**Imagen 1: `mordaz-1-movimiento.png`**
```text
CHARACTER: Mordaz, a heavy warrior. Fur-lined leather coat and armor, hair in a topknot, beard.
Wields a large battle axe in one hand and a round shield with a glowing cyan hexagonal energy pattern
in the other. Strong, brutal, determined.

ROWS (5):
1. IDLE — 8 frames: battle stance behind the shield, axe ready, breathing.
2. WALK — 8 frames: heavy, steady walking cycle with shield forward.
3. ROLL — 6 frames: shoulder roll forward, shield tucked, quick get-up.
4. HURT — 3 frames: blocked recoil backwards, then recovers.
5. DOWNED — 4 frames: falls to one knee, collapses; the last frame is lying wounded on the ground.
```

**Imagen 2: `mordaz-2-ataques.png`**
```text
Same character, same scale and style as the previous sheet.
ROWS (3):
1. ATTACK 1 — 6 frames: diagonal axe chop. Frames 1-2 windup, 3-4 impact, 5-6 recovery.
2. ATTACK 2 — 6 frames: shield bash forward. Frames 1-2 windup, 3-4 impact, 5-6 recovery.
3. HEAVY — 8 frames: huge overhead two-handed axe cleave. Frames 1-4 raising the axe high,
   5-6 cleave into the ground with debris, 7-8 recovery.
```

**Imagen 3: `mordaz-3-especiales.png`**
```text
Same character, same scale and style as the previous sheets.
ROWS (2):
1. SPECIAL 1 "Shield Charge" — 8 frames: charges forward behind the glowing shield (frames 1-4),
   then finishes with a powerful axe swing (frames 5-8).
2. SPECIAL 2 "Whirlwind" — 8 frames: slings the shield onto his back and spins with the axe extended
   in a whirlwind, faster and faster, with circular motion trails (loopable spin frames).
```

## 4. Bloques de enemigos

Se usa el mismo bloque común, cambiando su primera línea por *"Create a 2D game SPRITE SHEET of an ENEMY…"*. La última regla del bloque cambia por: *"The FIRST frame of the FIRST row is a neutral standing pose"*.

**`zombi.png` (enemigo lento, llega en grandes hordas)**
```text
ENEMY: a slow shambling zombie. Rotting grey-green skin, torn dirty clothes, glowing red eyes, hunched.
It must be smaller and less detailed than the heroes and read clearly in large crowds.

ROWS (4):
1. WALK — 8 frames: slow shambling walk with arms reaching forward.
2. ATTACK — 6 frames: lunging claw/bite attack.
3. HURT — 3 frames: jerks backwards when hit.
4. DEATH — 6 frames: collapses; the last frame is a body on the ground.
```

**`robot.png` (enemigo rápido, 1 por cada 4 zombis)**
```text
ENEMY: a fast hostile android. Lean skeletal metal body, exposed cables, single glowing red visor.
It must be smaller than the heroes, agile and menacing.

ROWS (4):
1. WALK — 8 frames: fast aggressive running cycle.
2. ATTACK — 6 frames: quick slashing strike with blade-like arms.
3. HURT — 3 frames: recoils with sparks when hit.
4. DEATH — 6 frames: breaks apart in sparks; the last frame is scrap on the ground.
```

## 5. Qué usa ya el juego y qué queda para más adelante

| Fila | Uso en el juego |
|---|---|
| Reposo, andar, golpe 1, golpe 2, golpe fuerte | Ya se usan. Los fotogramas de los golpes se reparten entre preparación, impacto y recuperación, así que el impacto dibujado coincide con el golpe real. |
| Rodar, recibir daño, caer | Ya se usan si existen. Si faltan, el juego gira o tiñe el sprite de reposo. |
| Especial 1 y 2 | Se guardan, pero las habilidades especiales llegan en la fase 2b. |
| Enemigos: andar y recibir daño | Ya se usan. |
| Enemigos: atacar y morir | Se guardan para más adelante. Ahora el daño es por contacto y la muerte se dibuja con partículas. |

**Avisos**
- **Licencias:** son imágenes generadas con IA a partir de nuestras referencias. Antes de publicar el juego comercialmente, conviene revisar los términos de uso de la herramienta.
- **Estilo:** "al estilo de Hades" se refiere al estilo artístico. No hay que copiar personajes ni elementos concretos de ese juego.
- **Volteo:** el juego dibuja a los personajes volteados cuando miran a la izquierda, así que lo que lleven en una mano (por ejemplo, el escudo de Mordaz) cambia de mano al girarse. Es lo habitual en este tipo de juegos.
