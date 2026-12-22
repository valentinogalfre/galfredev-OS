package ar.vale.projectorlauncher

import ar.vale.projectorlauncher.carrera.CarreraFiles
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class GameAssetsTest {
    @Test
    fun `cada recurso empaquetado tiene nombre y tipo que acepta el servidor del proyector`() {
        val root = File("src/main/assets/carrera")
        val files = root.walkTopDown().filter { it.isFile }.toList()
        assertTrue(files.any { it.name.startsWith("gallery-") && it.extension == "png" })
        for (juego in listOf("corte", "patas")) assertTrue(files.any { it.name.startsWith("$juego-") && it.extension == "ogg" })
        assertEquals("audio/wav", CarreraFiles.TYPES["wav"])
        assertEquals("audio/ogg", CarreraFiles.TYPES["ogg"])
        assertEquals("image/png", CarreraFiles.TYPES["png"])
        assertEquals("image/jpeg", CarreraFiles.TYPES["jpg"])
        for (file in files) {
            val path = file.relativeTo(root).invariantSeparatorsPath
            assertTrue(path, CarreraFiles.NAME.matches(path))
            assertTrue(path, file.extension in CarreraFiles.TYPES)
        }
    }
}
