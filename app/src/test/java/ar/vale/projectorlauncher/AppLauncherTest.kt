package ar.vale.projectorlauncher

import android.content.Intent
import ar.vale.projectorlauncher.apps.AppLauncher
import ar.vale.projectorlauncher.apps.AppLauncher.Hint
import ar.vale.projectorlauncher.ui.Device
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** Abrir las apps de los demás: por qué puerta, cuándo sola, y qué se hace si se cierra enseguida. */
class AppLauncherTest {

    @Test
    fun `contrato - con control remoto una app con dos puertas se abre por la de TV`() {
        assertEquals(Intent.CATEGORY_LEANBACK_LAUNCHER, AppRepository.entries(remoteOnly = true).first())
        // Una que trae solo la de celular se abre igual.
        assertTrue(Intent.CATEGORY_LAUNCHER in AppRepository.entries(remoteOnly = true))
        assertEquals(Intent.CATEGORY_LAUNCHER, AppRepository.entries(remoteOnly = false).first())
    }

    @Test
    fun `contrato - si se eligio la pantalla de celular se respeta aunque haya control remoto`() {
        assertEquals(Intent.CATEGORY_LAUNCHER, AppRepository.entries(remoteOnly = true, phone = true).first())
    }

    @Test
    fun `contrato - volver enseguida cuenta como que no abrio, y volver de ver algo no`() {
        assertTrue(AppLauncher.bounced(openedAt = 1_000, now = 5_000))
        assertFalse(AppLauncher.bounced(openedAt = 1_000, now = 1_000 + AppLauncher.QUICK_MS))
        // El reloj volvió a empezar: el equipo se apagó con el servicio abierto.
        assertFalse(AppLauncher.bounced(openedAt = 900_000, now = 4_000))
    }

    @Test
    fun `contrato - la primera vez se avisa y la segunda se muestran las salidas`() {
        assertEquals(Hint.NONE, AppLauncher.hint(0, worked = false))
        assertEquals(Hint.TIP, AppLauncher.hint(1, worked = false))
        assertEquals(Hint.FIX, AppLauncher.hint(2, worked = false))
    }

    @Test
    fun `contrato - un servicio que ya anduvo no molesta por entrar y salir una vez`() {
        assertEquals(Hint.NONE, AppLauncher.hint(1, worked = true))
        assertEquals(Hint.TIP, AppLauncher.hint(2, worked = true))
        assertEquals(Hint.TIP, AppLauncher.hint(9, worked = true))
    }

    @Test
    fun `contrato - la app principal se abre una sola vez por encendido`() {
        fun due(enabled: Boolean = true, count: Int = 7, last: Int = 6, opened: Boolean = false, up: Long = 40_000) =
            Device.autoLaunchDue(enabled, count, last, opened, up)
        assertTrue(due())
        assertFalse("apagada", due(enabled = false))
        assertFalse("ya se abrió en este encendido", due(last = 7))
        assertFalse("ya la abrió este proceso", due(opened = true))
        assertFalse("el equipo lleva horas prendido", due(up = 3 * 60 * 60_000L))
    }

    @Test
    fun `contrato - sin contador de encendidos alcanza con que se haya prendido recien`() {
        assertTrue(Device.autoLaunchDue(true, -1, -1, false, 40_000))
        assertFalse(Device.autoLaunchDue(true, -1, -1, true, 40_000))
        assertFalse(Device.autoLaunchDue(true, -1, -1, false, 60 * 60_000L))
    }

    @Test
    fun `contrato - un control Bluetooth que se reconecta no rehace ninguna pantalla`() {
        val manifest = File("src/main/AndroidManifest.xml").readText()
        val activities = Regex("<activity\\b[^>]*>").findAll(manifest).map { it.value }.toList()
        assertTrue(activities.size > 10)
        for (activity in activities) {
            val name = Regex("android:name=\"([^\"]+)\"").find(activity)!!.groupValues[1]
            val handled = Regex("android:configChanges=\"([^\"]+)\"").find(activity)?.groupValues?.get(1).orEmpty().split('|')
            for (change in listOf("keyboard", "keyboardHidden", "navigation", "touchscreen")) {
                assertTrue("$name se rehace con $change", change in handled)
            }
        }
    }
}
