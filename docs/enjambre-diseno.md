# Diseño de Enjambre

Enjambre sigue el manual de galfredev OS ([diseno.md](diseno.md)): carbón como papel, hueso
como tinta, una sola cinta y filetes rectos. Este archivo dice cómo se baja eso al juego. Las
reglas viven en `game/src/enjambre/tokens.css` y `design.test.ts` las hace cumplir: si un
estilo usa un valor que no está acá, `npm test` falla.

## Reglas

| Tema | Regla | Valores |
| --- | --- | --- |
| Color | Ningún archivo define un color: todos salen de `tokens.css` | marca, estado y rareza |
| Letra | Tres voces, solo con los pesos que traen los archivos | Archivo 700/800 titula y cuenta; Instrument Sans 500 explica; Geist Mono 500 rotula |
| Tamaño | Una escala de nueve pasos | 10, 12, 14, 16, 20, 24, 32, 44 y 72 px |
| Pared | Nada más chico que 12 px: se lee desde el sillón | `--f2` para arriba |
| Espacio | Grilla de 4 en márgenes y rellenos | 4, 8, 12, 16, 20, 24, 32 |
| Filete | 1 px separa, 2 px marca, 4 px es el color de quien habla | sin esquinas redondas en paneles |
| Tiempo | Cuatro duraciones | .12 s respuesta, .25 s cambio, .45 s entrada, .7 s rastro |
| Toque | En el celular todo lo que se toca mide 44 px o más | botones, cartas, menú |

## Color

- **Marca.** `--carbon`, `--carbon2`, `--carbon3`, `--hueso`, `--tenue`, `--linea`, `--cinta`.
- **Estado.** `--ok` es vida, `--peligro` es daño o poca vida, `--caido` es un jugador en el
  piso. No se usan para decorar.
- **Rareza.** `--r0` común, `--r1` rara, `--r2` épica, `--r3` legendaria. El mismo color en la
  carta de la pared, en la del celular y en el cartel que salta sobre el héroe.
- **La cinta.** Amarillo solo para lo que el grupo tiene que mirar ahora: el avance del sector,
  la flecha al objetivo, la definitiva lista y lo legendario.

## Piezas

- **Panel.** Fondo `--carbon2`, filete de 1 px `--linea`, relleno de 12 o 16.
- **Carta de mejora.** Filete izquierdo de 4 px con el color del sponsor, rótulo en mono con
  sponsor y rareza, título en Archivo, texto en Instrument Sans. La rareza tiñe el fondo.
- **Barra de vida.** Fondo `--peligro-fondo`, relleno `--ok`, rastro `--hueso` que baja en .7 s.
  Bajo 40 % pasa a `--peligro`; caído, a `--caido`.
- **Botón.** 44 px de alto, filete de 1 px; el elegido se invierte a hueso sobre carbón.
- **Aviso de jefe.** Título en Archivo `--f8`, una sola entrada con `--salto`.

## Cómo se mide

1. `npm test` corre `design.test.ts`: colores, letras, tamaños, grilla, filetes y tiempos.
2. En una sala real se recorre lobby, juego, menú y cartas en pared y celular, y se listan las
   letras que de verdad se pintan, los toques de menos de 44 px y los textos que se salen.

Las excepciones se anotan en el test con su motivo (hoy una: la flecha al objetivo es un
triángulo hecho con bordes).
