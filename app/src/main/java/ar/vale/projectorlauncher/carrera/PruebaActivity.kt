package ar.vale.projectorlauncher.carrera

import ar.vale.projectorlauncher.R

/**
 * La prueba del proyector: corre un minuto los juegos, solos, y dice qué tan fluidos andan en este equipo.
 * No abre sala ni usa celulares.
 */
class PruebaActivity : CarreraActivity() {
    override val wallPage = "prueba.html"
    override val needsRoom = false
    override val noWebViewText = R.string.prueba_no_webview
}
