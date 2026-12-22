package ar.vale.projectorlauncher.carrera

import ar.vale.projectorlauncher.R

/**
 * Corte de luz en la pared, para hasta 8: la misma sala y el mismo puente que la carrera.
 * Cada celular es la linterna de su vecino.
 */
class CorteActivity : CarreraActivity() {
    override val wallPage = "corte.html"
    override val phonePage = "corte-celu.html"
    override val offText = R.string.corte_off
    override val failedText = R.string.carrera_failed
    override val noWebViewText = R.string.corte_no_webview
}
