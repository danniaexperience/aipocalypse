# Prompt para Unreal Engine: Aipocalypse (lógica, rondas y multijugador)

Copia todo lo que hay debajo de la línea. Describe la jugabilidad, las reglas y la arquitectura, y deja fuera a propósito todo lo visual (sprites, texturas, animaciones, efectos). Los valores son los del prototipo web actual (`src/config/*.ts`) y del documento de diseño (`docs/diseno-del-juego.md`), a 8 de diciembre de 2026.

---

## Contexto

Vamos a montar en Unreal Engine 5 el prototipo jugable de **Aipocalypse**, un juego de acción cooperativo de supervivencia contra hordas, para **1 a 4 jugadores online**. Ya existe un prototipo web (Phaser) donde hemos validado las mecánicas básicas. Quiero que reconstruyas **la lógica, los sistemas y la arquitectura de red**. Toda la parte visual es aparte, así que:

- No crees ni busques arte, texturas, sprites, materiales elaborados, animaciones ni efectos.
- Usa geometría de bloqueo: cápsulas y cubos de colores, con texto o barras de depuración donde haga falta.
- Deja cada personaje y enemigo preparado para cambiar después su malla y sus animaciones sin tocar la lógica. La presentación debe escuchar eventos de la lógica, no al revés.

## 1. Concepto

- **Género:** acción cooperativa con vista cenital en 3/4 (cámara elevada, tipo *Children of Morta*). Combate cuerpo a cuerpo contra hordas grandes.
- **Plataforma:** pensado primero para móvil en horizontal; también teclado y ratón, y mando.
- **Objetivo:** los héroes defienden una zona central de una pequeña ciudad en ruinas durante **10 rondas** de hordas de zombis (lentos) y robots (rápidos), que entran por los cuatro puntos cardinales y a veces por las diagonales.
- **Cooperación:**
  - Cada personaje presente da una bonificación a todo el grupo.
  - Los caídos se levantan entre compañeros.
  - No hay fuego amigo.
- **Entre rondas:** tienda con el oro recogido.
- **Progresión:** cada 3 rondas se sube de nivel y se desbloquean habilidades.
- **Final:** la ronda 10 es una gran oleada final, sin jefe.

## 2. Unidades y escala

El diseño usa **unidades de diseño (u)**: el mundo mide **1440 × 810 u**, que son 3 × 3 "pantallas" de 480 × 270 u. Convierte con **1 u = 5 cm**:

- El mundo pasa a medir **72 × 40,5 m**.
- Una pantalla es la zona visible por la cámara (24 × 13,5 m).
- Las velocidades van en u/s; los tiempos, en segundos.

Guarda todos los números de esta especificación en **Data Assets o DataTables** (nada fijo en el código) y ofrece una forma de ajustarlos en vivo durante el juego (consola, menú de depuración o widget), con exportación a JSON.

## 3. Arquitectura (obligatoria)

1. **Servidor autoritativo.** La simulación (movimiento, combate, enemigos, rondas, oro) solo se calcula en el servidor. Los clientes envían su entrada y dibujan el estado replicado.
   - Fase actual: **listen server**, donde un jugador hace de anfitrión, con sesiones de Online Subsystem (EOS o Steam) y **salas con código** para unirse.
   - Más adelante: servidor dedicado.
2. **Lógica separada de la presentación.** Las reglas puras (rondas, escalado, daño, estamina, probabilidades, estados) van en clases o funciones sin dependencia de actores visuales, y se prueban con **Automation Tests**. Los actores solo aplican esas reglas.
3. **Reparto de responsabilidades:**
   - **GameMode:** fases de la partida, calendario de aparición, victoria y derrota.
   - **GameState** (replicado): fase actual, ronda, tiempo restante, enemigos vivos y entradas abiertas.
   - **PlayerState:** personaje elegido, oro, nivel, cargas de especial y elección del nivel 9.
   - **Character / Pawn del héroe:** movimiento y acciones.
