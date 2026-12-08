# Aipocalypse — Documento de diseño

**Versión:** 0.3 · 8 de diciembre de 2026
**Fase actual:** 1. Concepto, casi cerrada

**Leyenda**
- ✅ Decidido por el equipo.
- 🟡 Propuesta por defecto. Se usa mientras nadie diga lo contrario.
- ❓ Pendiente.

**Nombres oficiales de los personajes:** Nemty, Pippo, Codecs y Mordaz (✅ el equipo confirmó "Codecs", no "Codex", el 8 de diciembre de 2026). En las notas de voz pueden aparecer como "Empty", "Pipo" o "Dan"; siempre se refieren a estos cuatro.

---

## 1. Resumen

- Juego cooperativo online de 1 a 4 jugadores, en navegador y pensado primero para móvil.
- Los héroes defienden una zona central controlada de una pequeña ciudad en ruinas.
- Resisten 10 rondas de hordas de zombis y robots que llegan por los cuatro puntos cardinales y, a veces, por las diagonales.
- Entre rondas compran equipo con el oro que han recogido.
- Cada 3 rondas suben de nivel.
- La ronda 10 es una gran oleada final.
- El juego premia jugar juntos: cada personaje presente da una bonificación a todo el grupo.
- Referencia visual: Children of Morta.

## 2. Estructura de la partida

- ✅ Hay 10 rondas.
- ✅ La ronda *n* dura 30 + 10·(n−1) segundos. La ronda 1 dura 30 s y la 10 dura 120 s, en total 12,5 minutos de combate.
- ✅ En cada ronda aparecen los enemigos de todas las rondas anteriores más los propios. Cada ronda aumenta la cantidad y la fuerza de los enemigos.
- ✅ Hay tienda entre rondas.
- ✅ La ronda 10 es una gran oleada final.
- 🟡 La ronda termina por tiempo y los enemigos vivos pasan a la siguiente.
- 🟡 La tienda dura 20 s o hasta que todos marcan que están listos.
- 🟡 Escalado de dificultad:
  - +30 % de enemigos por ronda.
  - +10 % de vida y daño por ronda.
  - Escala también con el número de jugadores.
  - Tope de 120 enemigos vivos a la vez, por rendimiento en móvil.
- 🟡 Derrota: todos los jugadores están caídos.
- 🟡 Caídas y reanimación:
  - Un jugador caído se desangra en 15 s.
  - Para levantarlo, un compañero mantiene pulsado 2 s a su lado.
  - Jugando solo, hay una autorresurrección por partida.
- 🟡 No hay fuego amigo.
- 🟡 No se puede repetir personaje dentro de una misma sala.
- 🟡 La oleada final no tiene jefe: es una masa grande de enemigos y la ronda termina por tiempo.

## 3. Progresión por niveles

| Momento | Qué se gana |
|---|---|
| ✅ Al terminar la ronda 3 | Se desbloquea el **especial 1**. 🟡 Se puede usar desde la ronda 4. |
| ✅ Al terminar la ronda 6 | Se desbloquea el **especial 2**. |
| ✅ Al terminar la ronda 9 | Cada jugador elige una opción: **una carga más de especial**, o **más estadísticas y resistencias**. |

- 🟡 Cada subida de nivel también mejora un poco las estadísticas.
- 🟡 Los especiales funcionan con **cargas**. Cada carga se llena con **energía**, que se gana al golpear y poco a poco con el tiempo.
- 🟡 Al principio hay 1 carga. La opción de la ronda 9 permite tener 2.

## 4. Bonificaciones de grupo (cooperación)

Cada personaje presente en la partida da su bonificación a todos los jugadores:

| Personaje presente | Bonificación para todos |
|---|---|
| ✅ Nemty | +1 de vida (en la escala de 10), unos +10 HP |
| ✅ Pippo | +20 % de oro |
| ✅ Codecs | La energía se recupera más rápido (🟡 +25 %) |
| ✅ Mordaz | Se curan mejor al final de cada ronda (🟡 +15 % de vida extra) |

❓ ¿Hay además un bono extra cuando están los cuatro juntos?

## 5. Mapa y cámara

- ✅ El mapa es un cuadrado de 60×60 casillas y cada personaje ocupa 1×1 (fase 2a.4; antes eran 3×3 pantallas de 480×270). Los bloques se reparten al azar en cada partida, siempre con el centro y las avenidas de entrada despejados.
- ✅ Los jugadores empiezan y se quedan en una zona central controlada.
- ✅ Los obstáculos son simples: barras y bloques, como el blocking de una ciudad.
- ✅ Los enemigos entran por el norte, el sur, el este y el oeste, y a veces por las diagonales.
- ✅ Hay cofres y objetos repartidos por el mapa (los usa el detector de Pippo).
- 🟡 Vista cenital de 3/4, como Children of Morta, no un rombo isométrico. Se ordena la profundidad por la Y.
- 🟡 La cámara de cada jugador sigue a su personaje.
- 🟡 Aparecen de 2 a 4 cofres por ronda.
- 🟡 Las diagonales se abren cada 2 rondas y en la ronda final.

