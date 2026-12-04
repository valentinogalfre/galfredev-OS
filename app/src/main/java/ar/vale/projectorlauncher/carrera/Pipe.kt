package ar.vale.projectorlauncher.carrera

import ar.vale.projectorlauncher.remote.Channel
import java.util.concurrent.LinkedBlockingQueue

/**
 * El canal de la pared con la sala. La pared corre en el mismo proceso que la sala, así que no
 * hay red de por medio: la página deja sus mensajes con [push] y se lleva los suyos con [drain],
 * una vez por cuadro. Si la página deja de pasar a buscarlos, el canal se cierra y ella abre otro.
 */
class Pipe(private val limit: Int = LIMIT) : Channel {

    private val incoming = LinkedBlockingQueue<String>(limit)
    private val outgoing = ArrayList<String>()
    /** Índice del último mensaje de entrada (`"t":"in"`) pendiente por jugador, para no apilar palancas viejas. */
    private val lastInput = HashMap<Int, Int>()
    @Volatile private var closed = false

    fun push(text: String) {
        if (!closed && !incoming.offer(text)) close()
    }

    /** Lo que la sala dejó para la pared, como una lista JSON. `null` si el canal ya no sirve. */
    fun drain(): String? = synchronized(outgoing) {
        if (closed) return null
        if (outgoing.isEmpty()) return "[]"
        val all = outgoing.joinToString(",", "[", "]")
        outgoing.clear()
        lastInput.clear()
        all
    }

    override fun read(): String? {
        if (closed) return null
        val next = incoming.take()
        return if (next === END) null else next
    }

    override fun send(text: String): Boolean = synchronized(outgoing) {
        if (closed) return false
        val inputKey = inputPlayerKey(text)
        if (inputKey != 0) {
            val idx = lastInput[inputKey]
            if (idx != null && idx < outgoing.size && sameButtons(outgoing[idx], text)) {
                outgoing[idx] = text
                return true
            }
        }
        if (outgoing.size >= limit) {
            close()
            return false
        }
        if (inputKey != 0) lastInput[inputKey] = outgoing.size
        outgoing.add(text)
        true
    }

    override fun close() {
        closed = true
        incoming.clear()
        incoming.offer(END)
    }

    private companion object {
        const val LIMIT = 1024

        /** Marca de fin: se compara por identidad, así que ningún mensaje puede hacerse pasar por ella. */
        val END = String(charArrayOf('f', 'i', 'n'))

        /** Devuelve el id (>0) si es un mensaje `"t":"in"` de un jugador, o 0 en otro caso. */
        fun inputPlayerKey(text: String): Int {
            if (!text.contains("\"t\":\"in\"")) return 0
            val k = text.indexOf("\"id\":")
            if (k < 0) return 0
            var id = 0
            var i = k + 5
            while (i < text.length) {
                val c = text[i]
                if (c in '0'..'9') {
                    id = id * 10 + (c - '0')
                    i++
                } else break
            }
            return id
        }

        /** Solo reemplaza un `"in"` previo si no cambió el estado de ningún botón (`b`, `n`, `k`, `m`). */
        fun sameButtons(prev: String, next: String): Boolean =
            boolAt(prev, "\"b\":") == boolAt(next, "\"b\":") &&
                boolAt(prev, "\"n\":") == boolAt(next, "\"n\":") &&
                boolAt(prev, "\"k\":") == boolAt(next, "\"k\":") &&
                boolAt(prev, "\"m\":") == boolAt(next, "\"m\":")

        fun boolAt(text: String, key: String): Int {
            val k = text.indexOf(key)
            if (k < 0 || k + key.length >= text.length) return -1
            return if (text[k + key.length] == 't') 1 else 0
        }
    }
}