4. **Gameplay Ability System (GAS):**
   - **Atributos:** vida, armadura, estamina, energía, fuerza y velocidad.
   - **Habilidades:** golpe 1 y 2, golpe fuerte, rodar, especial 1 y 2, levantar a un compañero.
   - **GameplayEffects:** sangrado, veneno, parálisis, empuje, atracción, invulnerabilidad y mejoras temporales.
5. **Enemigos a escala:**
   - Hasta **120 vivos** a la vez, con un *pool* de actores (o entidades de **Mass**). No se crean ni se destruyen durante la partida.
   - **No** uses un AIController con búsqueda de camino por enemigo: usa el **campo de flujo** de la sección 7.
   - Replica a los enemigos de forma compacta: posición cuantizada, tipo y estado, solo a los clientes cercanos o relevantes.
6. **Rendimiento:** 60 fps en un móvil de gama media con 120 enemigos.
7. **Entrada con Enhanced Input:**
   - **Móvil:** joystick virtual a la izquierda. A la derecha, botones de golpe, golpe fuerte, rodar y especial, y el de levantar compañero, que solo aparece si hay un caído cerca.
   - **Teclado:** WASD o flechas para moverse, J golpe, K golpe fuerte, Espacio rodar, L especial, E levantar.
   - **Mando:** stick izquierdo, A golpe, X golpe fuerte, B rodar, Y especial, RB levantar.
   - **Búfer de entrada:** 0,18 s (una pulsación hecha poco antes de poder actuar se ejecuta en cuanto se puede).
8. **Depuración:** con F1 (o un botón en móvil) se ven las cápsulas de colisión, las zonas de ataque, el radio de reanimación, el campo de flujo y los fps.

## 4. Partida: fases y rondas

**Flujo:**

1. Sala.
2. Selección de personaje. No se puede repetir personaje en la misma sala.
3. Presentación de 3 s.
4. Para cada ronda: **combate**, luego **intermedio** con tienda.
5. Victoria o derrota.

**Rondas**
- **Número:** 10.
- **Duración:** la ronda *n* dura **30 + 10·(n − 1) s**: 30 s la primera, 120 s la décima y 12,5 min de combate en total. **La ronda termina por tiempo**, y los enemigos que siguen vivos pasan a la siguiente.
- **Intermedio:** tienda de **20 s**, o hasta que todos marquen "listo". En el prototipo es una pausa de 5 s, porque la tienda aún no existe.
- **Enemigos acumulativos:** en la ronda *n* aparecen los de todas las rondas anteriores más los propios.
  - Lentos propios de la ronda *k*: `8 × 1,3^(k−1) × (1 + 0,5 × (jugadores − 1))`.
  - Lentos de la ronda *n*: la suma de los lentos propios de las rondas 1 a *n*, redondeada.
  - En la ronda 10, ese total se multiplica por **1,5** (oleada final).
  - Medios (robots): **1 por cada 4 lentos**.
- **Escalado de los enemigos que aparecen en la ronda *n*:**
  - Vida: `1,1^(n−1) × (1 + 0,15 × (jugadores − 1))`.
  - Daño: `1,1^(n−1)`.
- **Aparición:**
  - Los lentos llegan en **grupos de 4 a 8** por una entrada al azar, con 0,25 s entre enemigos del grupo.
  - Cada grupo trae los robots que le corresponden, a 0,3 s entre sí.
  - Los grupos se reparten durante el **primer 80 %** de la ronda, con ±1 s de variación.
- **Entradas:**
  - Norte, sur, este y oeste, siempre abiertas.
  - Las cuatro **diagonales** solo se abren en las rondas pares y en la ronda 10.
- **Al terminar una ronda:**
  - Todos se curan un **20 %** de su vida máxima, más un 15 % si hay un Mordaz en el grupo.
  - Los caídos y muertos vuelven con un **25 %** de vida.
