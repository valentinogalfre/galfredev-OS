# Sumar un juego

Los juegos de galfredev OS son páginas web. La pared (el proyector) abre una página, cada celular abre
otra, y en el medio está **la sala**: un servidor chiquito dentro del launcher que pasa mensajes de un
lado al otro. Un juego nuevo es, casi entero, un par de páginas en `game/`. La parte de Android se
reduce a unas diez líneas.

Hoy hay seis juegos, y conviene copiar el que más se parezca al tuyo:

| Juego | Pared | Celular | Código |
|---|---|---|---|
| Gran Premio | `game/index.html` | `game/volante.html` | `game/src/premio/` |
| El picadito | `game/futbol.html` | `game/jugador.html` | `game/src/futbol/` |
| Data Center 2.0: Enjambre | `game/enjambre.html` | `game/enjambre-celu.html` | `game/src/enjambre/` |
| Noche de Kermés | `game/kermes.html` | `game/kermes-celu.html` | `game/src/kermes/` |
| Patas para arriba | `game/patas.html` | `game/patas-celu.html` | `game/src/patas/` |
| Corte de luz | `game/corte.html` | `game/corte-celu.html` | `game/src/corte/` |

Enjambre es el que hay que mirar para un juego en 3D con muchos enemigos: `enjambre/sim.ts` es la partida,
`enjambre/wall.ts` la dibuja con Three.js y los modelos salen de `game/tools/enjambre/modelos.py`, un
script de Blender (`blender -b -P tools/enjambre/modelos.py -- src/assets/enjambre.glb`).

Noche de Kermés es el que hay que mirar para una colección de minijuegos con hasta ocho celulares: `kermes/night.ts`
lleva la noche (ruleta, apuestas, fichas, premios y podio) y `kermes/puestos/` tiene cada juego en dos archivos, la
partida y cómo se ve. Está contado entero en [kermes.md](kermes.md).

Gran Premio es el que hay que mirar para un juego en 3D donde el celular también dibuja: la pared corre la partida y manda
treinta veces por segundo un instante en letras (`Sala.cuadro`), y cada celular lo dibuja con el mismo código, desde su lugar.
Está contado entero en [gran-premio.md](gran-premio.md).

Patas para arriba es el que hay que mirar para un juego de un solo botón. `patas/cuartos.ts` arma cada edificio con una
semilla: qué cuartos tocan, dónde van los agujeros, las paredes y los premios, siempre con aire para pasar.
`patas/sim.ts` es la carrera sin dibujar nada, con la gente y los muebles sueltos cayendo para donde tira la gravedad de
cada cuarto. `patas/bots.ts` imagina seis maneras de tocar y elige la mejor, con la misma cuenta que mueve a las
personas; por eso sirve también para comprobar que un cuarto nuevo se puede pasar: `node tools/patas/balance.ts 5 1 1`
corre cinco carreras con bots que no se equivocan, que casi nunca tienen que caerse. `patas.html?demo&n=6&pisos=1` larga
una carrera sin celulares.

Corte de luz es el que hay que mirar para un juego nuevo: está hecho con la base común (abajo). `corte/pisos.ts`
tiene los cinco pisos escritos como mapas de letras, `corte/sim.ts` la partida entera sin dibujar nada, `corte/luz.ts`
los rayos de las linternas, `corte/bots.ts` los vecinos que juegan solos, `corte/dibujo.ts` lo que se ve y
`corte/pared.ts` junta todo. `corte.html?demo&n=5&piso=3` larga una partida sin celulares, y
`node tools/corte/balance.ts 6 1` corre seis partidas de bots por cantidad de gente y dice cuántas se ganan.

El picadito es el más corto de leer: `futbol/wall.ts` es la pared, `futbol/phone.ts` el celular,
`futbol/sim.ts` la física y `futbol/protocol.ts` lo que se dicen entre ellos.

## La base común

Los juegos nuevos comparten tres carpetas. Lo que está ahí no hay que volver a escribirlo:

| Carpeta | Qué resuelve |
|---|---|
| `game/src/lienzo/` | El motor 2D. Todos los dibujos se hacen una vez con trazos en una lámina (`Atlas`) y después viajan a la placa de video como cuadraditos recortados: un cuadro entero de Corte de luz son 14 llamadas. También el bucle a paso fijo (`andar`), las letras y los vecinos en piyama (`vecino.ts`) |
| `game/src/mando/` | El celular entero salvo lo propio del juego: entrar con nombre, color, cara y lo que se lleva puesto, la sala, los ajustes (zurdo, vibración, sensibilidad), volver si se corta y las piezas del mando (`palanca`, `boton`, `deslizar`, `Volante`). Cada juego completa la interfaz `Juego` de `cel.ts` |
| `game/src/pared/` | La sala del lado de la pared: quién está, quién manda, los colores sin repetir, el QR, contarles a todos cómo va (`Sala`), los vecinos que completan (`bots.ts`) y un título para cada uno al final (`premios.ts`) |

