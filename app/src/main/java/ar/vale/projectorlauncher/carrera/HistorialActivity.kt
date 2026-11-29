package ar.vale.projectorlauncher.carrera

import ar.vale.projectorlauncher.R

/**
 * El historial de la juntada: las últimas partidas de todos los juegos, los récords y la tabla de la gente.
 * No abre sala ni usa celulares; lee lo que cada juego fue guardando en el almacenamiento de la página.
 */
class HistorialActivity : CarreraActivity() {
    override val wallPage = "historial.html"
    override val needsRoom = false
    override val noWebViewText = R.string.historial_no_webview
}
