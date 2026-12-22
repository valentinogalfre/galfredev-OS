package ar.vale.projectorlauncher.carrera

import ar.vale.projectorlauncher.R

/**
 * Patas para arriba en la pared, para hasta 8: la misma sala y el mismo puente que la carrera.
 * Cada celular es un solo botón que da vuelta la gravedad.
 */
class PatasActivity : CarreraActivity() {
    override val wallPage = "patas.html"
    override val phonePage = "patas-celu.html"
    override val offText = R.string.patas_off
    override val failedText = R.string.carrera_failed
    override val noWebViewText = R.string.patas_no_webview
}
