package ar.vale.projectorlauncher.carrera

import ar.vale.projectorlauncher.R

/**
 * Noche de Kermés en la pared, para hasta 8: la misma sala y el mismo puente que la carrera.
 * Cada celular arma su muñeco, apuesta en secreto y juega los puestos de la feria.
 */
class KermesActivity : CarreraActivity() {
    override val wallPage = "kermes.html"
    override val phonePage = "kermes-celu.html"
    override val offText = R.string.kermes_off
    override val failedText = R.string.carrera_failed
    override val noWebViewText = R.string.kermes_no_webview
}