- **Victoria:** sobrevivir a la ronda 10.
- **Derrota:** todos los jugadores caídos o muertos a la vez.

## 5. Héroes

Las estadísticas van de 1 a 10 y se convierten con interpolación lineal:
- **Velocidad:** de 60 a 140 u/s.
- **Vida:** de 60 a 140 HP.
- **Daño del golpe básico:** fuerza × 3.

| Héroe | Fuerza | Velocidad | Vida | Estamina (golpes seguidos) | Recarga de estamina | Espera de rodar |
|---|---|---|---|---|---|---|
| Nemty (tanque, martillo y dron) | 9 | 3 (≈ 78 u/s) | 9 (≈ 131 HP) | 3 | 1,2 /s | 1,0 s |
| Pippo (velocista, dos dagas) | 5 | 9 (≈ 131 u/s) | 4 (≈ 87 HP) | 5 | 2,5 /s | 0,9 s |
| Codecs (artes marciales, guantes con teclado) | 6 | 6 (≈ 104 u/s) | 6 (≈ 104 HP) | 4 | 2,0 /s | 0,6 s (es el que más rueda) |
| Mordaz (hacha y escudo) | 9 | 3 (≈ 78 u/s) | 6 (≈ 104 HP) | 3 | 2,0 /s | 1,0 s |

**Colisión.** Cada entidad tiene **dos volúmenes**: uno pequeño en los pies, para chocar con el escenario, y otro para **recibir golpes**.

| Entidad | Volumen de los pies | Volumen de golpes |
|---|---|---|
| Héroe | 10 × 6 u | 14 × 20 u |
| Zombi | 10 × 6 u | 14 × 18 u |
| Robot | 8 × 6 u | 12 × 16 u |

En 3D pueden ser una cápsula de movimiento y una caja o cápsula de golpe.

## 6. Combate (ya validado en el prototipo)

**Golpe básico (combo de 2)**
- **Tiempos:** 0,06 s de preparación, 0,10 s activo y 0,12 s de recuperación.
- **Combo:** si se vuelve a pulsar en menos de **0,4 s**, sale el **golpe 2**, que hace ×1,25 de daño y tiene otro arco.
- **Estamina:** cada golpe gasta **1**. Se empieza a recuperar 0,5 s después del último gasto.
- **Efecto en el enemigo:** empuje de 110 u/s y aturdimiento de 0,15 s.
- **Movimiento:** mientras ataca, el héroe se mueve al 25 % de su velocidad.

**Golpe fuerte**
- **Tiempos:** 0,22 s de preparación, 0,12 s activo y 0,25 s de recuperación.
- **Daño:** ×2,2. Gasta **2 de estamina**.
- **Efecto en el enemigo:** empuje de 240 u/s y aturdimiento de 0,35 s.

**Zona de ataque.** Es el volumen de golpes del héroe con un **50 % más de alcance** hacia donde mira. Un mismo golpe no daña dos veces al mismo enemigo.

**Rodar**
- **No gasta estamina:** tiene su propia espera, distinta en cada héroe.
- **Velocidad y duración:** ×2,4 durante 0,28 s.
- **Invulnerabilidad:** los primeros 0,24 s.

**Daño a los héroes**
- **Contacto:** los enemigos hacen daño al tocar el volumen de golpes del héroe, como mucho **una vez cada 0,8 s** por enemigo.
- **Invulnerabilidad:** el héroe queda **0,4 s** invulnerable tras recibir un golpe.

**Estados alterados**

| Estado | Lo causa | Efecto |
|---|---|---|
| Sangrado | Robot, con probabilidad 1/5 al golpear. También los drones. | 3 de daño/s durante 4 s |
| Veneno | Zombi, con probabilidad 1/8 | 2 de daño/s durante 6 s. Los drones lo quitan. |
| Parálisis | Nemty (fase 2b) | Pendiente de ajustar |
| Empuje | Pippo y Mordaz (fase 2b) | Pendiente de ajustar |
| Atracción | Codecs (fase 2b) | Pendiente de ajustar |
| Invulnerabilidad | Rodar, levantarse, meditación de Codecs, giro de Mordaz | — |