## 6. Recursos y sistemas

| Recurso | Para qué sirve | Estado |
|---|---|---|
| HP | Vida | ✅ |
| Estamina | Cada golpe básico gasta una unidad. Se recupera con el tiempo. | ✅ |
| Armadura | Absorbe daño antes que la vida. La reparan los drones y se recupera entre rondas. | 🟡 |
| Energía | Llena las cargas de los especiales. Se gana al golpear y con el tiempo. Codecs la regala al meditar. | 🟡 |
| Oro | Es individual. Se obtiene de enemigos y cofres y se gasta en la tienda. | 🟡 |

**Estados alterados**
- ✅ Sangrado: lo causa el enemigo de velocidad media y también los drones.
- ✅ Veneno: lo causa el enemigo lento. Los drones lo quitan.
- ✅ Parálisis: la causa Nemty.
- ✅ Empuje: lo causan Pippo y Mordaz.
- ✅ Atracción: la causa Codecs.
- ✅ Mejoras de armadura y estadísticas.
- ✅ Invulnerabilidad.

🟡 Sangrado: 3 de daño por segundo durante 4 s. Veneno: 2 de daño por segundo durante 6 s. Se ajustan en el panel.

## 7. Acciones comunes

- Golpe básico 1 y golpe básico 2, en combo, limitados por la estamina.
- Golpe fuerte.
- Rodar para esquivar.
- Habilidades especiales.
- Levantar a un compañero.

**Reglas de colisión**
- ✅ Cada personaje tiene una caja en los pies para chocar con el escenario y otra caja para recibir golpes.
- ✅ La caja de ataque es la de recibir golpes con un 50 % más de alcance. 🟡 Ese alcance se aplica hacia donde mira el personaje.
- ✅ Los enemigos hacen daño al tocar la caja del héroe.

🟡 El golpe fuerte gasta 2 de estamina. Rodar no gasta estamina: tiene un tiempo de espera propio. Codecs puede rodar más veces gracias a sus botas.

## 8. Personajes

| | Fuerza | Velocidad | HP | Golpes seguidos (estamina) |
|---|---|---|---|---|
| Nemty | 9 | 3 | 9 | ✅ 3 |
| Pippo | 5 | 9 | 4 | ✅ 5 |
| Codecs | 6 | 6 | 6 | ✅ 4 |
| Mordaz | 9 | 3 | 6 | ✅ 3, se recarga más rápido que la de Nemty |

🟡 Equivalencia en números: la fuerza es el daño, la velocidad va de 60 a 140 px/s y la vida va de 60 a 140 HP.

### Nemty: tanque con martillo y dron
- **Especial 1:** martillazo en área circular.
- **Especial 2:** el dron dispara un láser sobre el martillo y lo potencia. El golpe lanza ondas en abanico por el suelo que paralizan a los enemigos.
- **Equipo:**
  - 🟡 Martillo, niveles 1 a 3.
  - 🟡 Armadura pesada, niveles 1 a 3.
  - Drones de apoyo.
- **Prohibido:** calzado ligero para correr.

### Pippo: velocista con dos dagas
- **Especial 1:** corre en círculo, golpea a todos los enemigos que hay dentro y los empuja hacia fuera.
- **Especial 2:** salta y lanza cuchillas mágicas en todas direcciones. Además, gana más oro durante 60 s.
- **Equipo:**
  - Detector en el brazo, mejorable:
    - Señala cofres y objetos cercanos.
    - Cada mejora aumenta el alcance.
    - Da pasivas de recolección de oro.
    - 🟡 Muestra un minimapa.
  - 🟡 Dagas, niveles 1 a 3.
  - 🟡 Armadura ligera, niveles 1 a 3.
- **Prohibido:** armadura pesada.

### Codecs: artista marcial con teclado
- **Especial 1:** un cono atrae a los enemigos hacia un punto. Después lanza un golpe en área cilíndrica, que en 2D es un círculo.
- **Especial 2:** medita en posición de loto durante 10 s:
  - Es invulnerable mientras medita.
  - Con su mantra cura y da energía a sus compañeros.
  - También les da armadura durante 30 s.
  - Al levantarse gana una mejora propia de 30 s: un 10 % más de tamaño, fuerza y velocidad a 9 y más vida.
- **Equipo:**
  - Arma: empuñaduras o guantes con teclado.
  - Protección: botas, que dan velocidad y permiten esquivar más veces o más rápido.
  - Drones de apoyo.
- **Prohibido:** armadura pesada.

### Mordaz: guerrero con hacha y escudo
- **Especial 1:** carga con el escudo y remata con un hachazo.
- **Especial 2:** se cuelga el escudo a la espalda y gira con el hacha durante 5 s:
  - Cada vez gira más rápido.
  - Hace mucho daño a su alrededor.
  - Es invulnerable mientras gira.
- **Equipo:**
  - Hacha, niveles 1 a 3.
  - Escudo, niveles 1 a 3.
