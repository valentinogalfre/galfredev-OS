package ar.vale.projectorlauncher.device

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import ar.vale.projectorlauncher.R

/**
 * Pantallas del sistema, solo si existen. En estos proyectores es común que `ACTION_SETTINGS` no
 * resuelva y que algunas pantallas no estén, así que nunca se ofrece algo sin comprobarlo.
 * `ACTION_SOUND_SETTINGS` se evita a propósito: en varios firmwares cierra los ajustes de golpe,
 * por eso el volumen se maneja desde el sistema con AudioManager.
 */
object SystemScreens {

    /** Una pantalla del sistema que este equipo tiene. */
    class Screen(val label: Int, val icon: Int, val intent: Intent, val subtitle: Int? = null)

    @Volatile private var found: Pair<List<Screen>, List<Screen>>? = null

    /**
     * Las que van en Ajustes: antes del volumen y después. Averiguarlo son unas veinte consultas al
     * sistema, y Ajustes las repetía con cada tecla. No cambian con el equipo prendido: se hace una
     * vez, y [ar.vale.projectorlauncher.Installed.warm] la adelanta en segundo plano.
     */
    fun forSettings(c: Context): Pair<List<Screen>, List<Screen>> = found ?: run {
        val first = listOfNotNull(
            screen(R.string.set_wifi, R.drawable.ic_wifi, wifi(c)),
            screen(R.string.set_bluetooth, R.drawable.ic_bluetooth, bluetooth(c))
        )
        val rest = listOfNotNull(
            screen(R.string.set_display, R.drawable.ic_display, display(c)),
            screen(R.string.set_date, R.drawable.ic_time, date(c)),
            screen(R.string.set_language, R.drawable.ic_globe, language(c)),
            screen(R.string.set_storage, R.drawable.ic_storage, storage(c)),
            screen(R.string.set_apps, R.drawable.ic_apps, apps(c)),
            screen(R.string.set_all, R.drawable.ic_system, all(c)),
            screen(R.string.set_sys_about, R.drawable.ic_info, about(c)),
            screen(R.string.set_sys_dev, R.drawable.ic_shield, developer(c), R.string.set_sys_dev_sub)
        )
        (first to rest).also { found = it }
    }

    private fun screen(label: Int, icon: Int, intent: Intent?, subtitle: Int? = null) =
        intent?.let { Screen(label, icon, it, subtitle) }

    fun wifi(c: Context) = first(c, Intent(Settings.ACTION_WIFI_SETTINGS), tv("com.android.tv.settings.connectivity.NetworkActivity"), tv("com.android.tv.settings.uicustom.func.net.wireless.WifiActivity"))
    fun bluetooth(c: Context) = first(c, Intent(Settings.ACTION_BLUETOOTH_SETTINGS), tv("com.android.tv.settings.accessories.AddAccessoryActivity"))
    fun display(c: Context) = first(c, Intent(Settings.ACTION_DISPLAY_SETTINGS))
    fun date(c: Context) = first(c, Intent(Settings.ACTION_DATE_SETTINGS), tv("com.android.tv.settings.system.DateTimeActivity"))
    fun language(c: Context) = first(c, Intent(Settings.ACTION_LOCALE_SETTINGS), tv("com.android.tv.settings.system.LanguageActivity"))
    fun storage(c: Context) = first(c, Intent(Settings.ACTION_INTERNAL_STORAGE_SETTINGS))
    fun apps(c: Context) = first(c, Intent(Settings.ACTION_MANAGE_APPLICATIONS_SETTINGS), tv("com.android.tv.settings.device.apps.AppsActivity"))
    fun accessibility(c: Context) = first(c, Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS), tv("com.android.tv.settings.accessibility.AccessibilityActivity"))

    /** El inicio de algunos firmwares esconde estas dos, y sin ellas no se puede activar ADB. */
    fun about(c: Context) = first(c, Intent(Settings.ACTION_DEVICE_INFO_SETTINGS), tv("com.android.tv.settings.about.AboutActivity"))
    fun developer(c: Context) = first(c, Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS), tv("com.android.tv.settings.system.development.DevelopmentActivity"))

    /** Los ajustes completos, por la puerta que tenga este equipo. */
    fun all(c: Context): Intent? {
        val pm = c.packageManager
        return first(c, Intent(Settings.ACTION_SETTINGS))
            ?: SETTINGS_APPS.firstNotNullOfOrNull { pkg ->
                pm.getLaunchIntentForPackage(pkg) ?: pm.getLeanbackLaunchIntentForPackage(pkg)
            }
    }

    private fun tv(activity: String) =
        Intent().setComponent(ComponentName("com.android.tv.settings", activity))

    /** La primera que este equipo pueda abrir de verdad. */
    fun first(c: Context, vararg candidates: Intent): Intent? =
        candidates.firstOrNull { intent ->
            c.packageManager.resolveActivity(intent, 0)?.activityInfo?.exported == true
        }

    private val SETTINGS_APPS = listOf("com.android.tv.settings", "com.android.settings", "com.htc.htcsettings")
}
