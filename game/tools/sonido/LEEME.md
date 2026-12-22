# El sonido de la carrera

`src/assets/sonido.wav` es un solo archivo con todas las grabaciones, una detrás de otra, y `src/assets/sonido.ts`
dice dónde empieza y termina cada una. Los dos los escribe `armar.py`; no se editan a mano.

Todas las grabaciones son de freesound.org y están en dominio público (CC0), así que pueden ir dentro del APK sin
atribución. Igual quedan anotadas, para poder rehacer el archivo:

| Archivo | Qué es | Sonido | Autor |
|---|---|---|---|
| `dyno.wav` | Motor: un auto subiendo de vueltas en banco de pruebas | [496171](https://freesound.org/s/496171/) | editboy2 |
| `614627.wav` | Gomas chillando | [614627](https://freesound.org/s/614627/) | johnnydekk |
| `341069.wav` | Banquina: camino de ripio | [341069](https://freesound.org/s/341069/) | seth-m |
| `332056.wav` | Golpe corto | [332056](https://freesound.org/s/332056/) | qubodup |
| `332058.wav` | Golpe mediano | [332058](https://freesound.org/s/332058/) | qubodup |
| `592388.wav` | Choque fuerte, con vidrios | [592388](https://freesound.org/s/592388/) | magnuswaker |
| `404333.wav` | Nitro | [404333](https://freesound.org/s/404333/) | strexet |

Para rehacerlo: bajar cada sonido, pasarlo a mono a 22050 Hz con el nombre de la tabla
(`ffmpeg -i bajado.mp3 -ac 1 -ar 22050 dyno.wav`) y correr, con numpy y scipy instalados:

```sh
python3 tools/sonido/armar.py <carpeta> src/assets/sonido.wav src/assets/sonido.ts
```

La cuenta regresiva y los avisos de vuelta, llegada y elástico no son grabaciones: son tonos, como los de un semáforo
de largada, y los hace `src/audio.ts`.

## Enjambre

Los sonidos de Data Center 2.0: Enjambre no usan grabaciones: salen de cuentas (campanas de FM, ruido filtrado, una
sala chica) y quedan armados en `src/assets/enjambre.wav`, con la tabla en `src/assets/enjambre-clips.ts`. Para
rehacerlos después de tocar `tools/sonido/enjambre.mjs`, desde `game`:

    node tools/sonido/enjambre.mjs

El resultado es siempre el mismo, y `src/sonidos.test.ts` avisa si el archivo quedó viejo.

## Picadito

Igual que Enjambre: `tools/sonido/juegos.mjs` arma `futbol.wav` en `src/assets`, con su tabla. Las piezas comunes (voces, ruido filtrado, sala, armado del archivo) están en
`tools/sonido/sinte.mjs`. Para rehacerlo, desde `game`:

    node tools/sonido/juegos.mjs

`src/sonidos.test.ts` avisa si algún archivo quedó viejo, satura, queda mudo o corta en seco.

## Corte de luz, Patas para arriba y Noche de Kermés

`tools/sonido/corte.mjs`, `patas.mjs` y `kermes.mjs` arman `corte.ogg`, `patas.ogg` y `kermes.ogg` con sus tablas. A diferencia de los
anteriores van comprimidos en Vorbis, que pesa la octava parte y lo entiende el navegador del proyector; por eso hace
falta tener `ffmpeg`. Para rehacerlos, desde `game`:

    node tools/sonido/corte.mjs
    node tools/sonido/patas.mjs
    node tools/sonido/kermes.mjs

La tabla lleva la huella de los sonidos sin comprimir. `src/sonidos.test.ts` los vuelve a calcular y avisa si la huella
no coincide, así que nunca queda un archivo viejo sin que se note.
