package ar.vale.projectorlauncher.apps

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import ar.vale.projectorlauncher.AppRepository
import ar.vale.projectorlauncher.Installed
import ar.vale.projectorlauncher.Prefs
import ar.vale.projectorlauncher.R
import ar.vale.projectorlauncher.device.Functions
import ar.vale.projectorlauncher.remote.RemoteActivity
import ar.vale.projectorlauncher.store.StoreDetailActivity
import ar.vale.projectorlauncher.ui.GdActivity
import ar.vale.projectorlauncher.ui.Notice
import ar.vale.projectorlauncher.ui.Sheet

/** Abre un servicio si está, y si no, o si no anda, explica cómo conseguirlo. */
object StreamingLauncher {

    private const val AURORA = "com.aurora.store"
    private const val AURORA_ID = "aurora"
    private const val BROWSER = "com.phlox.tvwebbrowser"
    private const val BROWSER_ID = "tvbro"

    /** Sale de la lista en memoria: preguntarle al sistema por cada servicio trababa el inicio. */
    fun isInstalled(context: Context, pkg: String): Boolean = pkg in Installed.launchable(context)

    /** Un equipo que se presenta como televisor: la tienda le da las apps de TV, y no las de celular. */
    fun tvDevice(context: Context): Boolean = context.packageManager.let {
        it.hasSystemFeature(PackageManager.FEATURE_LEANBACK) || it.hasSystemFeature(PackageManager.FEATURE_LEANBACK_ONLY)
    }

    /** El paquete que se abre de un servicio: la versión que se eligió en este equipo, si sigue instalada. */
    fun current(context: Context, service: Streaming.Service): String? =
        Streaming.installed(service, Prefs(context).serviceApp(service.name)) { isInstalled(context, it) }

    fun open(activity: GdActivity, service: Streaming.Service) {
        val pkg = current(activity, service)
        if (pkg != null) AppLauncher.open(activity, pkg, service.name) else options(activity, service)
    }

    /**
     * Las salidas de un servicio: abrirlo, actualizarlo, probar su otra versión o la web. [extra]
     * son las opciones que agrega la pantalla que lo muestra. Con [failed], quien mira ya vio que no
     * abre: va primero lo que lo puede arreglar.
     */
    fun options(activity: GdActivity, service: Streaming.Service, extra: List<Sheet.Option> = emptyList(), failed: Boolean = false) {
        val hasAurora = isInstalled(activity, AURORA)
        val prefs = Prefs(activity)
        val offered = Streaming.choices(service, tvDevice(activity), prefs.serviceApp(service.name)) { isInstalled(activity, it) }
        val current = offered.firstOrNull { it.action == Streaming.Action.OPEN }?.pkg
        val facts = current?.let { facts(activity, service, it) }
        val advice = facts?.let { Streaming.advice(it, offered, System.currentTimeMillis()) }
        val choices = if (failed && advice != null) Streaming.repair(offered, advice) else offered
        val options = ArrayList<Sheet.Option>()
        choices.forEach { choice -> option(activity, service, choice, hasAurora)?.let(options::add) }
        if (current != null && AppRepository.hasTwoEntries(activity, current)) {
            options.add(otherScreen(activity, current) { AppLauncher.open(activity, current, service.name) })
        }
        if (!hasAurora) {
            options.add(Sheet.Option(activity.getString(R.string.streaming_aurora_install), R.drawable.ic_store) {
                activity.openScreen(fetchIntent(activity, service.play), null)
            })
        }
        service.web?.let { site ->
            val label = if (isInstalled(activity, BROWSER)) R.string.streaming_web else R.string.streaming_web_install
            options.add(Sheet.Option(activity.getString(label), R.drawable.ic_globe) { web(activity, service, site) })
        }
        if (failed) {
            Installed.functions(activity).firstOrNull { it.kind == Functions.Kind.HDMI }?.let { hdmi ->
                options.add(Sheet.Option(activity.getString(hdmi.kind.label), hdmi.kind.icon) {
                    activity.openExternal(hdmi.intent, activity.getString(hdmi.kind.label))
                })
            }
        }
        options.add(Sheet.Option(activity.getString(R.string.streaming_phone), R.drawable.ic_phone) {
            activity.openScreen(Intent(activity, RemoteActivity::class.java), activity.getString(R.string.word_celular))
        })
        options.addAll(extra)
        Sheet.show(activity, service.name, options, body(activity, facts, advice, failed))
    }

    /** Sacarlo de la lista de Cine y del inicio, o volver a mostrarlo. Sigue siempre en «Más servicios». */
    fun hide(activity: GdActivity, service: Streaming.Service, changed: () -> Unit): Sheet.Option {
        val prefs = activity.prefs
        val hidden = service.name in prefs.hiddenServices
        return Sheet.Option(activity.getString(if (hidden) R.string.streaming_show else R.string.streaming_hide), R.drawable.ic_display) {
            prefs.hiddenServices = if (hidden) prefs.hiddenServices - service.name else prefs.hiddenServices + service.name
            changed()
        }
    }