Topes que se controlan con tests (`dibujo.test.ts` de cada juego): hasta 40 llamadas a la placa por cuadro. El
proyector tiene la placa de un televisor, y ahí lo caro es cada llamada, no lo que lleva adentro.

## Cómo viajan los mensajes

Todo va como JSON por un WebSocket en `/api/carrera/socket`. La pared usa un puente directo
(`window.CarreraHost`) porque corre en el mismo equipo. `game/src/net/link.ts` ya resuelve los dos
casos y reconecta solo, así que no hace falta tocarlo.

**La pared** se presenta con `{t:'host', secret}`. El secreto le llega en el `#s=` de su dirección,
y solo se acepta desde el mismo equipo. Después puede mandar:

| Mensaje | Qué hace |
|---|---|
| `{t:'all', d:{…}}` | Lo que ven todos: el estado del juego. La sala guarda el último y se lo da a quien entra tarde |
| `{t:'st', d:'texto'}` | Un cuadro de animación, de hasta 1024 caracteres. No se guarda. Sirve para mandar muchos por segundo |
| `{t:'to', id, d:{…}}` | Algo para un solo jugador. Le llega como `{t:'you', d}` |
| `{t:'drop', id}` | Saca a un jugador de la sala |

Recibe `{t:'roster', …}` cada vez que alguien entra o sale, y lo que mandan los celulares.

**Cada celular** se presenta con `{t:'join', room, name, key}`. El código de sala viene en el `#r=` del
QR, y `key` es la clave que le dio la sala la primera vez, para volver a su lugar si se corta el wifi.
Después puede mandar:

| Mensaje | Qué le llega a la pared |
|---|---|
| `{t:'in', s, x, y, b, n, k}` | El control: `s`, `x` e `y` acotados de −1 a 1, y `b`, `n` y `k` como verdadero o falso. Cualquier otro campo se descarta |
| `{t:'cmd', d:{…}}` | Un pedido libre, como «empezar» o «cambiar de cancha». La pared decide si lo acepta |
| `{t:'ping', n}` | Nada: la sala le contesta `{t:'pong', n}` para medir la demora |
| `{t:'leave'}` | Deja su lugar |

Los límites de la sala están en `Carrera.kt`: hasta 8 jugadores, 2 por dirección de red y 90 mensajes
por segundo por celular. Si tu control necesita más que `s, x, y, b, n, k`, usá `cmd` para lo que no es
continuo, o sumá un campo nuevo en `Carrera.kt` con su test.

**La pared manda y los celulares piden.** La física, los puntos y quién gana se calculan solo en la
pared. El celular muestra lo que le llega y manda lo que toca el jugador. Así nadie puede hacer trampa
cambiando su página, y si un celular se cae, el juego sigue.

## Paso a paso

### 1. Las páginas

1. Creá `game/<tujuego>.html` para la pared y `game/<tujuego>-celu.html` para el celular. Copiá
   `corte.html` y `corte-celu.html` y cambiales el script.
2. Poné el código en `game/src/<tujuego>/`: como mínimo la pared, el celular y lo que se dicen entre ellos.
3. Sumá las dos páginas a `rollupOptions.input` en `game/vite.config.ts`.
4. Probalo en la compu (ver abajo) hasta que ande.

Algunas cosas que conviene respetar:

- La pared del proyector es lenta. Apuntá a 30 cuadros por segundo con un WebView de Android 9
  (Chrome 67, por eso `target: 'chrome67'`). Probá con la pestaña limitada a 4× de CPU.
- El celular puede ser cualquiera. Usá botones grandes y que todo entre acostado en 844×390.
- La interfaz del celular es común a todos los juegos. La cabecera (logo, nombre del juego y
  estado: Líder, Conectado o Sin conexión) sale de `cabecera()` en `game/src/ui/cabecera.ts`, y
  los botones, cajas, campos y etiquetas de `game/src/ui/celular.css`. Importá esa hoja en tu
  `phone.css` y dejá ahí solo lo propio del juego.
- Nada de recursos de internet. El juego se sirve desde el proyector y la red puede no tener salida.
- Si usás un modelo, un sonido o una tipografía de otro, que sea libre y anotalo en `game/CREDITS.md`.

### 2. Los tests

La lógica que no dibuja (física, puntos, reglas) va en un archivo aparte con su `*.test.ts` al lado,
como `futbol/sim.test.ts`. Cada test dice qué promesa cuida, por ejemplo «un gol en contra suma al
rival».

```sh
cd game
npm test          # node --test sobre src/**/*.test.ts
npm run check     # tipos
```

### 3. Meterlo en el APK

```sh
cd game && npm run pack
```

Eso compila y copia todo a `app/src/main/assets/carrera/`. Sumá esos archivos al commit: así el APK se
arma solo con Gradle, sin Node.

### 4. La pantalla en Android

Una pantalla por juego, heredando la de Gran Premio. Así queda `FutbolActivity.kt`:

