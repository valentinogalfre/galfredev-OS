package ar.vale.projectorlauncher.apps

import android.content.Context
import android.content.Intent
import android.os.SystemClock
import ar.vale.projectorlauncher.AppRepository
import ar.vale.projectorlauncher.Prefs
import ar.vale.projectorlauncher.R
import ar.vale.projectorlauncher.remote.RemoteAccessibility
import ar.vale.projectorlauncher.ui.GdActivity
import ar.vale.projectorlauncher.ui.Notice

/**
 * La única forma de abrir una app instalada: desde el inicio, Apps, Cine, el celular o Claude.
 *
 * Además de abrirla cuenta el uso, la mantiene apaisada si es de celular, y si es un servicio de
 * video se fija en cuánto tarda en volver: una app que se cierra sola no avisa, y sin esto la
 * persona ve la cinta, un parpadeo y de nuevo el inicio, sin saber qué hacer.
 */
object AppLauncher {

    /** Lo que se le dice a quien vuelve de un servicio. */
    enum class Hint { NONE, TIP, FIX }

    /** Abrir una app en estos equipos tarda varios segundos: menos que esto no llegó a usarse. */
    const val QUICK_MS = 12_000L

    /** Después de este rato no hay duda de que el servicio anda. */
    const val USED_MS = 120_000L

    /** True si se volvió enseguida. Un reloj que retrocedió es de otro encendido: no cuenta. */
    fun bounced(openedAt: Long, now: Long): Boolean = now >= openedAt && now - openedAt < QUICK_MS

    /**
     * La primera vez se avisa y la segunda se muestran las salidas. Con un servicio que ya anduvo
     * se es más prudente: lo más probable es que se haya salido a propósito.
     */
    fun hint(fails: Int, worked: Boolean): Hint = when {
        fails <= 0 -> Hint.NONE
        worked -> if (fails >= 2) Hint.TIP else Hint.NONE
        fails == 1 -> Hint.TIP
        else -> Hint.FIX
    }

    fun open(activity: GdActivity, pkg: String, label: CharSequence?) {
        val intent = AppRepository.launchIntent(activity, pkg)
        if (intent == null) {
            cantOpen(activity)
            return
        }
        opening(activity, pkg)
        activity.openExternal(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), label) { cantOpen(activity) }
    }

    /** Lo que hay que anotar al abrir [pkg], también para quien arma su propio intent. */
    fun opening(context: Context, pkg: String) {
        val prefs = Prefs(context)
        prefs.incrementUsage(pkg)
        val service = Streaming.byPackage(pkg)
        if (service != null) prefs.serviceOpened(service.name, SystemClock.elapsedRealtime()) else prefs.clearOpenedService()
        if (AppRepository.opensPhoneScreen(context, pkg)) RemoteAccessibility.instance?.holdLandscape(true)
    }

    /** La llama cada pantalla desde donde se abren servicios, al volver a verse. */
    fun returned(activity: GdActivity) {
        val prefs = activity.prefs
        val (name, at) = prefs.openedService() ?: return
        prefs.clearOpenedService()
        val service = Streaming.ALL.firstOrNull { it.name == name } ?: return
        val now = SystemClock.elapsedRealtime()
        if (!bounced(at, now)) {
            if (prefs.serviceFails(name) != 0) prefs.setServiceFails(name, 0)
            if (now - at >= USED_MS && name !in prefs.servicesThatWork) prefs.servicesThatWork += name
            return
        }
        val fails = prefs.serviceFails(name) + 1
        prefs.setServiceFails(name, fails)
        when (hint(fails, name in prefs.servicesThatWork)) {
            Hint.NONE -> Unit
            Hint.TIP -> Notice.show(activity, activity.getString(R.string.streaming_bounced, name), Notice.Kind.WARN)
            Hint.FIX -> {
                prefs.setServiceFails(name, 0)
                if (!activity.hasOverlay) StreamingLauncher.options(activity, service, failed = true)
            }
        }
    }

    private fun cantOpen(activity: GdActivity) =
        Notice.show(activity, activity.getString(R.string.cant_open), Notice.Kind.ERROR)
}
