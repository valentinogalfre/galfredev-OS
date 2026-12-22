package ar.vale.projectorlauncher

import android.content.Context
import android.content.Intent
import android.content.pm.ResolveInfo
import ar.vale.projectorlauncher.ui.Device

/** Lee del sistema las apps lanzables: comunes (LAUNCHER) y de Android TV (LEANBACK_LAUNCHER). */
object AppRepository {

    fun loadApps(ctx: Context): List<AppInfo> {
        val pm = ctx.packageManager
        val apps = ArrayList<AppInfo>()
        for (ri in launchable(ctx)) {
            val pkg = ri.activityInfo.packageName
            val label = runCatching { ri.loadLabel(pm).toString() }.getOrDefault(pkg)
            val icon = runCatching { ri.loadIcon(pm) }.getOrNull() ?: continue
            val banner = runCatching { ri.activityInfo.loadBanner(pm) }.getOrNull()
            apps.add(AppInfo(label, pkg, icon, banner))
        }
        apps.sortBy { it.label.lowercase() }
        return apps
    }

    /** Nombre y paquete, sin cargar íconos: con 1 GB de RAM, la lista del celular no los necesita. */
    fun names(ctx: Context): List<Pair<String, String>> {
        val pm = ctx.packageManager
        return launchable(ctx)
            .map { ri ->
                val pkg = ri.activityInfo.packageName
                runCatching { ri.loadLabel(pm).toString() }.getOrDefault(pkg) to pkg
            }
            .sortedBy { it.first.lowercase() }
    }

    fun launchablePackages(ctx: Context): Set<String> = launchable(ctx).map { it.activityInfo.packageName }.toSet()

    private fun launchable(ctx: Context): List<ResolveInfo> {
        val seen = HashSet<String>()
        val found = ArrayList<ResolveInfo>()
        // En proyectores con Android TV, Netflix/YouTube y otras suelen declarar SOLO la
        // categoría leanback: si no la consultamos, no aparecen en ninguna grilla. La primera que
        // se consulta es la que se abre, así el nombre y la portada son los de esa pantalla.
        for (category in entries(Device.remoteOnly(ctx))) {
            val intent = Intent(Intent.ACTION_MAIN).addCategory(category)
            for (ri in ctx.packageManager.queryIntentActivities(intent, 0)) {
                val pkg = ri.activityInfo.packageName
                if (pkg == ctx.packageName) continue          // no listarnos a nosotros mismos
                if (seen.add(pkg)) found.add(ri)              // una entrada por paquete
            }
        }
        return found
    }

    /** Orden del sistema: favoritas primero, después por uso (si está activo) y por nombre. */
    fun ordered(apps: List<AppInfo>, prefs: Prefs): List<AppInfo> {
        val favs = prefs.favorites
        val byUsage = prefs.sortByUsage
        return apps.sortedWith(
            compareByDescending<AppInfo> { it.packageName == prefs.primaryPkg }
                .thenByDescending { favs.contains(it.packageName) }
                .thenByDescending { if (byUsage) prefs.usageCount(it.packageName) else 0 }
                .thenBy { it.label.lowercase() }
        )
    }

    /**
     * Por qué puerta se entra a una app que tiene dos, la de celular y la de TV. Con control
     * remoto, por la de TV: Disney+, HBO Max, Plex y otras traen las dos pantallas en el mismo
     * paquete, y la de celular espera un dedo y a veces ni responde a las flechas.
     *
     * [phone] es la excepción que se eligió en este equipo, para cuando la de TV no anda.
     */
    fun entries(remoteOnly: Boolean, phone: Boolean = false): List<String> =
        if (remoteOnly && !phone) listOf(Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER)
        else listOf(Intent.CATEGORY_LAUNCHER, Intent.CATEGORY_LEANBACK_LAUNCHER)

    /** Intent para abrir una app por la puerta que le toca a este equipo, y si no la tiene, por la otra. */
    fun launchIntent(ctx: Context, pkg: String): Intent? =
        entries(Device.remoteOnly(ctx), pkg in Prefs(ctx).phoneEntries).firstNotNullOfOrNull { entry(ctx, pkg, it) }

    /** True si la app trae una pantalla de TV y otra de celular, y son distintas. */
    fun hasTwoEntries(ctx: Context, pkg: String): Boolean {
        val tv = entry(ctx, pkg, Intent.CATEGORY_LEANBACK_LAUNCHER)?.component ?: return false
        val phone = entry(ctx, pkg, Intent.CATEGORY_LAUNCHER)?.component ?: return false
        return tv != phone
    }

    /** True si lo que se abre de esta app es una pantalla de celular: no conoce el control y puede pedir vertical. */
    fun opensPhoneScreen(ctx: Context, pkg: String): Boolean =
        Device.remoteOnly(ctx) &&
            (pkg in Prefs(ctx).phoneEntries || entry(ctx, pkg, Intent.CATEGORY_LEANBACK_LAUNCHER) == null)

    private fun entry(ctx: Context, pkg: String, category: String): Intent? =
        if (category == Intent.CATEGORY_LEANBACK_LAUNCHER) ctx.packageManager.getLeanbackLaunchIntentForPackage(pkg)
        else ctx.packageManager.getLaunchIntentForPackage(pkg)
}
