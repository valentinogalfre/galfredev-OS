package ar.vale.projectorlauncher.store

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView
import ar.vale.projectorlauncher.R
import ar.vale.projectorlauncher.apps.AppLauncher
import ar.vale.projectorlauncher.ui.GdActivity
import ar.vale.projectorlauncher.ui.LineProgress

/** Ficha de una app: qué hace, qué limitaciones tiene y la instalación comprobada. */
class StoreDetailActivity : GdActivity() {

    private lateinit var app: CatalogApp
    private lateinit var status: TextView
    private lateinit var line: LineProgress
    private lateinit var actions: LinearLayout
    private var release: Release? = null
    private var phase = DetailPlan.Phase.CHECKING
    private var lookupError = R.string.store_no_network
    private lateinit var flow: InstallFlow

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.screen_detail)
        val id = intent.getStringExtra(EXTRA_ID)
        val found = Catalog.load(this).apps.firstOrNull { it.id == id }
        if (found == null) {
            finish()
            return
        }
        app = found
        status = findViewById(R.id.detail_status)
        line = findViewById(R.id.detail_line)
        line.useTheme()
        actions = findViewById(R.id.detail_actions)
        setHead(app.name)
        findViewById<TextView>(R.id.detail_label).text = getString(
            R.string.store_label,
            getString(if (app.tvFirst) R.string.store_tv_first else R.string.store_tv_adapted),
            app.license
        )
        findViewById<TextView>(R.id.detail_lead).text = app.summary
        findViewById<TextView>(R.id.detail_body).text = app.details
        findViewById<TextView>(R.id.detail_caveat).apply {
            text = app.caveat
            visibility = if (app.caveat == null) View.GONE else View.VISIBLE
        }
        flow = InstallFlow(
            activity = this,
            line = line,
            fetch = { progress, cancelled -> Downloader.fetch(applicationContext, app, release!!, progress, cancelled) },
            changed = { installing ->
                render()
                if (installing) status.text = getString(R.string.update_installing)
            },
            message = ::message
        )
        lookup()
    }

    override fun onResume() {
        super.onResume()
        if (!::flow.isInitialized) return
        render()
        flow.resumed()
    }

    override fun onDestroy() {
        if (::flow.isInitialized) flow.cancel()
        super.onDestroy()
    }

    private fun installedVersion(): String? =
        runCatching { packageManager.getPackageInfo(app.packageName, 0).versionName ?: "" }.getOrNull()

    /** Consulta la última versión sin bloquear: la ficha se puede leer sin internet. */
    private fun lookup(force: Boolean = false) {
        phase = DetailPlan.Phase.CHECKING
        render()
        Thread {
            val result = runCatching {
                Releases.latest(app, Build.SUPPORTED_ABIS.toList(), Net, SystemClock.elapsedRealtime(), force)
            }
            runOnUiThread {
                if (isDestroyed) return@runOnUiThread
                release = result.getOrNull()
                lookupError = lookupMessage(result.exceptionOrNull())
                phase = if (release != null) DetailPlan.Phase.DONE else DetailPlan.Phase.FAILED
                render()
            }
        }.start()
    }

    private fun render() {
        if (flow.working) {
            actions.removeAllViews()
            status.text = getString(R.string.store_downloading, app.name)
            return
        }
        val current = installedVersion()
        val latest = release
        val plan = DetailPlan.plan(Build.VERSION.SDK_INT, app.minSdk, current, phase, latest)
        status.text = when (plan.status) {
            DetailPlan.Status.NEEDS_ANDROID -> getString(R.string.store_needs_android, app.minSdk)
            DetailPlan.Status.CHECKING -> getString(R.string.store_checking)
            DetailPlan.Status.NO_NETWORK -> getString(lookupError)
            DetailPlan.Status.VERSIONS -> getString(R.string.store_versions, current, latest?.version)
            DetailPlan.Status.VERSION -> getString(R.string.store_version, latest?.version)
            DetailPlan.Status.READY -> getString(R.string.store_ready)
        }
        val keep = actions.focusedChild != null
        actions.removeAllViews()
        plan.actions.forEach { act ->
            when (act) {
                DetailPlan.Action.OPEN -> action(getString(R.string.store_open)) { openApp() }
                DetailPlan.Action.UPDATE -> action(getString(R.string.store_update)) { flow.start() }
                DetailPlan.Action.AGAIN -> action(getString(R.string.store_again)) { flow.start() }
                DetailPlan.Action.UNINSTALL -> action(getString(R.string.uninstall)) { uninstall() }
                DetailPlan.Action.INSTALL -> action(getString(R.string.store_install)) { flow.start() }
                DetailPlan.Action.RETRY -> action(getString(R.string.store_retry)) { lookup(force = true) }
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

    private fun openApp() {
        AppLauncher.open(this, app.packageName, app.name)
    }

    private fun uninstall() {
        @Suppress("DEPRECATION")
        openExternal(Intent(Intent.ACTION_UNINSTALL_PACKAGE, Uri.parse("package:${app.packageName}")), null)
    }

    private fun message(error: Throwable): String = getString(
        when ((error as? StoreFailure)?.reason) {
            StoreFailure.Reason.NO_SPACE -> R.string.store_err_space
            StoreFailure.Reason.CORRUPT -> R.string.store_err_corrupt
            StoreFailure.Reason.WRONG_PACKAGE -> R.string.store_err_package
            StoreFailure.Reason.WRONG_SIGNER -> R.string.store_err_signer
            StoreFailure.Reason.TOO_NEW -> R.string.store_err_too_new
            StoreFailure.Reason.UNREADABLE -> R.string.store_err_unreadable
            else -> R.string.store_err_network
        }
    )

    companion object {
        const val EXTRA_ID = "id"

        /** Por qué no se pudo saber la última versión. «Revisá la red» solo cuando es la red. */
        fun lookupMessage(error: Throwable?): Int = when (error) {
            is BusyException -> R.string.store_busy
            is ResolveException -> R.string.store_no_match
            else -> R.string.store_no_network
        }
    }
}
