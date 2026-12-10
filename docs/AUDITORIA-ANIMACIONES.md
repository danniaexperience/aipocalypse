# Auditoría de animaciones (10 de diciembre de 2026)

Estado de las hojas de animación de Aipocalypse tras la fase 2a.10 (repositorio `https://github.com/danniaexperience/aipocalypse`, rama `main`). Sirve de encargo para el agente que genere las hojas que faltan. Las reglas de formato y los prompts para pegar están en `docs/prompts-nano-banana.md`; este documento dice **qué hay, qué falta y dónde va cada archivo**.

## 1. Dónde está cada cosa

| Ruta | Qué contiene | ¿Se toca? |
|---|---|---|
| `referencias/hoja-<personaje>.jpg` | Hojas maestras antiguas (identidad del personaje: cara, ropa, arma). `hoja-enemigos.jpg` tiene el zombi y el robot. | No. Solo se adjuntan como referencia. |
| `referencias/seleccion.jpg`, `referencias/portada.jpg` | Imagen de selección de personaje y portada (referencia de estilo). | No. |
| **`referencias/animaciones/`** | **Hojas de animación nuevas. Aquí van todas las que se generen.** | **Sí: solo se añaden archivos.** |
| `referencias/pasivas/` | Muestras de las mejoras (pasivas). No se recortan como animación. | Solo si se pide una muestra de pasivas. |
| `referencias/atlas/<personaje>-atlas.png` | Índice visual de todas las hojas de un personaje (`npm run atlas:ref -- <personaje>`). El juego no lo usa. | Se regenera con el comando, no a mano. |
| `referencias/texturas/` | Texturas del escenario (aún no existe; el script todavía no las lee). | Fase posterior. |
| `public/assets/sprites/` y `src/render/atlas.gen.ts` | Atlas que usa el juego. Los genera `npm run assets`. | **Nunca a mano.** |
| `scripts/build-assets.mjs`, `scripts/sheet-cutter.mjs` | Recortan las hojas y montan los atlas. | No. |
| `docs/prompts-nano-banana.md` | Reglas del formato y bloques de prompt (común, por personaje y por animación). | Solo lectura. |
| `docs/DECISIONES.md` | Registro de cada fase, con la revisión de cada hoja. | Solo lectura. |

## 2. Nombres de archivo

```text
<personaje>-<animación>[-<variante>][-1|-2].png
```

- **Personaje:** `nemty`, `pippo`, `codecs`, `mordaz`, `zombi`, `robot`.
- **Animación de héroe:** `reposo` (8 fotogramas), `andar` (8), `golpe1` (6), `golpe2` (6), `fuerte` (8), `esquiva` (6), `dano` (3), `extras` (4 filas de 6, 4, 6 y 6; todas mirando abajo-derecha).
- **Animación de enemigo:** `reposo` (6), `andar` (8), `ataque` (6), `habilidad` (6), `dano` (3), `extras` (2 filas de 8 y 6; todas mirando abajo-derecha).
- **Mitades:** una hoja 4K lleva las 5 filas en una imagen sin sufijo. Una hoja 2K se parte en dos: `-1` con las filas 1–3 (abajo, abajo-derecha, derecha) y `-2` con las filas 4–5 (arriba-derecha, arriba). **Las dos mitades tienen que existir**; con una sola, el juego sigue usando la hoja antigua.
- **Variantes** (pasivas u otras tomas): sufijo entre la animación y la mitad, por ejemplo `pippo-golpe1-fuego-1.png` o `pippo-esquiva-larga-2.png`. El juego todavía no las carga, pero salen en el atlas de referencia.
- **Formato:** PNG con fondo magenta liso `#FF00FF` o transparente de verdad. Si hay dos archivos con el mismo nombre, gana el `.png` sobre el `.webp` y el `.webp` sobre el `.jpg`.
- **Una toma nueva de una hoja que ya existe** se guarda como variante (`-b`, `-c`) y no sustituye a la anterior hasta que el director la apruebe.

## 3. Inventario

✅ completa (las dos mitades) · ½ falta una mitad · ❌ no existe · — no aplica

### Héroes

| Animación | Nemty | Pippo | Codecs | Mordaz |
|---|---|---|---|---|
| reposo | ✅ | ❌ | ❌ | ❌ |
| andar | ✅ | ½ falta `pippo-andar-2` | ❌ | ❌ |
| golpe1 | ✅ | ½ falta `pippo-golpe1-1` | ❌ | ❌ |
| golpe2 | ✅ | ❌ (solo existe la variante de fuego) | ❌ | ❌ |
| fuerte | ✅ | ✅ (con defecto, ver abajo) | ❌ | ❌ |
| esquiva | ✅ | ✅ | ❌ | ❌ (en Mordaz es una carga con escudo) |
| dano | ❌ | ✅ | ❌ | ❌ |
| extras | ❌ | ✅ (`pippo-extras.webp`, una sola imagen) | ❌ | ❌ |

