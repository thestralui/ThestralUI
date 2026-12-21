package ui.thestral.presentation

import android.content.Context
import android.os.Build
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.accessibility.AccessibilityEvent
import android.widget.TextView
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.allViews
import androidx.core.view.doOnDetach
import androidx.core.view.doOnPreDraw
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.views.modal.ReactModalHostView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

// A selectable TextView can omit the long-click flag even when React has
// registered the reader action. Preserve its delegate, including Copy and
// text selection, and expose the flag only while that action is available.
private class ShareTextDelegate(original: View.AccessibilityDelegate) : AccessibilityDelegateCompat(original) {
  override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
    super.onInitializeAccessibilityNodeInfo(host, info)
    if (host is TextView && host.isTextSelectable && host.isEnabled && host.text.isNotEmpty() &&
      info.actionList.any { it.id == AccessibilityNodeInfoCompat.ACTION_LONG_CLICK }) {
      info.isLongClickable = true
    }
  }
}

private fun TextView.isPreviewField() = isTextSelectable && !onCheckIsTextEditor() &&
  text.isNotEmpty() && getTag(com.facebook.react.R.id.accessibility_actions) != null

private fun TextView.installShareDelegate(value: String) {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
    ViewCompat.getAccessibilityDelegate(this) is ShareTextDelegate || !value.contentEquals(text)) return
  val original = accessibilityDelegate ?: View.AccessibilityDelegate()
  ViewCompat.setAccessibilityDelegate(this, ShareTextDelegate(original))
  // A service may already have cached the node before the layout callback.
  sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
}

// ReactTextViewManager can replace the delegate without another layout event.
// Watch each registered field, even when its first layout follows dialog entry.
private fun TextView.watchShareText(value: String) {
  val watching = getTag(R.id.thestral_share_text) != null
  setTag(R.id.thestral_share_text, value)
  if (watching) return
  val frames = viewTreeObserver
  val listener = ViewTreeObserver.OnPreDrawListener {
    val current = getTag(R.id.thestral_share_text) as? String
    if (current != null && isPreviewField()) installShareDelegate(current)
    true
  }
  frames.addOnPreDrawListener(listener)
  doOnDetach {
    setTag(R.id.thestral_share_text, null)
    if (frames.isAlive) frames.removeOnPreDrawListener(listener)
  }
}

internal fun prepareShareText(view: View, value: String) {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || view !is TextView ||
    !view.isTextSelectable || value.isEmpty() || !value.contentEquals(view.text)) return
  if (view.isAttachedToWindow && view.isPreviewField()) view.watchShareText(value)
  view.installShareDelegate(value)
}

internal fun watchSharePreview(content: View) {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
  for (field in content.allViews) {
    if (field is TextView && field.isPreviewField()) prepareShareText(field, field.text.toString())
  }
}

internal fun attachPresentationContent(content: ViewGroup) {
  // A modal's scroll view belongs to a different window from the
  // navigation pane. Observe fresh reader focus in that window only.
  val focus = SheetScrollFocus()
  focus.attach(content)
  content.doOnDetach { focus.detach() }
  content.doOnPreDraw { watchSharePreview(it) }
}

internal fun selectShareText(view: View, value: String): Boolean {
  if (view !is TextView || value.isEmpty()) return false
  // A queued action can arrive after replacement. A focus listener can
  // also change the field synchronously before Android performs Select all.
  fun current() = view.isShown && view.isEnabled && view.isTextSelectable && value.contentEquals(view.text)
  return current() && view.requestFocus() && view.isFocused && current() &&
    view.onTextContextMenuItem(android.R.id.selectAll)
}

/** The presentation's Android window owns input dispatch, accessibility and Back. */
class MaterialPresentationWindow(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onRequestClose by EventDispatcher<Map<String, String>>()
  private val onViewport by EventDispatcher<Map<String, Double>>()
  private val reactContext = context as ThemedReactContext
  val windowHost = ReactModalHostView(reactContext).apply {
    transparent = true
    statusBarTranslucent = true
    navigationBarTranslucent = true
    eventDispatcher = UIManagerHelper.getEventDispatcher(reactContext)
    onRequestCloseListener = ReactModalHostView.OnRequestCloseListener { onRequestClose(emptyMap()) }
    onShowListener = android.content.DialogInterface.OnShowListener {
      val content = dialog?.findViewById<ViewGroup>(android.R.id.content) ?: return@OnShowListener
      attachPresentationContent(content)
      content.addOnLayoutChangeListener { _, left, top, right, bottom, oldLeft, oldTop, oldRight, oldBottom ->
        if (right - left != oldRight - oldLeft || bottom - top != oldBottom - oldTop) {
          publishViewport(right - left, bottom - top)
        }
      }
      publishViewport(content.width, content.height)
    }
  }

  init {
    addView(windowHost, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    windowHost.id = id
    windowHost.showOrUpdate()
  }

  private fun publishViewport(width: Int, height: Int) {
    if (width < 1 || height < 1) return
    val density = resources.displayMetrics.density.toDouble()
    onViewport(mapOf("width" to width / density, "height" to height / density))
  }
}