- **Pasivas:**
  - Se cura más entre rondas.
  - Puede sacrificar vida a cambio de más daño o de más estamina para atacar más seguido.

## 9. Drones de apoyo (Nemty y Codecs)

Efectos posibles:
- Vida con el tiempo.
- Daño pasivo.
- Causar sangrado.
- Quitar el veneno.
- Reparar la armadura.
- Ayudar a los compañeros.

🟡 Se lleva un dron a la vez y se mejora del nivel 1 al 3.

## 10. Tienda

- ✅ Todos los objetos van del nivel 1 al 3.
- ✅ Cada personaje solo compra los objetos de su línea y hay objetos prohibidos para algunos.
- ✅ Efectos posibles: daño, absorción de daño, vida y velocidad.
- 🟡 Precios crecientes. Los valores se ajustan en el panel.

## 11. Enemigos

Para el prototipo se prueban **2 tipos**:

| | Lento | Medio |
|---|---|---|
| Velocidad | ✅ Lenta (🟡 30 px/s) | ✅ Media (🟡 55 px/s) |
| Cómo llegan | ✅ Siempre en grandes grupos | ✅ 1 por cada 4 lentos |
| Efecto al golpear | ✅ Veneno, con probabilidad 1/8 | ✅ Sangrado, con probabilidad 1/5 |
| Vida | 🟡 Alta | 🟡 Media |

- ✅ Hacen daño por contacto con la caja del héroe.
- 🟡 En el blocking son bloques de colores. Qué tipo es zombi y cuál robot se decide en la fase de arte.
- 🟡 Daño por contacto: un golpe cada 0,8 s por enemigo. El héroe tiene 0,4 s de invulnerabilidad tras recibir un golpe.

## 12. Preguntas abiertas

1. ¿Hay un bono extra cuando están los cuatro personajes juntos?
2. ¿El oro es individual (propuesta) o compartido?
3. ¿Cuál de los dos enemigos es zombi y cuál es robot?
4. ¿Qué escenarios habrá y si cada personaje tiene uno, como en sus fichas?
5. ¿En qué repositorio se monta el proyecto? Se crea como experimento número 2 de videojuegos con tecnologías visuales; falta decidir dónde.

## 13. Plan por fases

0. **Preparación:**
   - Repositorio con Vite y Phaser 4.
   - Publicación automática en GitHub Pages.
   - `docs/DECISIONES.md`.
1. **Concepto:** este documento, con las preguntas resueltas.
2. **Blocking**, todo con formas de colores y cajas de debug:
   - **2a:** movimiento, estamina y combo, golpe fuerte, rodar, daño por contacto, los dos enemigos con persecución por campo de flujo, entradas por las direcciones, las 10 rondas, sangrado y veneno, caídas, reanimación, bonificaciones de grupo y panel de ajustes en vivo.
   - **2b:** especiales con zonas visibles en forma de círculo, cono, abanico y anillo, cargas y energía, niveles y elección de la ronda 9, y resto de estados alterados.
   - **2c:** oro, cofres, tienda, objetos, drones y detector.
   - Controles táctiles, de teclado y de mando, con hasta 4 jugadores en local para probar.
3. **Red:**
   - WebRTC P2P en el que el anfitrión simula a los enemigos.
   - Salas con código.
   - Entrada a mitad de partida al empezar la ronda siguiente.
4. **Arte:** sprites de 40 a 48 px con normales, luces dinámicas y efectos.
5. **Pulido:**
   - Menús.
   - Selección de personaje con marco.
   - Sonido.
   - Sensación de los golpes.
   - Rendimiento en móvil.
6. **Publicación:** enlace jugable.

## 14. Riesgos y limitaciones

- **Equilibrio:**
  - La meditación de Codecs es muy fuerte: 10 s de invulnerabilidad, curación del equipo y una mejora propia.
  - Mordaz tiene peores estadísticas que Nemty; la recarga rápida de su estamina lo compensa en parte.
  - Pippo no tiene ninguna habilidad defensiva.
  - Todo se podrá ajustar en el panel.
- **Rendimiento:** muchos enemigos más los efectos de área en móvil. Hay que mantener el tope de enemigos y reutilizar objetos en lugar de crearlos y destruirlos.
- **Red P2P:**
  - Necesita un servicio de emparejamiento gratuito, como Trystero o PeerJS.
  - Entre el 10 % y el 20 % de las redes requieren un servidor TURN.
  - Si el anfitrión se va, la partida termina.
- **Arte:**
  - La hoja actual tiene fotogramas irregulares de unos 320 px y solo mira a un lado.
  - Hay que rehacerla a 40-48 px con varias direcciones y mapas de normales.
  - Faltan las animaciones de rodar, revivir, recibir daño, morir y meditar.
- **Imagen de personas reales:** hace falta el consentimiento de las personas retratadas antes de publicar o de enviar sus caras a servicios de IA de terceros, como SpriteCook. Ese servicio envía las imágenes a OpenAI, Google y xAI, y sus términos no dejan claro si las usa para mejorar o entrenar modelos.
