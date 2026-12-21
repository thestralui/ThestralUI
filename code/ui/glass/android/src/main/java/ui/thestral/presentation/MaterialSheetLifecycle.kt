package ui.thestral.presentation

import android.app.Activity
import android.view.View
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.findViewTreeLifecycleOwner
import com.google.android.material.bottomsheet.BottomSheetDialog

/**
 * Fabric can release a sheet host after Android has removed the activity's windows.
 * Dismiss the attached dialog at activity destruction, while it still has a decor.
 * Screens can then safely perform its own dismissal when the surface is dropped.
 */
internal class MaterialSheetLifecycle : DefaultLifecycleObserver {
  private var host: LifecycleOwner? = null
  private var sheet: BottomSheetDialog? = null

  fun attach(activity: Activity?, content: View) {
    detach()
    val owner = activity as? LifecycleOwner ?: return
    val dialog = content.rootView.findViewTreeLifecycleOwner() as? BottomSheetDialog ?: return
    host = owner
    sheet = dialog
    owner.lifecycle.addObserver(this)
  }

  override fun onDestroy(owner: LifecycleOwner) {
    if (owner !== host) return
    val dialog = sheet
    detach()
    if (dialog?.isShowing == true && dialog.window?.decorView?.isAttachedToWindow == true) {
      dialog.dismiss()
    }
  }

  fun detach() {
    host?.lifecycle?.removeObserver(this)
    host = null
    sheet = null
  }
}
