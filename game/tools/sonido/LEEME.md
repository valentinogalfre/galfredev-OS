# Los sonidos de los juegos

Ninguno es una grabación: los escriben los programas de esta carpeta, con cuentas.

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

## Gran Premio, Corte de luz, Patas para arriba y Noche de Kermés

`tools/sonido/premio.mjs`, `corte.mjs`, `patas.mjs` y `kermes.mjs` arman cada uno su `.ogg` con su tabla. A diferencia de los
anteriores van comprimidos en Vorbis, que pesa la octava parte y lo entiende el navegador del proyector; por eso hace
falta tener `ffmpeg`. Para rehacerlos, desde `game`:

    node tools/sonido/premio.mjs
    node tools/sonido/corte.mjs
    node tools/sonido/patas.mjs
    node tools/sonido/kermes.mjs

La tabla lleva la huella de los sonidos sin comprimir. `src/sonidos.test.ts` los vuelve a calcular y avisa si la huella
no coincide, así que nunca queda un archivo viejo sin que se note.