**Caídas y reanimación**
- **Sin vida → caído:** se desangra en **15 s**.
- **Levantar a un compañero:** mantener el botón **2 s** a menos de **26 u** del caído. Vuelve con un **35 %** de vida y 1,5 s de invulnerabilidad.
- **Jugando solo:** una **autorresurrección por partida**, a los 2 s y con un 50 % de vida.

**Bonificaciones de grupo.** Cada personaje presente beneficia a todos:

| Personaje presente | Bonificación para todos |
|---|---|
| Nemty | +10 HP máximos |
| Pippo | +20 % de oro |
| Codecs | +25 % de recuperación de energía |
| Mordaz | +15 % de curación al final de cada ronda |

## 7. Enemigos y persecución

| Tipo | Velocidad | Vida | Daño | Cómo llegan | Efecto al golpear |
|---|---|---|---|---|---|
| Lento (zombi) | 30 u/s | 60 | 8 | Siempre en grupos grandes | Veneno, probabilidad 1/8 |
| Medio (robot) | 55 u/s | 35 | 6 | 1 por cada 4 lentos | Sangrado, probabilidad 1/5 |

**Persecución por campo de flujo**
- **Rejilla:** de **16 u** sobre el mapa. Las celdas con obstáculos quedan bloqueadas.
- **Cálculo:** Dijkstra multiorigen desde las celdas de todos los héroes en pie, recalculado cada **0,2 s**. No se cortan esquinas en diagonal junto a un obstáculo.
- **Movimiento:** cada enemigo lee la dirección de su celda. **Se detiene a 12 u** del héroe más cercano en vez de amontonarse encima.
- **Separación entre enemigos:** radio de 13 u y fuerza de 60, con una rejilla espacial (*spatial hash*) para no comparar todos con todos.
- **Empuje recibido:** se frena con una amortiguación de 9.
- **Tope:** 120 enemigos vivos a la vez. Los que no caben esperan su turno en el calendario.

## 8. Mapa y cámara

- **Mapa:** de 1440 × 810 u, con una **zona central controlada** de 256 × 168 u, centrada, donde empiezan los héroes.
- **Obstáculos:** 16 bloques y barras sencillos, simétricos en los cuatro cuadrantes, como el blocking de una ciudad.
- **Entradas:** marcadas en los bordes (N, S, E, O y las cuatro esquinas).
- **Cofres y objetos:** de 2 a 4 cofres por ronda repartidos por el mapa (fase 2c).
- **Cámara online:** cenital en 3/4. **Cada jugador tiene su cámara**, que sigue a su personaje y abarca unas 480 × 270 u.
- **Cámara local** (varios jugadores en un mismo dispositivo, para pruebas):
  - Una cámara compartida centrada en el grupo, que se acerca cuando están juntos.
  - Los jugadores quedan **atados al encuadre**, con un margen de 14 u.

## 9. Por desarrollar

**Fase 2b: especiales, energía y niveles**
- **Cargas y energía:**
  - Los especiales funcionan con **cargas**.
  - Cada carga se llena con **energía**, que se gana al golpear y poco a poco con el tiempo.
  - Se empieza con 1 carga.
  - Cada especial muestra su zona en el suelo: círculo, cono, abanico o anillo.
- **Subidas de nivel:**
  - **Al terminar la ronda 3:** se desbloquea el especial 1, utilizable desde la ronda 4.
  - **Al terminar la ronda 6:** se desbloquea el especial 2.
  - **Al terminar la ronda 9:** cada jugador elige entre **una carga más de especial** o **más estadísticas y resistencias**.
  - Además, cada subida mejora un poco las estadísticas.
