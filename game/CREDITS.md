# Créditos

## Auto

`src/assets/car.glb` deriva de **Car Concept**, del repositorio
[glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept)
de Khronos Group, publicado bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Ese modelo parte a su vez de un modelo de dominio público de Unity Fan.

Cambios hechos acá: se quitaron el interior y las piezas chicas, se redujo la malla a unos
46 mil triángulos (17 mil en la versión liviana), se unieron las piezas por material y quedó una sola textura de oclusión.
El paso está en `tools/car/build.mjs` y se repite con el `CarConcept.glb` original al lado:

```sh
cd tools/car && npm install && npm run build
```

## Deportivo y Coupé

`src/assets/car-deportivo.glb` y `src/assets/car-coupe.glb` son los modelos **Sports Car** de
[Quaternius](https://quaternius.com), bajados de poly.pizza
([deportivo](https://poly.pizza/m/1mkmFkAz5v), [coupé](https://poly.pizza/m/OyqKvX9xNh)) y publicados en dominio
público ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)).

Cambios hechos acá: los materiales pasaron a llamarse por lo que son, quedó una sola rueda (de ella el juego saca
dónde van las cuatro) y el auto se llevó al largo del auto de la carrera. El paso está en `tools/car/adaptar.py`:

```sh
python3 tools/car/adaptar.py bajado.glb src/assets/car-deportivo.glb
```

## Sonido

Las grabaciones de `src/assets/sonido.wav` son de freesound.org, en dominio público (CC0 1.0). La lista y cómo
rehacer el archivo están en `tools/sonido/LEEME.md`.

**Boxhead: Horda.** Banco mono local de 24 kHz, recortado, mezclado y normalizado para el parlante del proyector:

- [Gunshot Sounds](https://opengameart.org/content/gunshot-sounds), © 2009 Vincent Sevedge (Tabasco). La ficha indica CC0 pero el ZIP incluye **[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)**. Conservamos la atribución, también visible en la sala del celular. Cuatro fragmentos adaptados, no ráfagas pregrabadas.
- Voces de [Zombies Sound Pack](https://opengameart.org/content/zombies-sound-pack), artisticdude, CC0.
- [Synthesized explosion](https://opengameart.org/content/synthesized-explosion) y [Dull explosion](https://opengameart.org/content/dull-explosion), Iwan Gabovitch (qubodup), CC0. Capas con el ripio, aire y metal del banco de Carrera.
- Para regenerar: guardar `sounds.zip`, `zombies.zip`, `synthetic_explosion_1.flac` y `explosion_dull.flac` de esas fichas en una carpeta y, desde `game`, ejecutar `python3 tools/sonido/horda.py CARPETA`. No se descargan archivos durante la compilación ni al jugar.

### Galería tech de la Juntada

Ambientación de fans, no patrocinio ni afiliación. El atlas local conserva la rotulación de cada marca; los logos y marcas siguen siendo de sus respectivos titulares. No se cargan recursos remotos al jugar.

- [Claude](https://claude.com/), [Grok](https://grok.com/) y [Devin](https://devin.ai/): artes vectoriales de las cabeceras oficiales.
- [Supabase](https://supabase.com/brand-assets) y [Vercel, Next.js, Turborepo](https://vercel.com/geist/brands): logotipos de los kits oficiales.
- Codex: [símbolo de OpenAI](https://developers.openai.com/images/codex/icons/app-homepage-logo.svg) y [rotulación de la página oficial](https://images.ctfassets.net/8su2tbn87fck/1AFmJlFiOIpmqlLkWyw9oR/2a2e9319ad785a14078b6c6e5f650269/codex-og-image.png).
- [Godot Engine](https://godotengine.org/press/): logo de Andrea Calabró, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Conversión a mapa de bits.
- galfredev: archivo del kit de marca del propio launcher.

## Noche de Kermés

Los modelos de `src/assets/kermes.glb` (la plaza, los puestos, los muñecos y sus peinados, gorros y accesorios) están
hechos para este juego con el script `tools/kermes/modelos.py`. Las diez láminas de `tools/kermes/tex/`, de las que
sale el atlas `src/assets/kermes-atlas.jpg`, se generaron con un modelo de imágenes para este juego. Los sonidos y la
música se sintetizan al jugar. Los nombres de marcas en los carteles de los puestos son ambientación de fans, como en
la galería de la Juntada: no hay patrocinio ni afiliación.
