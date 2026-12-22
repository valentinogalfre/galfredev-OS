package ar.vale.projectorlauncher.store

import android.view.View
import ar.vale.projectorlauncher.ApkInstaller
import ar.vale.projectorlauncher.R
import ar.vale.projectorlauncher.ui.GdActivity
import ar.vale.projectorlauncher.ui.LineProgress
import ar.vale.projectorlauncher.ui.Notice
import java.io.File

/**
 * Bajar un APK y dejarlo en el instalador del sistema. Lo comparten la ficha de la Tienda y la
 * actualización. El permiso para instalar se pide antes de bajar: enterarse al final hacía bajar
 * todo dos veces. Al volver de darlo, sigue solo.
 */
class InstallFlow(
    private val activity: GdActivity,
    private val line: LineProgress,
    private val fetch: (progress: (Float?) -> Unit, cancelled: () -> Boolean) -> File,
    /** Cambió algo que la pantalla muestra. Recibe true si el instalador acaba de quedar abierto. */
    private val changed: (installing: Boolean) -> Unit,
    private val message: (Throwable) -> String
) {
    var working = false
        private set

    @Volatile private var cancelled = false
    private var asked = false
    private var waiting: File? = null
    private var lastShown = 0L

    fun start() {
        if (working) return
        if (!ApkInstaller.allowed(activity)) {
            asked = ApkInstaller.askPermission(activity)
            return
        }
        working = true
        line.value = 0f
        line.visibility = View.VISIBLE
        changed(false)
        Thread({
            val result = runCatching { fetch(::onProgress) { cancelled } }
            activity.runOnUiThread {
                if (activity.isDestroyed) return@runOnUiThread
                working = false
                line.visibility = View.INVISIBLE
                changed(false)
                result.onSuccess(::open).onFailure { Notice.show(activity, message(it), Notice.Kind.ERROR) }
            }
        }, "gd-descarga").start()
    }

    /** Con otra app delante, Android no deja abrir pantallas desde atrás: espera a que se vuelva acá. */
    private fun open(file: File) {
        if (GdActivity.current !== activity) {
            waiting = file
        } else if (ApkInstaller.install(activity, file)) {
            changed(true)
        }
    }

    /** Va en el `onResume` de la pantalla. */
    fun resumed() {
        if (asked) {
            asked = false
            if (ApkInstaller.allowed(activity)) {
                start()
            } else {
                Notice.show(activity, activity.getString(R.string.apk_need_unknown_sources), Notice.Kind.WARN)
            }
            return
        }
        waiting?.let {
            waiting = null
            open(it)
        }
    }

    /** Va en el `onDestroy`: la descarga se corta y lo que bajó a medias se borra. */
    fun cancel() {
        cancelled = true
    }

    private fun onProgress(value: Float?) {
        val now = System.currentTimeMillis()
        if (value == null || now - lastShown < PROGRESS_MS) return
        lastShown = now
        activity.runOnUiThread { line.value = value }
    }

    private companion object {
        const val PROGRESS_MS = 120L
    }
}