    private fun option(activity: GdActivity, service: Streaming.Service, choice: Streaming.Choice, hasAurora: Boolean): Sheet.Option? {
        val prefs = activity.prefs
        return when (choice.action) {
            Streaming.Action.OPEN -> Sheet.Option(activity.getString(R.string.streaming_open), R.drawable.ic_play) {
                AppLauncher.open(activity, choice.pkg, service.name)
            }
            Streaming.Action.USE_TV, Streaming.Action.USE_PHONE, Streaming.Action.USE -> {
                val label = when (choice.action) {
                    Streaming.Action.USE_TV -> R.string.streaming_use_tv
                    Streaming.Action.USE_PHONE -> R.string.streaming_use_phone
                    else -> R.string.streaming_use_other
                }
                // Desde acá el servicio abre esa versión: en Cine, desde el celular y con Claude.
                Sheet.Option(activity.getString(label), R.drawable.ic_play) {
                    prefs.chooseServiceApp(service.name, choice.pkg)
                    AppLauncher.open(activity, choice.pkg, service.name)
                }
            }
            else -> {
                if (!hasAurora) return null
                val label = when (choice.action) {
                    Streaming.Action.UPDATE -> R.string.streaming_update
                    Streaming.Action.GET_TV -> R.string.streaming_get_tv
                    Streaming.Action.GET_PHONE -> R.string.streaming_get_phone
                    else -> R.string.streaming_aurora_open
                }
                Sheet.Option(activity.getString(label), R.drawable.ic_store) {
                    // Quien baja otra versión es porque la que tiene no le sirve: en cuanto esté, se abre esa.
                    if (choice.action != Streaming.Action.UPDATE) prefs.chooseServiceApp(service.name, choice.pkg)
                    activity.openExternal(fetchIntent(activity, choice.pkg), null)
                }
            }
        }
    }

    /**
     * Para una app que trae la pantalla de TV y la de celular en el mismo paquete: pasar a la otra.
     * Queda elegida, y desde ahí se abre siempre por esa.
     */
    fun otherScreen(activity: GdActivity, pkg: String, then: () -> Unit): Sheet.Option {
        val prefs = activity.prefs
        val phone = pkg in prefs.phoneEntries
        return Sheet.Option(activity.getString(if (phone) R.string.app_entry_tv else R.string.app_entry_phone), R.drawable.ic_display) {
            prefs.phoneEntries = if (phone) prefs.phoneEntries - pkg else prefs.phoneEntries + pkg
            then()
        }
    }

    /** El sitio del servicio en TV Bro, el navegador que se maneja con flechas. Si falta, su ficha en la Tienda. */
    private fun web(activity: GdActivity, service: Streaming.Service, site: String) {
        if (!isInstalled(activity, BROWSER)) {
            activity.openScreen(Intent(activity, StoreDetailActivity::class.java).putExtra(StoreDetailActivity.EXTRA_ID, BROWSER_ID), null)
            return
        }
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(site)).setPackage(BROWSER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        activity.openExternal(intent, service.name) {
            Notice.show(activity, activity.getString(R.string.cant_open), Notice.Kind.ERROR)
        }
    }

    private fun facts(context: Context, service: Streaming.Service, pkg: String): Streaming.Facts? {
        val info = runCatching { context.packageManager.getPackageInfo(pkg, 0) }.getOrNull() ?: return null
        val flags = info.applicationInfo?.flags ?: 0
        val form = when {
            pkg in service.tv -> Streaming.Form.TV
            service.tv.isEmpty() -> Streaming.Form.ONLY
            else -> Streaming.Form.PHONE
        }
        val factory = flags and ApplicationInfo.FLAG_SYSTEM != 0 && flags and ApplicationInfo.FLAG_UPDATED_SYSTEM_APP == 0
        return Streaming.Facts(form, factory, info.lastUpdateTime)
    }

    /** Una sola explicación, la de este equipo y esta versión, en vez de la lista de todo lo que puede pasar. */
    private fun body(activity: GdActivity, facts: Streaming.Facts?, advice: Streaming.Advice?, failed: Boolean): String {
        if (facts == null || advice == null) return activity.getString(R.string.streaming_body)
        val why = activity.getString(when (advice) {
            Streaming.Advice.NEVER_UPDATED -> R.string.streaming_why_factory
            Streaming.Advice.STALE -> R.string.streaming_why_stale
            Streaming.Advice.TRY_OTHER -> R.string.streaming_why_other
            Streaming.Advice.LAST -> R.string.streaming_why_last
        })
        val lines = ArrayList<String>()
        if (failed) lines.add(activity.getString(R.string.streaming_failed))
        lines.add(why)
        if (facts.form == Streaming.Form.PHONE) lines.add(activity.getString(R.string.streaming_why_phone))
        return lines.joinToString(" ")
    }

    /** La versión de un servicio que conviene buscar en este equipo. */
    fun fetchIntent(context: Context, service: Streaming.Service): Intent =
        fetchIntent(context, Streaming.fetchable(service, tvDevice(context)).first().pkg)

    /** Con Aurora, la ficha de la app en Google Play. Sin Aurora, la ficha de Aurora en la Tienda. */
    fun fetchIntent(context: Context, pkg: String): Intent {
        val aurora = AppRepository.launchIntent(context, AURORA)
            ?: return Intent(context, StoreDetailActivity::class.java).putExtra(StoreDetailActivity.EXTRA_ID, AURORA_ID)
        val prefs = Prefs(context)
        if (!prefs.auroraStarted) {
            prefs.auroraStarted = true
            return aurora
        }
        return Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$pkg")).setPackage(AURORA)
    }
}
