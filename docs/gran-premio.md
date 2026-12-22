# Gran Premio

Una carrera por cuatro lugares de la Argentina, con lo que hay a mano: un remís, un colectivo, un camión de mudanza y
una moto de reparto. Juegan de 1 a 8, cada uno desde su celular; si falta gente, corren los vecinos.

![La sala, la carrera desde el celular y el podio](media/gran-premio.jpg)

## Cómo se juega

| Mano | Qué hace |
|---|---|
| Izquierda | Doblar, deslizando el pulgar de lado a lado. O girando el celular como un volante, si se elige en la sala |
| Derecha, mantener | Juntar turbo. Si además doblás, el auto derrapa y junta más rápido |
| Derecha, soltar | El turbo que hayas juntado: blanco, amarillo o rojo |
| Derecha, toque corto | La bocina. A las llamas las apura |

El auto acelera solo. Apretar justo con el «¡ya!» larga con turbo; apretar mucho antes lo ahoga.

Cada celular dibuja la carrera en 3D desde atrás de su auto. La pared es la transmisión: con una sola persona se queda
atrás de ella, así que también se puede jugar mirando la pared; con dos o más busca la pelea más pareja y corta entre
cámaras (atrás, al costado, de frente, helicóptero y la de la meta).

## Los vehículos

| Vehículo | Lo suyo | Lo que le cuesta |
|---|---|---|
| El remís | Dobla y junta turbo mejor que nadie | Nada en especial: es el de todos los días |
| El colectivo | Al que toca lo corre de la ruta | Tarda en levantar y dobla ancho |
| La mudanza | Ni la banquina ni las llamas lo frenan | Arranca lento |
| La moto | Pasa por cualquier lado, sale disparada y le saca más jugo a ir pegada atrás de otro | Cualquier choque la manda lejos |

Ninguno es mejor: `node tools/premio/balance.ts 20` corre veinte carreras de bots por circuito y dice cuánto gana cada uno.

## Los circuitos

| Circuito | Cómo es | La sorpresa |
|---|---|---|
| La Costanera | Río, edificios y jacarandás | El tren: baja la barrera. Se espera, o se salta por la rampa |
| La Selva | Tierra colorada y un salto por la cascada | El aguacero, que deja charcos |
| La Puna | Atardecer entre cardones | Las llamas cruzan la ruta |
| El Fin del Mundo | De noche, con nieve y un faro | El viento empuja para un lado |

Se corre una carrera sola, a 2, 3 o 5 vueltas, o el Gran Premio: los cuatro seguidos, por puntos (10, 8, 6, 5, 4, 3, 2 y 1).
La mejor vuelta de una persona en cada circuito queda guardada.

## Nadie se queda mirando

- El que entra con la carrera empezada agarra el volante de un vecino, en el lugar en que venga, y hereda sus puntos.
- El que ya llegó pasa a la tribuna: puede alentar a alguien, que sale con envión, o tirarle una goma adelante.
- A quien se le corta el wifi lo maneja un vecino hasta que vuelva.
- La carrera cierra tres segundos después de que llegó la última persona, o 26 después de la primera.

## Cómo está hecho

| Archivo (`game/src/premio/`) | Qué hace |
|---|---|
| `sim.ts` | La carrera entera sin dibujar nada, a 60 pasos por segundo, con una semilla: la misma da la misma carrera |
| `pista.ts`, `circuitos/trazados.ts` | Cada circuito es una lista de rectas y curvas con su altura. Todo se mide en metros por la ruta (`s`) y hacia el costado (`d`) |
| `circuitos/afiches.ts`, `tinta.ts` | Los colores de cada lugar. No hay texturas ni luces: cada cara lleva una de las pocas tintas de su afiche |
| `mundo.ts`, `obra.ts` | Levanta el terreno, la ruta y todo lo de los costados, y lo parte en tramos para dibujar solo los que se ven |
| `vista.ts` | Dibuja un cuadro. La usan igual la pared y el celular |
| `transmision.ts`, `camara.ts` | Las cámaras de la pared y la de atrás del auto |
| `cuadro.ts`, `reproductor.ts` | Un instante de la carrera en unos 250 caracteres, y cómo el celular lo vuelve un movimiento parejo aunque el wifi tiemble |
| `pared.ts`, `carteles.ts` | La sala, la copa, los avisos y el podio |
| `celular.ts`, `ventana.ts` | El mando y su vista en 3D |
| `copa.ts`, `titulos.ts` | Los puntos, los récords y el título de cada uno al final |

Los 46 modelos salen de `tools/premio/modelos.py`, con Blender (`blender -b -P tools/premio/modelos.py -- src/assets/premio.bin`),
y pesan 500 kB en total. Los sonidos y las cuatro músicas (cuarteto, chamamé, carnavalito y milonga) los escribe
`tools/sonido/premio.mjs`.

Para mirarlo sin celulares: `index.html?demo&n=4&c=puna&t=20` larga con cuatro personas de mentira en la Puna, a los veinte
segundos. `?demo=sala` se queda en la sala, `&copa` corre los cuatro y `&uno&n=1` muestra la cámara de cuando juega uno solo.
