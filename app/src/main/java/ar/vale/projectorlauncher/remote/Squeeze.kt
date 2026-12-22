package ar.vale.projectorlauncher.remote

import java.io.ByteArrayOutputStream
import java.util.zip.GZIPOutputStream

/**
 * Los archivos de las páginas, comprimidos. El motor 3D baja a la cuarta parte, y con varios celulares
 * entrando a la vez se nota. Se guarda lo ya comprimido, con un tope: estos equipos tienen 1 GB.
 */
class Squeeze(private val limit: Int = LIMIT) {

    private val kept = LinkedHashMap<String, ByteArray>(16, 0.75f, true)
    private var size = 0

    @Synchronized
    fun of(name: String, bytes: ByteArray): ByteArray {
        kept[name]?.let { return it }
        val out = ByteArrayOutputStream(bytes.size / 3)
        GZIPOutputStream(out).use { it.write(bytes) }
        val small = out.toByteArray()
        kept[name] = small
        size += small.size
        val oldest = kept.entries.iterator()
        while (size > limit && oldest.hasNext()) {
            size -= oldest.next().value.size
            oldest.remove()
        }
        return small
    }

    companion object {
        private const val LIMIT = 1024 * 1024

        /** Los sonidos y las fotos quedan como están: unos son pocos pedidos y otras ya vienen comprimidas. */
        fun worth(name: String, bytes: Int): Boolean =
            bytes in 1024..(2 * 1024 * 1024) && name.substringAfterLast('.') in setOf("html", "js", "css", "svg", "glb", "bin", "ttf")
    }
}