**Pasivas de Pippo que ya existen** (no las carga el juego):

| Pasiva | Qué hace | Archivos |
|---|---|---|
| Fuego | Evoluciona el ataque básico: las dagas arden | `pippo-golpe1-fuego` ✅, `pippo-golpe2-fuego` ✅ |
| Rayo | Evoluciona el rodar: deja rayos al esquivar | `pippo-esquiva-rayo` ✅ |
| Rodar extendido | Rodar más largo: salto en plancha y voltereta | `pippo-esquiva-larga` ✅ |

Otra toma: `pippo-fuerte-b` ½ (ráfaga de cuchilladas; falta `pippo-fuerte-b-2`; el director no ha dicho si se usa).

**Muestras de pasivas:** `referencias/pasivas/nemty-esquiva-pasivas.png` y `referencias/pasivas/pippo-pasivas.webp`.

**Pasivas de los demás personajes:** no están definidas en este documento. No las generes sin que el director diga qué hace cada una.

### Enemigos

| Animación | Zombi | Robot |
|---|---|---|
| reposo, andar, ataque, habilidad, dano, extras | ❌ | ❌ |

Hoy los enemigos usan su vista lateral de `hoja-enemigos.jpg`.

### Qué usa hoy el juego

- **Dibuja:** reposo, andar, golpe1, golpe2, fuerte y esquiva.
- **Recorta pero no dibuja:** `dano`. El juego hace un destello blanco.
- **No carga:** `extras` ni ninguna variante.
- Una animación sin hoja nueva completa se ve de perfil con la hoja antigua.

## 4. Defectos conocidos en hojas existentes

Se pueden volver a pedir como toma `-b`:

- **`pippo-fuerte-2`:** las filas 4 y 5 son casi iguales. Las dos salen de 3/4 de espaldas, y la 5 debería ser de espaldas pura.
- **`pippo-golpe1-fuego-1`, `pippo-golpe2-fuego-1` y `pippo-esquiva-rayo-1`:** la fila 1 no es de frente, sino que repite la vista 3/4 de la fila 2.
- **`pippo-esquiva-rayo-1`:** en la fila 3, los fotogramas 3 y 4 pierden los rayos.
- **`pippo-golpe1-2` y `pippo-golpe1-fuego-2`:** en la fila 4, el fotograma 1 mira de frente.

## 5. Qué generar, por orden de prioridad

1. **Completar Pippo:**
   - `pippo-reposo-1` y `-2`
   - `pippo-andar-2`
   - `pippo-golpe1-1`, con las dagas cian, igual que `pippo-golpe1-2`
   - `pippo-golpe2-1` y `-2`, con las dagas cian
2. **Completar Nemty:**
   - `nemty-dano-1` y `-2`
   - `nemty-extras`
3. **Codecs y Mordaz**, en la tanda que indica `docs/prompts-nano-banana.md`:
   1. reposo y andar
   2. golpe1, golpe2, fuerte y esquiva
   3. dano y extras
4. **Zombi y robot**, en el mismo orden: reposo y andar, ataque y habilidad, y después dano y extras.
5. **Repetir las hojas con defectos de la sección 4,** si el director lo pide.

## 6. Cómo comprobar una hoja antes de darla por buena

1. **Revisa la hoja a ojo:**
   - Tiene 5 filas, en orden: abajo, abajo-derecha, derecha (perfil puro), arriba-derecha y arriba.
   - Cada fila tiene el número de fotogramas de la sección 2.
   - Nada se toca entre fotogramas ni con el borde.
   - El fondo es liso y no hay texto, estelas ni sombras.
   - Ninguna pieza de la ropa o del arma aparece o desaparece entre fotogramas.
2. **Ejecuta `npm run assets`:**
   - Cada hoja nueva debe salir en la consola como `<anim> (hoja nueva, en 2 partes): … × 5 direcciones`.
   - Si el script se para con «se esperaban N filas / N fotogramas», la hoja no vale: tiene filas o fotogramas de más o de menos, o dos fotogramas pegados.
     - Mueve la hoja fuera de `referencias/animaciones/` y pide otra.
     - Si no, el juego deja de compilar los atlas.
   - El aviso «falta la otra mitad» significa que falta el `-1` o el `-2` de la hoja.
   - Los avisos «hueco de solo N px» y «dos fotogramas se tocan» admiten la hoja, pero conviene revisarla.
   - El aviso «animación desconocida» es normal en `extras` y en las variantes: el juego todavía no las carga.
3. **Ejecuta `npm run atlas:ref -- <personaje>`** y revisa `referencias/atlas/<personaje>-atlas.png`:
   - La animación sale en su bloque, a la misma escala que las demás.
   - Ya no aparece el hueco de «Falta: …».
4. **Ejecuta `npm test`:** todos los tests deben pasar.
