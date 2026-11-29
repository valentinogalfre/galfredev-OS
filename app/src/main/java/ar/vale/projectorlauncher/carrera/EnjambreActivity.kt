package ar.vale.projectorlauncher.carrera

import ar.vale.projectorlauncher.R

/**
 * Enjambre en la pared, cooperativo para hasta 4: la misma sala y el mismo puente que la carrera,
 * con un trackpad para moverse y las cartas de mejora en cada celular.
 */
class EnjambreActivity : CarreraActivity() {
    override val wallPage = "enjambre.html"
    override val phonePage = "enjambre-celu.html"
    override val offText = R.string.enjambre_off
    override val failedText = R.string.carrera_failed
    override val noWebViewText = R.string.enjambre_no_webview
}
