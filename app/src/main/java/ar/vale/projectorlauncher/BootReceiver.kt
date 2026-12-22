package ar.vale.projectorlauncher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import ar.vale.projectorlauncher.device.SleepTimer
import ar.vale.projectorlauncher.remote.RemoteService

/**
 * Lo que hay que hacer al encender: levantar el servidor del celular y soltar lo que quedó de antes.
 *
 * La app principal no se abre desde acá. Este aviso llega cuando el inicio ya está a la vista, o
 * varios segundos después, y desde Android 10 un receptor no puede abrir pantallas. De eso se
 * ocupa LauncherActivity, que sabe si este encendido ya la abrió.
 */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        // La alarma del temporizador no sobrevive a un apagado: lo anotado, tampoco.
        SleepTimer.forget(context)
        if (Prefs(context).remoteEnabled) RemoteService.start(context)
    }
}
