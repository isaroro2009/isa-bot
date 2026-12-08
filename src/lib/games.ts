/** Opciones de la Máquina de creación de videojuegos, compartidas por la página y el servidor. */
export const GAME_GENRES = [
  { id: "plataformas", label: "Plataformas", en: "Platformer", hint: "correr y saltar entre plataformas, recoger objetos, llegar a la meta" },
  { id: "laberinto", label: "Laberinto", en: "Maze", hint: "moverse por un laberinto, encontrar la salida, evitar enemigos" },
  { id: "naves", label: "Naves espaciales", en: "Space shooter", hint: "nave que se mueve y dispara a meteoritos u objetos, oleadas" },
  { id: "atrapa", label: "Atrapa objetos", en: "Catch", hint: "mover un personaje abajo para atrapar lo que cae y esquivar lo malo" },
  { id: "esquivar", label: "Esquivar", en: "Dodge", hint: "sobrevivir el mayor tiempo posible esquivando obstáculos" },
  { id: "carreras", label: "Carreras", en: "Racing", hint: "carril o pista vista desde arriba, adelantar y esquivar" },
  { id: "rompecabezas", label: "Rompecabezas", en: "Puzzle", hint: "piezas, casillas o fichas que se ordenan o combinan" },
  { id: "memoria", label: "Memoria y preguntas", en: "Memory & quiz", hint: "cartas de memoria o preguntas con respuestas, ideal para estudiar" },
] as const;

export const GAME_STYLES = [
  { id: "pixel", label: "Pixel art", en: "Pixel art", hint: "bloques de píxeles grandes, paleta limitada, estilo retro" },
  { id: "papel", label: "Papel y lápiz", en: "Paper sketch", hint: "fondo de papel, trazos a mano, colores suaves" },
  { id: "pastel", label: "Pastel", en: "Pastel", hint: "colores pastel, formas redondeadas, tierno" },
  { id: "espacio", label: "Espacio", en: "Space", hint: "fondo oscuro con estrellas, planetas, brillos sutiles" },
  { id: "neon", label: "Neón", en: "Neon", hint: "fondo negro, líneas brillantes de colores" },
  { id: "naturaleza", label: "Naturaleza", en: "Nature", hint: "verdes, cielo, árboles y agua" },
] as const;

export const GAME_LEVELS = [
  { id: "facil", label: "Fácil", en: "Easy" },
  { id: "normal", label: "Normal", en: "Normal" },
  { id: "dificil", label: "Difícil", en: "Hard" },
] as const;

export const GAME_IDEAS = [
  { es: "Un gato astronauta que salta entre planetas recogiendo estrellas y esquivando meteoritos.", en: "An astronaut cat jumping between planets collecting stars and dodging meteors." },
  { es: "Un laberinto en una biblioteca: hay que encontrar 5 libros perdidos antes de que se acabe el tiempo.", en: "A library maze: find 5 lost books before time runs out." },
  { es: "Un juego de preguntas de matemáticas donde cada respuesta correcta hace avanzar un cohete.", en: "A math quiz where every right answer moves a rocket forward." },
  { es: "Una abeja que atrapa flores que caen y esquiva las gotas de lluvia.", en: "A bee catching falling flowers and dodging raindrops." },
] as const;

export const GAME_TWEAKS = [
  { es: "Hazlo un poco más difícil con el tiempo", en: "Make it get harder over time" },
  { es: "Agrega 3 niveles con un mensaje al pasar cada uno", en: "Add 3 levels with a message between each" },
  { es: "Agrega sonidos y una pequeña música de fondo", en: "Add sound effects and light background music" },
  { es: "Agrega un enemigo nuevo que se mueva distinto", en: "Add a new enemy that moves differently" },
  { es: "Cambia la paleta de colores", en: "Change the color palette" },
  { es: "Haz los botones táctiles más grandes", en: "Make the touch buttons bigger" },
] as const;

export type GameGenre = (typeof GAME_GENRES)[number]["id"];
export type GameStyle = (typeof GAME_STYLES)[number]["id"];
export type GameLevel = (typeof GAME_LEVELS)[number]["id"];
