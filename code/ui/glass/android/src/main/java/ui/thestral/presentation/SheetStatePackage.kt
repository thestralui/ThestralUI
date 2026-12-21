package ui.thestral.presentation

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.view.ViewTreeObserver
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package
import java.util.WeakHashMap

/** Install before the first activity. A React host may pass null to super.onCreate
 * to suppress fragment restoration. Android still supplies the original bundle
 * to onActivityPreCreated on API 29 and later. */
class SheetStatePackage : Package {
  override fun createApplicationLifecycleListeners(context: Context): List<ApplicationLifecycleListener> =
    listOf(object : ApplicationLifecycleListener {
      override fun onCreate(application: Application) {
        application.registerActivityLifecycleCallbacks(SheetState)
      }
    })
}

// A restored dialog has a separate window. Keep Android’s task snapshot
// until that window can replace it, so the covered activity does not flash
// on its own. A discarded draft or unsupported host must never block launch.
internal class RestoredSheetWindow(
  private val decor: View,
  private val now: () -> Long = SystemClock::uptimeMillis,
) : ViewTreeObserver.OnPreDrawListener {
  private val deadline = now() + MAX_WAIT_MS
  private var waiting = true

  init {
    decor.viewTreeObserver.addOnPreDrawListener(this)
  }

  override fun onPreDraw(): Boolean {
    if (now() >= deadline) release()
    return !waiting
  }

  fun release() {
    if (!waiting) return
    waiting = false
    val observer = decor.viewTreeObserver
    if (observer.isAlive) observer.removeOnPreDrawListener(this)
    decor.postInvalidateOnAnimation()
  }

  private companion object {
    const val MAX_WAIT_MS = 1500L
  }
}

/** Small opt-in editor snapshots, scoped to Android's saved task. No disk storage. */
internal object SheetState : Application.ActivityLifecycleCallbacks {
  private const val STATE = "ui.thestral.presentation.sheets"
  private const val MAX_CHARS = 8192
  private val sheets = WeakHashMap<Activity, Bundle>()

  // The same React instance can outlive several Android windows. A cleanup
  // from a departing surface must never clear its successor's restored copy.
  private val owners = WeakHashMap<Activity, Int>()
  private var generation = 0

  // Only the first launch of a recovered task can own a pending draw.
  private val restored = WeakHashMap<Activity, Boolean>()
  private val launching = WeakHashMap<Activity, RestoredSheetWindow>()

  @Synchronized fun owner(activity: Activity?): Int? =
    activity?.let { owners.getOrPut(it) { ++generation } }

  @Synchronized fun writeOwned(activity: Activity?, generation: Int, key: String, value: String?) {
    if (activity != null && owners[activity] == generation) write(activity, key, value)
  }

  @Synchronized fun read(activity: Activity?, key: String): String? =
    sheets[activity]?.getString(key)

  @Synchronized fun write(activity: Activity?, key: String, value: String?) {
    if (activity == null || key.isBlank()) return
    val entries = sheets[activity]
    entries?.remove(key)
    if (value != null && key.length + value.length <= MAX_CHARS) {
      val used = entries?.keySet()?.sumOf { it.length + (entries.getString(it)?.length ?: 0) } ?: 0
      if (used + key.length + value.length <= MAX_CHARS) {
        sheets.getOrPut(activity) { Bundle() }.putString(key, value)
      }
    }
    if (entries?.isEmpty == true) sheets.remove(activity)
  }

  @Synchronized override fun onActivityPreCreated(activity: Activity, savedInstanceState: Bundle?) {
    val saved = savedInstanceState?.getBundle(STATE) ?: return
    sheets[activity] = Bundle(saved)
    if (!saved.isEmpty) restored[activity] = true
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
    if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.Q) {
      onActivityPreCreated(activity, savedInstanceState)
    }
  }

  @Synchronized override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {
    sheets[activity]?.let { outState.putBundle(STATE, Bundle(it)) }
  }

  @Synchronized override fun onActivityDestroyed(activity: Activity) {
    restored.remove(activity)
    finishRestoration(activity)
    owners.remove(activity)
    sheets.remove(activity)
  }
  @Synchronized override fun onActivityStarted(activity: Activity) {
    if (restored.remove(activity) != true || !sheets.containsKey(activity)) return
    // A link can supersede the launcher while React is still starting.
    val intent = activity.intent ?: return
    if (intent.action == Intent.ACTION_MAIN && intent.hasCategory(Intent.CATEGORY_LAUNCHER)) {
      launching[activity] = RestoredSheetWindow(activity.window.decorView)
    }
  }

  @Synchronized fun finishRestoration(activity: Activity?) {
    launching.remove(activity)?.release()
  }
  override fun onActivityResumed(activity: Activity) {}
  override fun onActivityPaused(activity: Activity) {}
  override fun onActivityStopped(activity: Activity) = finishRestoration(activity)
}