- **Especiales por héroe:**
  - **Nemty**
    - (1) Martillazo en área circular.
    - (2) Su dron dispara un láser sobre el martillo. El golpe lanza ondas en abanico por el suelo que **paralizan**.
  - **Pippo**
    - (1) Corre en círculo, golpea a todos los que están dentro y los **empuja** hacia fuera.
    - (2) Salta y lanza cuchillas mágicas en todas direcciones, y gana más oro durante 60 s.
  - **Codecs**
    - (1) Un cono **atrae** a los enemigos hacia un punto y después descarga un golpe en área circular.
    - (2) Medita en posición de loto durante 10 s:
      - Es invulnerable mientras medita.
      - Cura y da energía a sus compañeros, y armadura durante 30 s.
      - Al levantarse gana una mejora propia de 30 s: +10 % de tamaño, fuerza y velocidad a 9, y más vida.
  - **Mordaz**
    - (1) Carga con el escudo y remata con un hachazo.
    - (2) Se cuelga el escudo y gira con el hacha durante 5 s, cada vez más rápido, con mucho daño a su alrededor y siendo invulnerable.
    - Pasivas: se cura más entre rondas, y puede sacrificar vida a cambio de más daño o más estamina.

**Fase 2c: economía**
- **Oro:** **individual**. Lo sueltan los enemigos y los cofres.
- **Tienda:** entre rondas, con objetos de nivel 1 a 3 y precios crecientes.
  - Cada personaje solo compra los de su línea, y hay objetos prohibidos: Nemty no puede llevar calzado ligero; Pippo y Codecs no pueden llevar armadura pesada.
  - Efectos: daño, absorción de daño, vida y velocidad.
- **Armadura:** absorbe daño antes que la vida. La reparan los drones y se recupera entre rondas.
- **Drones de apoyo** (Nemty y Codecs, uno a la vez, de nivel 1 a 3):
  - Efectos: vida con el tiempo, daño pasivo, causar sangrado, quitar el veneno, reparar la armadura o ayudar a los compañeros.
- **Detector de Pippo:**
  - Señala cofres y objetos cercanos.
  - Las mejoras aumentan su alcance y dan pasivas de oro.
  - Posible minimapa.

**Fase 3: multijugador online**
- **Salas:** con código, de 1 a 4 jugadores.
- **Anfitrión autoritativo:** simula enemigos, combate y rondas. Los clientes predicen su propio movimiento y se corrigen con el servidor.
- **Entrada a mitad de partida:** se une **al empezar la ronda siguiente**.
- **Si el anfitrión se va, la partida termina.** Lo dejamos así en esta fase; la migración de anfitrión o el servidor dedicado vendrán después.
- **Bonificaciones y escalado:** se recalculan según los jugadores presentes al empezar cada ronda.
- **Ancho de banda:** muchos enemigos, así que hay que priorizar la relevancia y la cuantización.

## 10. Preguntas abiertas (no las cierres tú: deja un valor por defecto configurable)

1. ¿Hay un bono extra cuando están los cuatro personajes juntos? Por defecto, no.
2. ¿El oro es individual o compartido? Por defecto, individual.
3. ¿Habrá varios escenarios? Por ahora, uno.

## 11. Qué te pido ahora

1. Propón la estructura del proyecto: módulos, clases, Data Assets y qué se replica.
2. Implementa, con geometría de bloqueo:
   - el bucle completo de rondas;
   - el combate de la sección 6;
   - los dos enemigos con campo de flujo y *pool*;
   - caídas, reanimación y bonificaciones de grupo;
   - y la entrada de teclado, mando y táctil.

   Todo debe funcionar ya en **listen server con 2 clientes** (Play In Editor, *Net Mode: Play As Listen Server*).
3. Escribe Automation Tests para las fórmulas de rondas, escalado, daño, estamina y estados.
4. Deja preparados los puntos de extensión de las fases 2b, 2c y 3, sin implementarlos todavía.
5. Al final, resume las decisiones técnicas y los valores que conviene ajustar jugando.
