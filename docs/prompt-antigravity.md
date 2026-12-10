# Prompts para pasar la generación de hojas a Antigravity

Este documento guarda dos prompts y el orden en que se usan:

1. **Prompt para Nano Banana:** se pega en la conversación donde se generaron las hojas de Nemty y Pippo. Le pide un resumen de lo aprendido.
2. **Prompt para Antigravity:** se pega al abrir en Antigravity el repositorio `https://github.com/danniaexperience/aipocalypse` (rama `main`), clonado o abierto desde la carpeta local.
3. **Resumen de Nano Banana:** se pega en Antigravity justo después del prompt anterior.

El estado de las hojas está en `docs/AUDITORIA-ANIMACIONES.md`.

## 1. Prompt para Nano Banana

```text
Vamos a pasar la generación de las hojas de animación de Aipocalypse a otro agente, que no ha visto esta
conversación. Escríbele un traspaso en español, en texto plano, con estas secciones:

1. FICHA DE CADA PERSONAJE que hayas dibujado (Nemty, Pippo y cualquier otro). Detalles que no pueden
   cambiar entre hojas: colores exactos de la ropa, arma (forma, color, brillo), accesorios (dron,
   núcleos, capucha…), proporciones y postura típica.
2. CORRECCIONES QUE FUNCIONARON: cada vez que una hoja salió mal y la arreglaste, qué fallaba y qué
   frase concreta lo arregló (por ejemplo, filas repetidas, vista de frente que salía de 3/4, piezas que
   aparecían y desaparecían, fotogramas pegados, fondo no liso).
3. ERRORES QUE SE REPITEN y cómo evitarlos desde el primer intento.
4. PROMPTS FINALES: copia literal, en inglés, del prompt completo que dio la mejor hoja de cada tipo
   (reposo, andar, golpe, golpe fuerte, esquiva, daño, extras, pasivas de fuego, rayo y rodar extendido).
5. PASIVAS: cómo se dibuja cada una para repetirla igual. En Pippo, el fuego evoluciona el ataque
   básico, el rayo evoluciona el rodar y el rodar extendido es un rodar más largo.

Sé concreto y no resumas las reglas generales del formato (5 filas, fondo magenta, etc.): el otro agente
ya las tiene. Lo que necesita es lo que solo sabe esta conversación.
```

## 2. Prompt para Antigravity

```text
Eres el agente de arte del repositorio Aipocalypse, un juego cooperativo 2.5D en Three.js. Tu trabajo
es GENERAR las hojas de animación que faltan y guardarlas en la carpeta correcta con el nombre
correcto. No programas: el código ya recorta las hojas y las mete en el juego.

REPOSITORIO: https://github.com/danniaexperience/aipocalypse, rama main. Si no lo tienes abierto,
clónalo y ejecuta `npm install`. Trabaja siempre sobre la última versión de main.

LEE PRIMERO, EN ESTE ORDEN:
1. CLAUDE.md: reglas del proyecto. Responde y documenta en español.
2. docs/AUDITORIA-ANIMACIONES.md: QUÉ HAY, QUÉ FALTA, DÓNDE VA Y CÓMO SE LLAMA. Es tu encargo.
3. docs/prompts-nano-banana.md: reglas del formato y los bloques de prompt en inglés. Para cada hoja,
   usa el bloque común (sección 5), el del personaje (sección 6) y el de la animación (sección 7).
4. docs/DECISIONES.md, fases 2a.5 a 2a.10: cómo se revisó cada hoja y qué defectos tuvieron.
5. referencias/atlas/pippo-atlas.png: todas las hojas de Pippo de un vistazo, como referencia de
   estilo y de escala.

REFERENCIAS QUE ADJUNTAR AL GENERAR CADA HOJA:
- La hoja maestra del personaje: referencias/hoja-<personaje>.jpg (los enemigos, en
  referencias/hoja-enemigos.jpg).
- Si el personaje ya tiene hojas nuevas en referencias/animaciones/, una de ellas como referencia de
  aspecto. Por ejemplo, pippo-esquiva-1.webp para Pippo. Así se mantienen el mismo traje, la misma
  arma y la misma escala.
- Para la segunda mitad de una animación (-2), su primera mitad (-1).

PASIVAS DE PIPPO (ya generadas; sirven de modelo para las de los demás cuando el director las defina):
- Fuego (pippo-golpe1-fuego, pippo-golpe2-fuego): evoluciona el ataque básico.
- Rayo (pippo-esquiva-rayo): evoluciona el rodar.
- Rodar extendido (pippo-esquiva-larga): un rodar más largo.
Una pasiva se guarda como variante de la animación que cambia: <personaje>-<animación>-<pasiva>-1/-2.
No inventes pasivas de otros personajes: genera solo las que el director te describa.

TAREA:
1. Genera las hojas de la sección 5 de la auditoría, en ese orden de prioridad.
2. Guarda cada una en referencias/animaciones/ con el nombre exacto de la auditoría, en PNG. Si generas
   a menos de 4K, parte cada animación en dos imágenes: -1 con las filas 1–3 y -2 con las filas 4–5.
3. Antes de guardar una hoja, revísala con la lista de la sección 6 de la auditoría. Si falla, vuelve a
   pedirla diciendo qué falla.
4. Al terminar cada personaje, ejecuta:
   npm run assets
   npm run atlas:ref -- <personaje>
   npm test
   Si `npm run assets` se para con un error de filas o fotogramas, saca la hoja culpable de
   referencias/animaciones/ a referencias/descartes/ (créala si no existe), vuelve a pedirla y
   vuelve a ejecutar los comandos.

LÍMITES:
- Solo AÑADES archivos en referencias/animaciones/ (y en referencias/descartes/ o
  referencias/pasivas/ si hace falta). No sobrescribas ni renombres ninguna hoja existente. Una toma
  nueva de una hoja que ya existe se guarda como variante: -b, -c…
- No edites nada de src/, scripts/, tests/, public/ ni docs/. Los archivos que regenera
  `npm run assets` (public/assets/ y src/render/atlas.gen.ts) y el atlas de referencia sí cambian:
  es lo esperado.
- No hagas commit ni push. Cada push a main publica el juego en GitHub Pages; el director y
  Claude Code revisan e integran.
- Si dudas de cómo es un personaje (por ejemplo, el arma de Codecs o el escudo de Mordaz), o de si
  una hoja vale, para y pregunta. No inventes diseño.

A CONTINUACIÓN TE PEGO UN TRASPASO DE LA CONVERSACIÓN DE NANO BANANA donde se hicieron las hojas de
Nemty y Pippo: fichas de personaje, correcciones que funcionaron y prompts finales. Úsalo para
acertar a la primera. Si contradice las reglas de docs/prompts-nano-banana.md, mandan las reglas del
repositorio.

AL TERMINAR, ENTRÉGAME UN INFORME CON:
- Una tabla con cada archivo creado: nombre, qué animación es y si pasó `npm run assets` sin avisos.
- Los avisos que dieron los comandos.
- Las hojas que descartaste y por qué.
- Lo que no pudiste generar o dejaste en duda.
```
