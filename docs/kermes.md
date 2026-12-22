# Noche de Kermés

Una kermés es la feria que arma un club de barrio una noche: puestos de juegos, premios, guirnaldas de focos y
un pregonero. Acá es una colección de minijuegos para 1 a 8 celulares. La pared muestra la plaza en 3D; cada
celular arma su muñeco, apuesta en secreto y juega cada puesto.

![La plaza de la kermés, con la ruleta y los muñecos](media/kermes-plaza.jpg)

## Cómo es una noche

1. **La plaza.** Cada uno entra con su nombre y arma su muñeco: color, peinado, cara, gorro y accesorio.
   Si falta gente, completan los muñecos del club, que juegan solos.
2. **La ruleta** elige el puesto. No repite hasta que salieron los diez.
3. **La apuesta.** En secreto, hasta 3 fichas: si quedás en la mitad de arriba las ganás, si no las perdés.
   Acá también se usan los premios.
4. **Ensayo** de unos segundos, que no cuenta, solo si en la mesa hay alguien que nunca jugó ese puesto.
5. **El puesto**, y enseguida **el reparto:** 5, 3, 2 y 1 fichas del primero al cuarto; del cuarto para abajo, una.
   Mientras tanto cada uno elige un premio en secreto; al que salió último le ofrecen tres y a los demás, dos.
6. **Los relámpagos** caen entre puesto y puesto: juegos de diez segundos, sin apuesta, que pagan 2 y 1.
7. **El último puesto** lo elige el que va último en la noche, entre tres, y paga doble.
8. **Podio**, con galardones, lo que cada uno desbloqueó y, si toca, un capítulo nuevo de la historia.

La noche dura 5, 9 o 13 minutos según el largo que se elija. El que llega con la noche empezada entra en el puesto
que sigue.

## Los puestos

| Puesto | En el celular | Cómo se gana | La trampa |
|---|---|---|---|
| Tiro a las latas | Mira (el dedo apunta) y botón | Voltear latas; la dorada vale tres | La dorada sostiene la pila: si cae, caen las de arriba |
| Cigarrillo 43 | Mantener apretado | Llegar primero caminando mientras el pregonero canta | Cuando se da vuelta hay que soltar y no mover ni el celular: los sensores lo delatan |
| El martillo | Un botón | Pegar con la pesa arriba; son tres golpes y suman todos | La pesa va más rápido en cada golpe; pasar la marca toca la campana y suma 15 |
| La cinchada | Tocar, o pegarle un tirón al celular | Dos equipos: tirar todos juntos con el bombo | Un tirón por golpe; aporrear el botón frena |
| Autitos chocadores | Palanca y botón | Ser el último en la pista, que se achica | El que se cae tira baldazos de agua desde afuera, y el que los pisa patina |
| El sapo | Deslizar para arriba y soltar | Embocar las seis fichas; la boca del sapo vale diez | El sapo no se queda quieto |
| Pesca de patos | Riel y mantener | Pescar patos: el dorado vale 5, el común 1 | El negro resta 2 y la caña tarda en bajar |
| La bomba de agua | Tocar la cara de alguien | Aguantarla: cada segundo con la bomba en la mano suma | Si te revienta, perdés lo juntado |
| Sillas musicales | Riel y botón | Sentarse cuando para la música | Hay paradas falsas, y el que se quedó sin silla también puede cortar la música de mentira |
| La sortija | Un botón | Agarrar la sortija al pasar; tres seguidas dan un extra | El sortijero amaga: tocar de más deja sin mano una vuelta |

| Relámpago | En el celular | Cómo se gana |
|---|---|---|
| El globo | Mantener apretado | Inflarlo más que nadie sin que reviente |
| Siete justos | Un botón | Tocar lo más cerca posible de los siete segundos |
| Tortazo | Un botón | Agacharse apenas sale la torta, y no cuando amaga |
| ¿Cuántos eran? | Un teclado del 1 al 9 | Contar los patos amarillos que pasan corriendo |

Nadie se queda mirando: en los dos puestos donde se pierde de a uno, el que queda afuera cambia de botón y sigue
jugando en contra de los que quedan (`out` en `GameSpec`).

![El tiro a las latas, con cuatro pilas y seis jugadores](media/kermes-latas.jpg)

## Los premios

| Premio | Qué hace |
|---|---|
| Herradura | En ese puesto tus fichas valen doble |
| Honda | Le saca 2 fichas al que va primero |
| Patito | Te cubre solo del próximo robo |
| Trompo | Hace girar la ruleta de nuevo |
| Farol | Si salís último en ese puesto, cobrás como segundo |
| Osito | Mientras lo tengas, ganás los empates |

