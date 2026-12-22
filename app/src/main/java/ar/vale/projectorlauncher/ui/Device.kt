package ar.vale.projectorlauncher.ui

import android.content.Context
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.provider.Settings
import ar.vale.projectorlauncher.R

/** Datos reales del equipo que muestra el sistema. */
object Device {

    /** Identifica este encendido; -1 si el sistema no lleva la cuenta. */
    fun bootCount(context: Context): Int =
        Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, -1)

    /** Pasado este rato desde que se prendió, abrir una app sola ya no es «al encender»: es una sorpresa. */
    private const val JUST_ON_MS = 5 * 60_000L

    /**
     * True si hay que abrir la app principal: la opción está prendida, el equipo se encendió recién y
     * en este encendido ([count]) todavía no se abrió. Sin contador de encendidos ([count] es -1)
     * alcanza con que se haya prendido recién y este proceso no la haya abierto ([opened]).
     */
    fun autoLaunchDue(enabled: Boolean, count: Int, last: Int, opened: Boolean, uptimeMs: Long): Boolean =
        enabled && !opened && uptimeMs < JUST_ON_MS && (count == -1 || count != last)

    @Volatile private var control: Boolean? = null

    /**
     * True si este equipo se maneja con el control: se presenta como televisor, o no tiene conectada
     * una pantalla táctil. Lo segundo se mira en la configuración y no en lo que el fabricante
     * declara: varios proyectores dicen tener una que no existe. No cambia: se averigua una vez.
     */
    fun remoteOnly(context: Context): Boolean = control ?: run {
        val pm = context.packageManager
        val tv = pm.hasSystemFeature(PackageManager.FEATURE_LEANBACK) || pm.hasSystemFeature(PackageManager.FEATURE_LEANBACK_ONLY)
        (tv || context.resources.configuration.touchscreen != Configuration.TOUCHSCREEN_FINGER).also { control = it }
    }

    private fun caps(context: Context): NetworkCapabilities? {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return null
        return cm.getNetworkCapabilities(cm.activeNetwork)
    }

    fun isOnline(context: Context): Boolean =
        caps(context)?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true

    /** Nombre corto de la conexión actual. */
    fun networkLabel(context: Context): String {
        val c = caps(context) ?: return context.getString(R.string.net_off)
        return when {
            !c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) -> context.getString(R.string.net_off)
            c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> context.getString(R.string.net_ethernet)
            c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> context.getString(R.string.net_wifi)
            c.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> context.getString(R.string.net_data)
            else -> context.getString(R.string.net_other)
        }
    }
}
