package ar.vale.projectorlauncher

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import ar.vale.projectorlauncher.ui.GdActivity
import ar.vale.projectorlauncher.ui.Notice
import java.io.File

/** Abre el instalador del sistema para un .apk (sideload). */
object ApkInstaller {

    /** Android 8+: el permiso de «instalar apps desconocidas» se le da a cada app por separado. */
    fun allowed(context: Context): Boolean = context.packageManager.canRequestPackageInstalls()

    /**
     * Lleva a la pantalla donde se da el permiso. No todos los equipos traen la de esta app: se prueba
     * también la lista general y la de seguridad. False si no hay ninguna.
     */
    fun askPermission(activity: GdActivity): Boolean {
        val own = Uri.parse("package:${activity.packageName}")
        val opened = listOf(
            Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, own),
            Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES),
            Intent(Settings.ACTION_SECURITY_SETTINGS)
        ).any { runCatching { activity.startActivity(it) }.isSuccess }
        val text = if (opened) {
            activity.getString(R.string.apk_need_unknown_sources)
        } else {
            activity.getString(R.string.apk_unknown_sources_adb, activity.packageName)
        }
        Notice.show(activity, text, Notice.Kind.WARN)
        return opened
    }

    /** True si el instalador quedó abierto. */
    fun install(activity: GdActivity, file: File): Boolean {
        if (!allowed(activity)) {
            askPermission(activity)
            return false
        }
        val intent = Intent(Intent.ACTION_VIEW)
            .setDataAndType(ApkProvider.uriFor(activity, file), ApkProvider.MIME)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        return runCatching { activity.startActivity(intent) }
            .onFailure { Notice.show(activity, activity.getString(R.string.apk_install_error), Notice.Kind.ERROR) }
            .isSuccess
    }
}
