# Noche de Kermés

Una kermés es la feria que arma un club de barrio una noche: puestos de juegos, premios, guirnaldas de focos y
un pregonero. Acá es una colección de minijuegos para 1 a 8 celulares. La pared muestra la plaza en 3D; cada
celular arma su muñeco, apuesta en secreto y juega cada puesto.

![La plaza de la kermés, con la ruleta y los muñecos](media/kermes-plaza.jpg)

## Cómo es una noche

1. **La plaza.** Cada uno entra con su nombre y arma su muñeco: color, peinado, cara, gorro y accesorio.
   Si falta gente, completan los muñecos del club, que juegan solos.
2. **La ruleta** elige el puesto. No repite hasta que salieron los seis.
3. **La apuesta.** En secreto, hasta 3 fichas: si quedás en la mitad de arriba las ganás, si no las perdés.
   Acá también se usan los premios.
4. **Ensayo** de unos segundos, que no cuenta, y después **el puesto**.
5. **Reparto:** 5, 3, 2 y 1 fichas del primero al cuarto; del cuarto para abajo, una.
6. **Premios:** se elige uno por puesto, y elige primero el que salió último.
7. **El último puesto** lo elige el que va último en la noche, entre tres, y paga doble.
8. **Podio**, con galardones, lo que cada uno desbloqueó y, si toca, un capítulo nuevo de la historia.

## Los puestos

| Puesto | En el celular | Cómo se gana | La trampa |
|---|---|---|---|
| Tiro a las latas | Mira (el dedo apunta) y botón | Voltear latas; la dorada vale tres | La dorada sostiene la pila: si cae, caen las de arriba |
| El martillo | Un botón | Pegar con la pesa arriba; son tres golpes y suman todos | La pesa va más rápido en cada golpe; pasar la marca toca la campana y suma 15 |
| Autitos chocadores | Trackpad y botón | Ser el último en la pista, que se achica | Embestir te deja un momento sin volante |
| Pesca de patos | Riel y mantener | Pescar patos: el dorado vale 5, el común 1 | El negro resta 2 y la caña tarda en bajar |
| Sillas musicales | Riel y botón | Sentarse cuando para la música | Hay paradas falsas: tocar con música es tropezar |
| La sortija | Un botón | Agarrar la sortija al pasar; tres seguidas dan un extra | El sortijero amaga: tocar de más deja sin mano una vuelta |

![El martillo, con una torre por jugador](media/kermes-martillo.jpg)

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
  `COSMETICS`, en `kermes/protocol.ts`, y cada uno la ve en el álbum de su celular.
- **Las noches jugadas en ese proyector.** Con ellas avanza la historia del Sportivo La Cinta (`CHAPTERS`): cada
  capítulo suma algo a la plaza, de las guirnaldas a los fuegos artificiales.

## Cómo está hecho

| Archivo | Qué es |
|---|---|
| `kermes/protocol.ts` | Los catálogos (puestos, premios, cosas del muñeco, capítulos) y lo que se dicen pared y celular |
| `kermes/games.ts` | Los seis puestos como partidas cortas, sin dibujar nada; cada uno trae su muñeco del club |
| `kermes/night.ts` | La noche: fases, apuestas, premios, robos, reparto y galardones |
| `kermes/progress.ts` | Perfiles, desbloqueos e historia |
| `kermes/gfx.ts` | El material del mundo, el muñeco y las chispas |
| `kermes/stands.ts` | Cómo se ve y suena cada puesto |
| `kermes/wall.ts` | La plaza, la cámara, la sala y la pantalla de la pared |
| `kermes/phone.ts` | El celular |
| `kermes/avatar.ts` | La cara y el retrato en 2D: los usan la pared y el celular |
| `kermes/sound.ts` | Los sonidos y la musiquita, hechos con Web Audio |
| `kermes/tokens.css` | El sistema de diseño: el de Enjambre más los colores de la feria |

**El mundo** es un solo archivo, `src/assets/kermes.glb`, que sale de un script de Blender, y un atlas de
texturas de 1024 px con 16 casilleros pintados (madera, chapa, lona, afiche, piedra):

```sh
python3 tools/kermes/atlas.py src/assets/kermes-atlas.jpg
blender -b -P tools/kermes/modelos.py -- src/assets/kermes.glb
```

La luz se calcula en Blender y queda en el color de cada vértice: en el proyector no hay luces ni sombras que
calcular. El muñeco es una sola malla; brazos, piernas y cabeza se giran en el shader, y la cara es una tira de
dibujos (un cuadro por ánimo) hecha en un canvas.

**Para probar** sin celulares, `kermes.html?demo` juega una noche entera con muñecos del club. Sirven también
`&n=6` (cuántos), `&juego=patos` (siempre ese puesto), `&rondas=2`, `&sala` (se queda en la plaza) y `&fps`.

**Para medir el balance**, `node tools/kermes/balance.ts` juega noches enteras con muñecos de distinta habilidad
y cuenta quién gana.