```kotlin
class FutbolActivity : CarreraActivity() {
    override val wallPage = "futbol.html"
    override val phonePage = "jugador.html"
    override val offText = R.string.futbol_off
    override val failedText = R.string.carrera_failed
    override val noWebViewText = R.string.futbol_no_webview
}
```

Después:

1. Registrala en `app/src/main/AndroidManifest.xml`, copiando la entrada de `.carrera.FutbolActivity`.
2. Sumá sus textos en `app/src/main/res/values/strings.xml`.
3. Agregá una fila en la sección Juntada de `LauncherActivity.kt`, al lado de «Jugar un picadito»:

   ```kotlin
   panelRow(extra, getString(R.string.home_tujuego_open), null, R.drawable.ic_play) {
       openScreen(Intent(this, TuJuegoActivity::class.java), getString(R.string.home_tujuego_open))
   }
   ```

Con eso el QR de la pared ya lleva a tu página del celular. Quien entra desde la app del celular (la
pestaña Juntada) también llega a tu juego, porque la sala avisa qué página abrió.

```sh
./gradlew testDebugUnitTest lintDebug assembleDebug
```

### 5. El pull request

Contá de qué se trata, cuántos juegan y cómo se controla. Sumá un video corto o capturas de la pared y
del celular, que es lo que más ayuda a revisarlo. Las reglas generales están en
[`CONTRIBUTING.md`](../CONTRIBUTING.md).

## El historial

Cada juego anota la partida cuando termina. En la pared, `anotar(partida)` de
`game/src/historial/compartir.ts` la guarda en el almacenamiento de la página (las últimas 200) y
muestra la tarjeta del podio en una esquina. Lo que devuelve va en el estado compartido como `card`,
y el celular pone el botón con `botonImagen(card)` y `engancharImagen(raíz, card)`: la imagen se
dibuja en el propio celular, así que no viaja ningún archivo.

Una `Partida` (en `registro.ts`) lleva el juego, el detalle, las filas con nombre, color, puesto y
valor, hasta cuatro datos destacados y, si corresponde, una marca para la tabla de récords. Los
juegos de dos equipos suman `equipos`; los cooperativos, `coop` y `gano`. A la gente se la reconoce
por el nombre, sin mayúsculas ni espacios de más, y los bots no cuentan.

La pantalla «Historial y récords» del launcher es `historial.html`; con `?demo` muestra partidas de
ejemplo.

## Cuánto le pide al proyector

**Ajustes, Prueba de los juegos** abre `prueba.html`: corre cinco juegos solos, doce segundos cada uno, y dice cuántos
cuadros por segundo hizo cada uno en ese equipo. El resultado sale también en un código QR con todo en letras, para
pegarlo en un issue:

```
Gran 43/32 js0.8 800
```

Eso es: 43 cuadros por segundo, 32 en los peores momentos, 0,8 ms de código por cuadro y 800 puntos de ancho, porque los
juegos achican el dibujo solos cuando no llegan. Si el código tarda poco y los cuadros no alcanzan, lo que falta es placa
de video: hay que dibujar menos cosas encimadas.

La nitidez la maneja `fitArcade`, en `game/src/wall-resolution.ts`. Si la partida no llega a 45 cuadros por segundo baja
un paso; si bajar no la hace andar mejor, el problema no era la placa y vuelve a la nitidez de antes. `sobra()` dice si el
equipo llega con toda: en Patas para arriba, las sombras de los rincones y los resplandores grandes se dibujan solo ahí.
Para fijarla a mano, `?px=0.5`.

Para sumar tu juego, agregá una línea en `ESCENAS`, en `game/src/prueba/pared.ts`. Hace falta que con `?demo` arranque
una partida sola.

## Probar en la compu

No hace falta un proyector. Este script levanta la misma sala del launcher en tu computadora:

```sh
cd game && npm ci && npm run build && cd ..
scripts/juegos-en-la-compu.sh
```

Imprime dos direcciones por juego, la de la pared y la del celular:

- `PARED` y `VOLANTE`, para Gran Premio.
- `FUTBOL` y `JUGADOR`, para el picadito.
- `PATAS`, `CORTE`, `ENJAMBRE` y `KERMES`, cada una con su `_CELU`.

Abrí la pared en una pestaña y el celular en otras. Las herramientas de desarrollo del navegador
simulan un teléfono acostado. La sala deja dos jugadores por dirección, así que para probar con más
abrí las páginas de los celulares también con `[::1]` en lugar de `127.0.0.1`.

Para jugar con celulares de verdad, pasale al script la dirección de tu compu en el wifi:

```sh
scripts/juegos-en-la-compu.sh 192.168.0.20
```

Después de cambiar algo, volvé a correr `npm run build` y recargá. Para probar tu juego con el script,
sumá sus dos direcciones en `app/src/test/.../CarreraDevServer.kt`. Es una línea por página, y ese
archivo es solo para probar.

Si te trabás, abrí un issue con la plantilla «Idea o juego nuevo» y lo vemos.
