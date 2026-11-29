package ar.vale.projectorlauncher

import ar.vale.projectorlauncher.carrera.Carrera
import ar.vale.projectorlauncher.carrera.CarreraActivity
import ar.vale.projectorlauncher.carrera.CarreraFiles
import ar.vale.projectorlauncher.remote.HttpResponse
import ar.vale.projectorlauncher.remote.Pairing
import ar.vale.projectorlauncher.remote.RemoteServer
import ar.vale.projectorlauncher.remote.Router
import java.io.File

/**
 * El servidor del launcher corriendo en una computadora, para probar la carrera y el fútbol enteros en un
 * navegador sin un proyector: el mismo WebSocket y la misma sala, con los archivos de `game/dist`.
 * Uso: `CarreraDevServer <carpeta dist> [dirección para el QR]`.
 */
fun main(args: Array<String>) {
    val dist = File(args.getOrElse(0) { "game/dist" }).canonicalFile
    val carrera = Carrera()
    val router = Router(Pairing("t".repeat(48), {}), FakeDevice(), race = carrera::serve) { path ->
        val file = File(dist, path.removePrefix("/carrera/")).canonicalFile
        val type = CarreraFiles.TYPES[file.extension]
        if (!path.startsWith("/carrera/") || !file.startsWith(dist) || !file.isFile || type == null) null
        else HttpResponse(200, type, bytes = file.readBytes(), policy = HttpResponse.GAME_POLICY)
    }
    val port = RemoteServer(router).start()
    val room = carrera.open()
    val join = "http://${args.getOrElse(1) { "127.0.0.1" }}:$port/carrera/volante.html#r=${room.code}"
    println("PARED http://127.0.0.1:$port/carrera/index.html#s=${room.hostSecret}&tls=0&qr=${CarreraActivity.qr(join)}")
    println("VOLANTE $join")
    val play = "http://${args.getOrElse(1) { "127.0.0.1" }}:$port/carrera/jugador.html#r=${room.code}"
    println("FUTBOL http://127.0.0.1:$port/carrera/futbol.html#s=${room.hostSecret}&tls=0&qr=${CarreraActivity.qr(play)}")
    println("JUGADOR $play")
    val grav = "http://${args.getOrElse(1) { "127.0.0.1" }}:$port/carrera/gravedad-celu.html#r=${room.code}"
    println("GRAVEDAD http://127.0.0.1:$port/carrera/gravedad.html#s=${room.hostSecret}&tls=0&qr=${CarreraActivity.qr(grav)}")
    println("GRAVEDAD_CELU $grav")
    val box = "http://${args.getOrElse(1) { "127.0.0.1" }}:$port/carrera/boxhead-celu.html#r=${room.code}"
    println("BOXHEAD http://127.0.0.1:$port/carrera/boxhead.html#s=${room.hostSecret}&tls=0&qr=${CarreraActivity.qr(box)}")
    println("BOXHEAD_CELU $box")
    val swarm = "http://${args.getOrElse(1) { "127.0.0.1" }}:$port/carrera/enjambre-celu.html#r=${room.code}"
    println("ENJAMBRE http://127.0.0.1:$port/carrera/enjambre.html#s=${room.hostSecret}&tls=0&qr=${CarreraActivity.qr(swarm)}")
    println("ENJAMBRE_CELU $swarm")
    val fair = "http://${args.getOrElse(1) { "127.0.0.1" }}:$port/carrera/kermes-celu.html#r=${room.code}"
    println("KERMES http://127.0.0.1:$port/carrera/kermes.html#s=${room.hostSecret}&tls=0&qr=${CarreraActivity.qr(fair)}")
    println("KERMES_CELU $fair")
    Thread.currentThread().join()
}
