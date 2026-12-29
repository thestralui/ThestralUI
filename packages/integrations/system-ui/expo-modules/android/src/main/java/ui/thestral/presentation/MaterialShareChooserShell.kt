package ui.thestral.presentation

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import expo.modules.kotlin.Promise
import java.util.UUID

internal fun Intent.excludeShareTargets(activityTypes: List<String>): Intent = apply {
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
    val excluded = activityTypes.mapNotNull { ComponentName.unflattenFromString(it) }
      .filter { it.packageName.isNotBlank() && it.className.isNotBlank() }.distinct()
    if (excluded.isNotEmpty()) putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, excluded.toTypedArray())
  }
}

/** ACTION_SEND has no success result. Only the chooser's selected-component
 * callback positively identifies a target. Returning without one is cancellation. */
internal class MaterialShareChooser {
  private var cancel: (() -> Unit)? = null

  fun close() { cancel?.invoke() }

  fun present(activity: ComponentActivity, send: Intent, title: String?, excludedActivityTypes: List<String>, promise: Promise) {
    if (cancel != null) {
      promise.reject("E_SHARE_BUSY", "A share chooser is already open.", null)
      return
    }
    val action = "${activity.packageName}.share.${UUID.randomUUID()}"
    val context = activity.applicationContext
    val intent = Intent(action).setPackage(context.packageName)
    val mutable = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
    val target = PendingIntent.getBroadcast(context, 0, intent, mutable or PendingIntent.FLAG_ONE_SHOT)
    var launcher: ActivityResultLauncher<Intent>? = null
    var registered = false
    var settled = false
    lateinit var receiver: BroadcastReceiver
    fun finish(chosen: ComponentName?, error: Exception? = null) {
      if (settled) return
      settled = true
      cancel = null
      target.cancel()
      launcher?.unregister()
      if (registered) context.unregisterReceiver(receiver)
      if (error != null) promise.reject("E_SHARE", "Unable to open the share chooser.", error)
      else promise.resolve(mapOf("completed" to (chosen != null), "activityType" to chosen?.flattenToString()))
    }
    cancel = { finish(null) }
    receiver = object : BroadcastReceiver() {
      @Suppress("DEPRECATION")
      override fun onReceive(context: Context, result: Intent) {
        if (result.action == action) finish(result.getParcelableExtra(Intent.EXTRA_CHOSEN_COMPONENT))
      }
    }
    try {
      ContextCompat.registerReceiver(context, receiver, IntentFilter(action), ContextCompat.RECEIVER_NOT_EXPORTED)
      registered = true
      launcher = activity.activityResultRegistry.register(action, ActivityResultContracts.StartActivityForResult()) {
        // The selection broadcast can already be queued on this same thread.
        activity.window.decorView.post { finish(null) }
      }
      launcher.launch(Intent.createChooser(send, title, target.intentSender).excludeShareTargets(excludedActivityTypes))
    } catch (error: RuntimeException) {
      finish(null, error)
    }
  }
}
