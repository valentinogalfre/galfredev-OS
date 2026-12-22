# galfredev OS

[![CI](https://github.com/valentinogalfre/galfredev-OS/actions/workflows/projector-os.yml/badge.svg)](https://github.com/valentinogalfre/galfredev-OS/actions/workflows/projector-os.yml)
[![Versión](https://img.shields.io/github/v/release/valentinogalfre/galfredev-OS?label=versi%C3%B3n)](https://github.com/valentinogalfre/galfredev-OS/releases/latest)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-e4a32b)](LICENSE)
![Android 9 o más nuevo](https://img.shields.io/badge/Android-9%2B-3ddc84)
[![PRs bienvenidos](https://img.shields.io/badge/PRs-bienvenidos-e4a32b)](CONTRIBUTING.md)

El sistema que hicimos para proyectores Android, como el Fika P8 y los tipo HY300. Se maneja
entero con el control remoto, convierte la pared en una consola para jugar con amigos y trae a
Claude adentro.

<p align="center">
  <img src="docs/media/gran-premio.gif" width="420" alt="Gran Premio en la pared: un colectivo, una mudanza, un remís y una moto corriendo por la Puna, la Costanera, la Selva y el Fin del Mundo">
  <img src="docs/media/picadito.gif" width="420" alt="El picadito: arriba la cancha en la pared, abajo el celular con el trackpad y el botón de patear">
</p>

No es una ROM y no toca el firmware. Es un solo APK de unos 10 MB que reemplaza la pantalla
de inicio del fabricante. Si algo falla, el inicio original sigue en el equipo.

**Es open source y está abierto a que le sumes cosas**: un juego nuevo, una pantalla, un arreglo,
soporte para otro proyector. Mirá [cómo sumarte](CONTRIBUTING.md) y
[cómo hacer un juego](docs/juegos.md).

> **Bajalo:** el APK de cada versión está en [Releases](https://github.com/valentinogalfre/galfredev-OS/releases/latest).
> Cómo instalarlo, más abajo.

Corre en un Fika P8 desde noviembre de 2026. Cada versión se prueba antes en emulador, con
Android 9 y 11, y con celulares simulados. No todo se vio todavía en el equipo: lo que falta
está en [`ROADMAP.md`](ROADMAP.md).

## Qué tiene

| Pantalla | Qué hace |
|---|---|
| Inicio | Ocho palabras grandes y, al lado, lo que importa de cada una: seguí viendo, apps recientes, recomendaciones |
| Apps | Grilla con búsqueda, favoritas, app principal y desinstalar |
| Cine | Netflix y compañía, servicios gratis, la pantalla del celular, y video, música, fotos y PDF desde la memoria, un pendrive o el celular. Retoma donde dejaste, con subtítulos |
| Tienda | 21 apps elegidas para proyector, bajadas de su fuente oficial y comprobadas antes de instalar |
| Claude | Hablale desde el celular y usa las apps por vos: abre, busca, escribe y le da reproducir. La respuesta sale en la pared |
| Juntada | Todos se suman desde su celular con un código: seis juegos, una fila de presentaciones, trivia que escribe Claude, votaciones y las cuentas de la casa |
| Pared | La hora en palabras, la hora grande o una retícula. Arranca sola si dejás de usarlo |
| Celular | Tu celular como control, trackpad y teclado de cualquier app, sin instalar nada |
| Ajustes | Lo del sistema que este equipo de verdad tiene, más tema, animaciones, temporizador y una prueba de un minuto que dice qué tan fluidos andan los juegos |

## Lo que no vas a ver en otro proyector

- **La cinta es el foco.** Hay una sola por pantalla. Se mueve con el control, tapa la
  pantalla en cada transición y lo que queda debajo se dibuja en carbón. El arranque
  construye el logo y le entrega esa misma cinta al inicio.
- **El celular sin app.** Escaneás un QR y listo: flechas, trackpad, abrir apps, texto,
  subir un archivo, mandar un enlace o preguntarle a Claude.
- **Claude usa las apps.** Le decís «abrí YouTube y poné música para programar» y lo hace:
  lee lo que hay en pantalla, mueve el puntero, toca, escribe y vuelve a mirar. En la pared se
  ve cada paso. Marca con la cinta la palabra que resume la respuesta.
- **Se le habla.** En el celular hay un botón de micrófono: decís el pedido, sale, y la
  respuesta también se escucha.
- **La juntada.** La pared como tablero y cada celular como control, sin instalar nada. Una
  trivia sobre el tema que quieran, votaciones, y quién le debe a quién al final del asado.
- **Una muestra de demos.** Cada uno se anota en la fila y manda su PDF, su imagen o su video
  desde el celular, o muestra su pantalla. Mientras presenta, la pared es suya: pasa las
  páginas, señala y pausa desde su celular, y nadie más la toca. Al final, aplausos y podio.
- **Una Tienda que sabe de proyectores.** Elige la variante de 32 o 64 bits, compara
  hashes y firmas, y avisa si tenés una versión con malware.
- **Calibración.** Patrones de foco, geometría y niveles para dejar bien la imagen.
- **Imagen en negro.** Apaga la imagen sin apagar el equipo. También se dispara con el
  temporizador o desde el celular.

## Los juegos

Cualquiera escanea el QR de la pared con el celular, pone su nombre y ya está jugando. No hay que
bajar ninguna app ni crearse una cuenta: solo hace falta estar en el mismo wifi que el proyector.
Juegan hasta ocho a la vez; en Enjambre, cuatro.

<p align="center"><img src="docs/media/gran-premio.jpg" width="640" alt="Gran Premio: la sala con el QR, la vista desde el celular y el podio"></p>

**Gran Premio.** Un remís, un colectivo, una mudanza y una moto por cuatro lugares de la Argentina, con
un tren, llamas, un aguacero o un viento bárbaro en el medio. La pared es la transmisión de la tele, con
cámaras que van a buscar la pelea más pareja; en el celular cada uno ve la carrera en 3D desde atrás de su
auto y maneja con un pulgar, o girando el teléfono, y un solo botón. Está contado en
[`docs/gran-premio.md`](docs/gran-premio.md).

**El picadito.** Fútbol de arriba, al estilo HaxBall. El celular es un trackpad que nace donde
apoyás el dedo, más un botón para patear. Los detalles están en [La juntada](#la-juntada).

**Data Center 2.0: Enjambre.** Cooperativo: el equipo limpia de bichos los cuatro sectores de un
datacenter, cada uno con su jefe. Cada héroe ataca solo; en el celular te movés, esquivás y elegís
las mejoras.

**Corte de luz.** Un edificio a oscuras, cinco pisos y un solo camino a la térmica: tu celular es la linterna,
y las sombras avanzan solo donde nadie alumbra. También puede jugar alguien de sombra.

**Patas para arriba.** Una carrera de un solo botón por un edificio donde cada toque da vuelta la gravedad,
la tuya y la de los muebles del cuarto.

**Noche de Kermés.** Diez puestos de feria y cuatro juegos relámpago. Cada uno arma su muñeco, apuesta en
secreto y junta fichas hasta el podio. Está contada entera en [`docs/kermes.md`](docs/kermes.md).

El launcher guarda las últimas 200 partidas en «Historial y récords», y cada uno se lleva la imagen
del podio en su celular.

Todos son páginas web dentro del APK (TypeScript, three.js y Vite, en [`game/`](game)), y la sala
que los conecta corre en el launcher. **Hacer un juego nuevo es, casi entero, escribir dos páginas**:
el paso a paso está en [`docs/juegos.md`](docs/juegos.md). Para probarlos sin proyector, en el
navegador de tu compu:

```sh
cd game && npm ci && npm run build && cd ..
scripts/juegos-en-la-compu.sh
```

## Con el control remoto

- Flechas: mueven la cinta.
- OK: abre. En el reproductor, pausa.
- Menú, o mantener OK sobre una app: principal, favorita, información y desinstalar. Sobre un
  servicio de Cine: actualizarlo, bajar su otra versión o sacarlo de la lista.
- Atrás: vuelve. En Claude, si está respondiendo, detiene la respuesta.

## Instalar en un proyector

El paso a paso completo está en [`docs/instalar.md`](docs/instalar.md). Lo corto, con ADB y desde la
carpeta donde bajaste el APK:

```sh
adb install galfredev-os-*.apk
adb shell cmd package set-home-activity ar.vale.projectorlauncher/.LauncherActivity
```

Antes de probar en un equipo, leé [`docs/proyectores.md`](docs/proyectores.md): hay cosas
que no conviene tocar. Dejá habilitado el inicio del fabricante, es la salida si algo falla.

**En un Fika P8 o un Chowa P8, no reinicies con Depuración USB activada:** se queda sin Wi-Fi
ni Bluetooth. La guía instala por pendrive y solo usa ADB si hace falta.

### Actualizar

Se instala a mano una sola vez. Después, el proyector se actualiza desde el control remoto:

1. Cuando sale una versión, el inicio avisa «Hay una versión nueva» en la Tienda y en Ajustes.
   También se puede buscar en **Ajustes → Buscar actualizaciones**.
2. Si el proyector no tiene internet, la misma pantalla lleva al wifi.
3. **Actualizar** baja el APK de [Releases](https://github.com/valentinogalfre/galfredev-OS/releases),
   comprueba su SHA-256 y que esté firmado con la misma clave que la copia instalada, y abre el
   instalador de Android. Se instala encima: las apps, los ajustes y la clave de Claude quedan.

No hace falta ADB ni Depuración USB, y el proyector no queda abierto a la red para recibir
instalaciones.

Las versiones oficiales se firman con una clave que solo está en los secretos del repo. Un APK
compilado en tu compu se firma con tu clave de depuración: anda igual, pero no se puede actualizar
encima de una versión oficial (ni al revés) sin desinstalar antes. La 1.3.0 es anterior a la clave
oficial: quien la tenga instala la última a mano una vez.

### Para que el celular maneje otras apps

Dentro de nuestras pantallas el celular funciona solo. Para manejar otras apps hay que dar
permiso de accesibilidad una vez, desde Celular. Forzar la detención de la app lo apaga y
hay que volver a darlo.

Con ese permiso, el trackpad dibuja un puntero sobre cualquier app. En Android 9 el toque llega
como un dedo de verdad, aunque el equipo no tenga pantalla táctil. En Android 11, Android cancela
esos gestos, así que el toque le pide la acción a la vista que está en ese punto, como un lector
de pantalla. Ahí, una parte de una app que no expone sus botones no responde al trackpad y quedan
las flechas.

### Para usar Claude

Necesitás una clave de API de Anthropic. Se carga en Claude, en Ajustes, o desde el celular
para no tipearla con el control. Cada pregunta se cobra en esa cuenta. La clave queda cifrada
en el equipo y nunca sale de ahí, salvo hacia la API.

**Para que maneje otras apps** hace falta el mismo permiso de Control total que usa el celular.
Con eso Claude tiene seis herramientas: ver la pantalla, tocar, escribir, apretar una tecla,
deslizar y esperar. No ve imágenes: Android 9 no deja sacar capturas, así que lee lo mismo que
un lector de pantalla, como una lista numerada. Lo que lee de esa pantalla se manda a la API de
Anthropic, y se puede apagar en los ajustes de Claude.

Hay cosas que no toca aunque se lo pidan, y están en el código y no solo en las instrucciones:
el instalador, los permisos, la tienda de Google y los ajustes del sistema, que puede abrir pero
no leer ni tocar. Tampoco escribe en campos de contraseña.
Una tarea se corta sola a los treinta pasos. Cada toque es un pedido a la API: buscar una
película y darle reproducir son unos diez, y tarda cerca de medio minuto.

**Para hablarle** desde el celular está el botón de micrófono de la pestaña Claude. El
navegador solo presta el micrófono a una página segura, y para eso el proyector la sirve también
por HTTPS, en el puerto 8696, con un certificado que firma él mismo. La primera vez el botón
lleva a esa versión en la misma pestaña: el navegador avisa una vez y hay que aceptarlo. Después
la página pasa sola. La transcripción la hace el celular, que prueba varias variantes del
castellano hasta dar con la que su navegador reconoce, y lee la respuesta en voz alta. Donde el
navegador no reconoce la voz, como Chrome en iPhone, el botón abre el teclado para dictar con su
micrófono: no hace falta cambiar de navegador ni pasar a la versión segura.

### La juntada

En la pantalla Juntada hay un código para los invitados. Con ese código solo se pide permiso:
cada uno pone su nombre y entra cuando el dueño lo deja pasar, desde su celular o en la pared.
Al aprobar se elige hasta dónde llega: la juntada sola, o también el control (flechas, puntero,
teclado y abrir apps, sin entrar a Celular, Ajustes ni Claude). Nadie más que el dueño le habla
a Claude, carga la clave, manda archivos o abre enlaces. El pase de cada celular se guarda como
huella, así que el archivo del equipo no sirve para entrar. La trivia la
arma el dueño, desde la pared, desde su celular o pidiéndosela a Claude. Las preguntas las
escribe Claude sobre el tema que elijan; sin clave o sin red, salen de un banco propio. La
respuesta correcta no viaja a los celulares hasta que la pregunta cierra. La gente y las
cuentas se guardan en el equipo; «Empezar de cero» borra todo, saca a los invitados y cambia
el código.

**El picadito** es fútbol de arriba, al estilo HaxBall: la cancha en la pared y cada celular un
jugador, con un trackpad que nace donde se apoya el dedo y el botón de patear. Se entra con el
QR, sin pedir permiso. Cada uno elige equipo (o mirar desde afuera) y las letras que lleva
encima. El primero en entrar lidera la sala: elige la cancha (chica, clásica o grande), el tiempo,
los goles para ganar y las camisetas, mezcla los equipos, pausa y sale. Un empate al final del
tiempo se define con gol de oro. Con el control del proyector, los lados cambian la cancha, OK
arranca o pausa y Atrás vuelve al launcher.

Las votaciones pueden ser con voto secreto y cerrarse solas a un tiempo; un empate se define
al azar. La trivia tiene dificultad, tiempo por pregunta, rachas y una última pregunta que vale
doble.

**Las presentaciones** son una fila. Cada invitado se anota y manda su archivo (PDF, imagen o
video), o avisa que va a mostrar su pantalla. Los archivos entran de a uno y en orden: si dos
mandan a la vez, el segundo espera, y cada uno queda en su propia carpeta. El dueño da los
turnos. Mientras alguien presenta, solo esa persona y el dueño manejan la pared: los invitados
con control quedan en espera hasta que termine. Cada turno puede tener un tiempo, que avisa y no
corta; al final hay aplausos, un voto del 1 al 5 y un podio.

## Compilar

Hace falta JDK 17 y el Android SDK con la plataforma 35 (Android Studio trae los dos). Para los
juegos, además, Node 22.18 o más nuevo.

```sh
./gradlew assembleDebug        # el APK queda en app/build/outputs/apk/debug/
./gradlew testDebugUnitTest    # 521 tests de contrato
./gradlew lintDebug            # los errores frenan la compilación

cd game
npm test                       # los tests de los juegos
npm run pack                   # compila los juegos y los copia adentro del APK
```

Los juegos ya compilados viven en `app/src/main/assets/carrera/`, así que el APK se arma solo con
Gradle, sin Node.

El proyecto no usa AndroidX a propósito: solo el framework y Kotlin, para que arranque
rápido en equipos con 1 GB de RAM.

## Probar

| Qué | Cómo |
|---|---|
| Recorrido en emulador | `scripts/emulator-smoke.sh <apk> <carpeta>`. Falla si algo se cierra solo o si la cinta no está donde debe |
| Los juegos sin proyector | `scripts/juegos-en-la-compu.sh`. La misma sala del launcher en tu compu; cada pestaña es un celular |
| Claude sin gastar | `python3 scripts/fake_claude.py`, un servidor de mentira. Solo lo acepta la versión de depuración. Con «contactos» maneja otra app paso a paso, y con «trivia» arma una |
| Catálogo de la Tienda | `python3 scripts/store/check_catalog.py --token "$(gh auth token)"` resuelve las 21 apps contra sus fuentes |

El CI compila, corre los tests y lint, prueba los juegos y hace el recorrido en un emulador de TV
a 1080p. Una vez por semana revisa que el catálogo siga resolviendo.

## La marca

Todo sale del Kit de marca v2. No se dibuja nada a mano:

```sh
python3 scripts/brand/build_fonts.py   # Archivo, Instrument Sans y Geist Mono
python3 scripts/brand/build_logo.py "<carpeta 01_Logo del kit>"
python3 scripts/brand/build_icons.py   # íconos de línea, trazo 1,7
```

`scripts/brand/build_bootanimation.py` genera la animación de arranque del sistema, solo
para equipos con root.

Las reglas que más se rompen sin querer: una sola cinta por pantalla, la cinta nunca indica
un estado, y arriba de la cinta solo va carbón.

## El código

| Carpeta | Qué hay |
|---|---|
| `ui/` | Base de las pantallas, cinta, arranque, teclado, paneles |
| `apps/`, `media/`, `store/`, `wall/` | Una pantalla o módulo cada una |
| `device/` | Lo del equipo: funciones del fabricante, temporizador, calibración |
| `claude/` | Protocolo de la API, sesión, herramientas, clave, lectura y manejo de otras apps |
| `juntada/` | Presentaciones, trivia, votación y cuentas; la pantalla de la pared y el banco de preguntas |
| `carrera/` | La sala que conecta la pared con los celulares, y las pantallas de los seis juegos y del historial |
| `remote/` | Servidor HTTP y HTTPS, emparejado, invitados, control por accesibilidad |
| `game/` (fuera de `app/`) | Los juegos: TypeScript, three.js y Vite |

Más detalle en el [diseño](docs/diseno.md), en [cómo hacer un juego](docs/juegos.md), en
[qué apps conviene instalar](docs/apps.md) y en las
[notas de firmware](docs/proyectores.md).

## Lo que no hace

- Trapecio, foco, lámpara y entrada HDMI son del firmware de cada fabricante. Si el equipo
  trae esas pantallas, las encontramos y las abrimos. No las podemos reemplazar.
- La animación de arranque del sistema necesita root. La nuestra arranca después.
- Netflix, Prime Video, Disney+ y HBO Max no están pensadas para estos equipos. Algunos las
  traen de fábrica. Cine las actualiza o las busca en Aurora Store, en su versión de TV o de
  celular, y el celular las maneja, pero pueden verse en baja calidad o no abrir. Si querés
  buena imagen, conectá un Google TV Streamer o un Fire TV Stick por HDMI.
- Duplicar la pantalla del celular sirve para YouTube, fotos, la web y una demo. Los servicios
  pagos salen en negro: lo bloquean ellos. El proyector no es un Chromecast.
- La conexión con el celular es HTTP dentro de tu red, sin cifrar. Usala en una red de confianza.
  La versión por HTTPS existe para el micrófono, y su certificado no lo avala nadie.
- Claude no ve la imagen. Si una app no describe sus botones, o es un video a pantalla
  completa, no tiene qué leer. Tampoco puede confirmar que algo se esté reproduciendo.
- Netflix se cierra sola en los emuladores, así que ahí Claude se probó con otras apps. Que
  busque y reproduzca en el Netflix del proyector falta comprobarlo en el equipo.

## Sumate

Todo suma: un juego nuevo, una pantalla, probarlo en otro proyector y contar cómo anduvo, o
arreglar un texto. Lo que queda por hacer está en [`ROADMAP.md`](ROADMAP.md) y en los
[issues](https://github.com/valentinogalfre/galfredev-OS/issues).

- [Cómo sumarte](CONTRIBUTING.md): el entorno, las reglas de la casa y cómo mandar un pull request.
  Lo que se mergea a `main` llega a los proyectores con la próxima versión, sin que nadie tenga que
  reinstalar.
- [Cómo hacer un juego](docs/juegos.md).
- [Código de convivencia](CODE_OF_CONDUCT.md) y [seguridad](SECURITY.md).

## Licencia

[MIT](LICENSE): podés usarlo, cambiarlo y redistribuirlo, también en un producto, siempre que quede
el aviso de copyright. Las tipografías (OFL) y los logos de terceros tienen su propia licencia, y las
marcas que aparecen en los juegos son de sus dueños. El resumen está en [`NOTICE`](NOTICE) y el detalle
en [`game/CREDITS.md`](game/CREDITS.md) y en `app/src/main/assets/licenses/`.

## In English

galfredev OS is an open-source home screen for cheap Android projectors (Fika P8, HY300 and similar).
It is a single APK, not a ROM. It turns the wall into a party console: anyone on the same Wi-Fi
scans a QR code with their phone and plays, with no app to install. There are six games: a 3D racing
game where the wall works as the TV broadcast and each phone shows your own car, a top-down football
game in the style of HaxBall, a co-op survivor, a top-down horde shooter, a one-button gravity runner
and a carnival of minigames. Up to eight people play at once. It also has a cinema hub, an app store tuned
for projectors, the phone as a remote and keyboard, and Claude built in to operate other apps for
you.

After the first install it updates itself from this repo's releases (Settings → Buscar
actualizaciones): it checks the SHA-256 and that the APK is signed with the same key as the
installed copy. The UI and docs are in Spanish, and contributions in English are welcome. Build it with
`./gradlew assembleDebug` (JDK 17 and Android SDK 35). To write a new game, see
[`docs/juegos.md`](docs/juegos.md): each game is a wall page plus a phone page in `game/`, talking
through a small message relay that runs inside the launcher.

---

Hecho por [Valentino Galfré](https://github.com/valentinogalfre) · [galfredev.com](https://galfredev.com) · Río Tercero, Córdoba