Se guardan hasta dos. Herradura, honda, trompo y farol se usan con un toque durante la apuesta; patito y osito
trabajan solos.

![El podio, con los galardones y lo que se desbloqueó](media/kermes-podio.jpg)

## Lo que queda guardado

Todo vive en el proyector, sin nube, bajo la clave `gd.kermes.club` (`kermes/progress.ts`):

- **El perfil de cada uno, por nombre:** noches, puestos ganados, fichas, robos y lo que hizo en cada puesto.
  Con eso se desbloquean peinados, caras, gorros y accesorios; la lista y cómo se consigue cada cosa están en
  `COSMETICS`, en `kermes/protocol.ts`, y cada uno la ve en el ropero de su celular.
- **Las noches jugadas en ese proyector.** Con ellas avanza la historia del Sportivo La Cinta (`CHAPTERS`): cada
  capítulo suma algo a la plaza, de las guirnaldas a los fuegos artificiales.

## Cómo está hecho

| Archivo | Qué es |
|---|---|
| `kermes/protocol.ts` | Los catálogos (puestos, premios, cosas del muñeco, capítulos) y lo que se dicen pared y celular |
| `kermes/night.ts` | La noche: pasos, apuestas, premios, robos, reparto y galardones |
| `kermes/puestos/` | Un par de archivos por puesto: `sapo.ts` es la partida, sin dibujar nada y con su muñeco del club, y `sapo.vista.ts` cómo se ve y suena. `juego.ts` y `vista.ts` son lo que comparten |
| `kermes/progress.ts` | Perfiles, desbloqueos e historia |
| `kermes/plaza.ts` | La plaza entera: el lugar, la cámara, los muñecos, la ruleta, el podio y el puesto que está abierto |
| `kermes/carteles.ts` | Lo que se escribe arriba del dibujo: el toldo, los boletos, la chapa, el reparto |
| `kermes/wall.ts` | La pared: la sala, el bucle y quién hace qué cuando pasa algo |
| `kermes/phone.ts` | El celular: la conexión, qué pantalla toca y qué hace cada botón |
| `kermes/pantallas.ts` | Las pantallas del celular |
| `kermes/mandos.ts` | Los mandos, uno por manera de jugar (`Control`) |
| `kermes/gfx.ts` | El material del mundo, el muñeco y las chispas |
| `kermes/avatar.ts` | La cara y el retrato en 2D: los usan la pared y el celular |
| `kermes/sound.ts` | Qué suena con cada cosa; los sonidos salen de `tools/sonido/kermes.mjs` |
| `kermes/tokens.css` | El sistema de diseño: el de Enjambre más los colores de la feria |

Para sumar un puesto: una partida que extienda `Game` (`puestos/juego.ts`), una vista que extienda `Stand`
(`puestos/vista.ts`), las dos anotadas en `puestos/armar.ts` y `plaza.ts`, y su ficha en `GAMES` con el control
que usa. El celular no hay que tocarlo si el control ya existe.

**El celular mientras se juega** no se mira: el mando ocupa la pantalla, el fondo cambia de color según en qué estás
(`now` en cada partida: quieto, te viene la bomba, la tenés, tirón justo) y vibra distinto. Los sensores solo andan en
la dirección segura del proyector; si no se puede, todo se juega igual con el dedo.

**El mundo** es un solo archivo, `src/assets/kermes.glb`, que sale de un script de Blender, y un atlas de
texturas de 1024 px con 16 casilleros pintados (madera, chapa, lona, afiche, piedra):

```sh
python3 tools/kermes/atlas.py src/assets/kermes-atlas.jpg
blender -b -P tools/kermes/modelos.py -- src/assets/kermes.glb
```

Todo lo que no se mueve (la plaza, los diez puestos, el podio y los pies de la ruleta) se junta en una sola malla al
cargar. Con ocho jugadores, un cuadro son entre 30 y 52 llamadas a la placa y menos de 37 mil triángulos.

La luz se calcula en Blender y queda en el color de cada vértice: en el proyector no hay luces ni sombras que
calcular. El muñeco es una sola malla; brazos, piernas y cabeza se giran en el shader, y la cara es una tira de
dibujos (un cuadro por ánimo) hecha en un canvas.

**Para probar** sin celulares, `kermes.html?demo` juega una noche entera con muñecos del club. Sirven también
`&n=6` (cuántos), `&juego=patos` (siempre ese puesto o relámpago), `&plan=pprp` (los pasos de la noche: `p` puesto, `r` relámpago),
`&capitulo=7` (con lo que suma la historia), `&sala` (se queda en la plaza) y `&fps`.

**Para medir el balance**, `node tools/kermes/balance.ts` juega noches enteras con muñecos de distinta habilidad
y cuenta quién gana.
