// Dibujo 3D (Three.js): cámara, calidad y tamaño de los sprites. No afecta a la jugabilidad.

export const GRAPHICS = {
  /** Campo de visión vertical de la cámara (grados). */
  fov: 36,
  /** Inclinación de la cámara sobre el suelo (grados; 90 = cenital). */
  pitch: 58,
  /** Casillas que se ven como mínimo a lo ancho y a lo alto alrededor del objetivo. */
  viewTilesW: 30,
  viewTilesH: 17,
  /** Acercamiento cuando el grupo local está junto (1 = sin acercar). */
  groupCloseZoom: 0.7,
  /** Acercamiento jugando solo (no hay encuadre de grupo que respetar). */
  soloZoom: 0.68,
  /** Suavizado del seguimiento de la cámara (más alto = más pegado). */
  followLerp: 7,
  /** Brillo de luces y efectos (bloom). Cuesta rendimiento en móvil. */
  bloom: true,
  bloomStrength: 0.6,
  /** Sombras de los bloques. */
  shadows: true,
  /** Densidad de píxeles máxima (2 = nítido en móvil sin gastar de más). */
  maxPixelRatio: 2,
  /**
   * Calidad automática: si el juego baja de ~48 fps, se reduce por pasos la resolución,
   * luego se apaga el bloom y por último las sombras. Si sobra margen, la resolución vuelve a subir.
   */
  autoQuality: true,
  /** Casillas por píxel de las hojas: fija el tamaño de cada sprite en el mundo. */
  heroScale: 0.019,
  /**
   * Casillas que avanza un héroe en un ciclo completo de andar (dos pasos), en las hojas nuevas.
   * El fotograma sale de la distancia recorrida: más bajo = pasos más rápidos y menos patinar.
   */
  walkStride: 2.4,
  slowScale: 0.018,
  mediumScale: 0.017,
  /** Ascuas flotando en el aire. */
  embers: 140,
};
