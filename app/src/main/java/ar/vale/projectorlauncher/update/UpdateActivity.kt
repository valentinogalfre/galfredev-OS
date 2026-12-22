package ar.vale.projectorlauncher.update

import android.os.Bundle
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView
import ar.vale.projectorlauncher.R
import ar.vale.projectorlauncher.device.SystemScreens
import ar.vale.projectorlauncher.store.InstallFlow
import ar.vale.projectorlauncher.store.Release
import ar.vale.projectorlauncher.store.StoreDetailActivity
import ar.vale.projectorlauncher.store.StoreFailure
import ar.vale.projectorlauncher.ui.Device
import ar.vale.projectorlauncher.ui.GdActivity
import ar.vale.projectorlauncher.ui.LineProgress

/**
 * Actualizar galfredev OS desde el control remoto: mira que haya red, consulta la última versión
 * publicada, la baja comprobada y abre el instalador del sistema. Los ajustes y la clave de Claude
 * se conservan, porque Android instala encima de la misma app.
 */
class UpdateActivity : GdActivity() {

    private lateinit var status: TextView
    private lateinit var line: LineProgress
    private lateinit var actions: LinearLayout
    private var release: Release? = null
    private var phase = UpdatePlan.Phase.CHECKING
    private var lookupError = R.string.store_no_network
    private lateinit var flow: InstallFlow

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.screen_detail)
        status = findViewById(R.id.detail_status)
        line = findViewById(R.id.detail_line)
        line.useTheme()
        actions = findViewById(R.id.detail_actions)
        setHead(getString(R.string.update_title))
        findViewById<TextView>(R.id.detail_label).text = getString(R.string.update_label, SelfUpdate.repo(this))
        findViewById<TextView>(R.id.detail_lead).text = getString(R.string.update_lead, SelfUpdate.installedVersion(this))
        findViewById<TextView>(R.id.detail_body).text = getString(R.string.update_body)
        findViewById<TextView>(R.id.detail_caveat).visibility = View.GONE
        flow = InstallFlow(
            activity = this,
            line = line,
            fetch = { progress, cancelled -> SelfUpdate.download(applicationContext, release!!, progress, cancelled) },
            changed = { installing ->
                render()
                // Si se cancela el instalador, el botón vuelve a estar para probar de nuevo.
                if (installing) status.text = getString(R.string.update_installing)
            },
            message = ::message
        )
        lookup()
    }

    override fun onResume() {
        super.onResume()
        // Al volver de los ajustes de wifi se consulta de nuevo, sin pedirle a nadie que reintente.
        if (!flow.working && phase != UpdatePlan.Phase.CHECKING && release == null && Device.isOnline(this)) lookup() else render()
        flow.resumed()
    }

    override fun onDestroy() {
        flow.cancel()
        super.onDestroy()
    }

    private fun lookup(force: Boolean = false) {
        if (!Device.isOnline(this)) {
            phase = UpdatePlan.Phase.FAILED
            render()
            return
        }
        phase = UpdatePlan.Phase.CHECKING
        render()
        Thread {
            val result = runCatching { SelfUpdate.latest(applicationContext, force) }
            runOnUiThread {
                if (isDestroyed) return@runOnUiThread
                release = result.getOrNull()
                phase = if (release != null) UpdatePlan.Phase.DONE else UpdatePlan.Phase.FAILED
                lookupError = StoreDetailActivity.lookupMessage(result.exceptionOrNull())
                release?.version?.let {
                    prefs.updateCheckedAt = System.currentTimeMillis()
                    prefs.updateLatest = it
                }
                render()
            }
        }.start()
    }

    private fun render() {
        if (flow.working) {
            actions.removeAllViews()
            status.text = getString(R.string.store_downloading, release?.version)
            return
        }
        val installed = SelfUpdate.installedVersion(this)
        val plan = UpdatePlan.plan(Device.isOnline(this), installed, phase, release)
        status.text = when (plan.status) {
            UpdatePlan.Status.OFFLINE -> getString(R.string.update_offline)
            UpdatePlan.Status.CHECKING -> getString(R.string.store_checking)
            UpdatePlan.Status.FAILED -> getString(lookupError)
            UpdatePlan.Status.UP_TO_DATE -> getString(R.string.update_up_to_date, installed)
            UpdatePlan.Status.AVAILABLE -> getString(R.string.store_versions, installed, release?.version)
        }
        val keep = actions.focusedChild != null
        actions.removeAllViews()
        plan.actions.forEach { act ->
            when (act) {
                UpdatePlan.Action.UPDATE -> action(getString(R.string.update_now, release?.version)) { flow.start() }
                UpdatePlan.Action.RETRY -> action(getString(R.string.update_check_again)) { lookup(force = true) }
                UpdatePlan.Action.WIFI -> SystemScreens.wifi(this)?.let { wifi ->
                    action(getString(R.string.set_wifi)) { openExternal(wifi, getString(R.string.set_wifi)) }
                }
            }
        }
        if (keep || window.decorView.findFocus() == null) actions.getChildAt(0)?.requestFocusFromTouch()
    }

    private fun action(label: String, run: () -> Unit) {
        val view = layoutInflater.inflate(R.layout.item_action, actions, false) as TextView
        view.text = label
        view.setOnClickListener { run() }
        actions.addView(view)
    }

    private fun message(error: Throwable): String = getString(
        when ((error as? StoreFailure)?.reason) {
            StoreFailure.Reason.NO_SPACE -> R.string.store_err_space
            StoreFailure.Reason.CORRUPT -> R.string.store_err_corrupt
            StoreFailure.Reason.WRONG_PACKAGE -> R.string.store_err_package
            // La copia instalada no es una versión oficial (un fork o una compilación propia).
            StoreFailure.Reason.WRONG_SIGNER -> R.string.update_err_signer
            StoreFailure.Reason.TOO_NEW -> R.string.store_err_too_new
            StoreFailure.Reason.UNREADABLE -> R.string.store_err_unreadable
            else -> R.string.store_err_network
        }
    )
}
