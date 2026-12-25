package ui.thestral.presentation

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.text.Selection
import android.text.Spannable
import android.view.ActionMode
import android.view.GestureDetector
import android.view.Menu
import android.view.MenuItem
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.appcompat.widget.PopupMenu
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.util.UUID
import org.json.JSONArray

/** Keep the exact action ids attached to the displayed menu, even after a React update. */
internal class MaterialMenuSession(
  private val display: (String) -> Unit,
  private val action: (String) -> Unit,
  private val deferred: (String, String) -> Unit
) {
  var items: String? = null
  private var popup: PopupMenu? = null
  val showing get() = popup != null
  fun dismiss() { popup?.dismiss() }
  private val loaders = mutableSetOf<String>()
  companion object {
    private val pending = mutableMapOf<String, (JSONArray) -> Unit>()
    fun resolve(request: String, children: String) {
      pending.remove(request)?.invoke(JSONArray(children))
    }
  }

  fun close() {
    val previous = popup
    popup = null
    previous?.dismiss()
    loaders.forEach { pending.remove(it) }
    loaders.clear()
  }

  fun show(anchor: View, single: Boolean, theme: Context = anchor.context, onDismiss: (() -> Unit)? = null) {
    close()
    val popupMenu = PopupMenu(theme, anchor)
    popup = popupMenu
    populate(popupMenu.menu, single)
    popupMenu.setOnDismissListener {
      if (popup === popupMenu) {
        popup = null
        close()
        onDismiss?.invoke()
      }
    }
    popupMenu.show()
  }

  fun populate(menu: Menu, single: Boolean = false) {
    val source = JSONArray(items ?: "[]")
    source.optJSONObject(0)?.let { display(it.getString("id")) }
    append(menu, source, single)
  }

  private fun append(menu: Menu, source: JSONArray, single: Boolean) {
    for (i in 0 until source.length()) {
      val entry = source.getJSONObject(i)
      val id = entry.getString("id")
      val title = entry.optString("title")
      val symbol = materialIcon(entry.optString("systemImage"))
      when (entry.optString("type")) {
        "group", "section" -> append(menu, entry.getJSONArray("items"), single)
        "submenu" -> {
          val submenu = menu.addSubMenu(title)
          if (symbol != 0) submenu.setIcon(symbol)
          append(submenu, entry.getJSONArray("items"), false)
        }
        "deferred" -> {
          val request = UUID.randomUUID().toString()
          val placeholder = menu.add(androidx.appcompat.R.string.abc_action_menu_overflow_description).apply {
            setIcon(R.drawable.thestral_more_horiz)
            isEnabled = false
          }
          loaders.add(request)
          pending[request] = { result ->
            loaders.remove(request)
            placeholder.isVisible = false
            append(menu, result, single)
          }
          deferred(id, request)
        }
        else -> {
          val item = menu.add(if (single) 1 else Menu.NONE, View.generateViewId(), Menu.NONE, title)
          if (!entry.isNull("accessibilityLabel")) {
            androidx.core.view.MenuItemCompat.setContentDescription(item, entry.getString("accessibilityLabel"))
          }
          if (symbol != 0) item.setIcon(symbol)
          item.isEnabled = !entry.optBoolean("disabled")
          if (entry.has("state")) {
            item.isCheckable = true
            item.isChecked = entry.optString("state") == "on"
          }
          item.setOnMenuItemClickListener {
            action(id)
            true
          }
        }
      }
    }
    if (single) menu.setGroupCheckable(1, true, true)
  }
}

class MaterialInteractionView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onMenuRequest by EventDispatcher<Map<String, String>>()
  private val onMenuDismiss by EventDispatcher<Map<String, String>>()
  private val onMenuAction by EventDispatcher<Map<String, String>>()
  private val onMenuDisplay by EventDispatcher<Map<String, String>>()
  private val onMenuDeferred by EventDispatcher<Map<String, String>>()
  internal val menu = MaterialMenuSession(
    { onMenuDisplay(mapOf("id" to it)) },
    {
      onMenuAction(mapOf("id" to it))
      active?.finish()
    },
    { id, request -> onMenuDeferred(mapOf("id" to id, "request" to request)) }
  )
  private val contextActions = OnCreateContextMenuListener { target, _, _ -> menu.populate(target) }
  private val edit get() = mode == "edit"
  private val command get() = mode == "command"
  var mode = "context"
    set(value) {
      if (field == value) return
      menu.close()
      field = value
      // TextView asks its ancestors for a context menu before it attempts
      // native word selection. An edit trigger must let that request pass.
      setOnCreateContextMenuListener(if (edit || command) null else contextActions)
      setOnClickListener(if (command) OnClickListener { onMenuRequest(emptyMap()) } else null)
      isClickable = command
      isLongClickable = !command
    }
  var menuOpen = false

  // React owns the open request. Wait for Yoga to position the anchor before
  // measuring the popup, including for a menu that starts out open.
  fun updateCommand() {
    if (!command) return
    if (!menuOpen || !hasActions()) {
      menu.close()
    } else if (isAttachedToWindow && width > 0 && height > 0 && !menu.showing) {
      val theme = (appContext.currentActivity ?: context).materialTheme()
      menu.show(this, false, theme) {
        menuOpen = false
        onMenuDismiss(emptyMap())
      }
    }
  }
  var selectedText: String? = null
  private var active: ActionMode? = null
  private var editor: TextView? = null
  private var childTap = false
  private val hold = GestureDetector(context, object : GestureDetector.SimpleOnGestureListener() {
    override fun onDown(event: MotionEvent) = true
    override fun onLongPress(event: MotionEvent) {
      if (childTap && isAttachedToWindow && performLongClick(event.x, event.y)) cancelChild(event)
    }
  })

  private fun cancelChild(event: MotionEvent) {
    val cancel = MotionEvent.obtain(event).apply { action = MotionEvent.ACTION_CANCEL }
    try {
      super.dispatchTouchEvent(cancel)
    } finally {
      cancel.recycle()
    }
  }

  private fun hasTapTarget(parent: ViewGroup, x: Float, y: Float): Boolean {
    for (index in parent.childCount - 1 downTo 0) {
      val child = parent.getChildAt(index)
      val localX = x + parent.scrollX - child.x
      val localY = y + parent.scrollY - child.y
      if (child.visibility != View.VISIBLE || localX < 0 || localY < 0 ||
        localX >= child.width || localY >= child.height) continue
      if (child.isEnabled && child.isClickable) return true
      if (child is ViewGroup && hasTapTarget(child, localX, localY)) return true
    }
    return false
  }

  private val callback = object : ActionMode.Callback {
    override fun onCreateActionMode(mode: ActionMode, target: Menu): Boolean {
      active = mode
      (editor?.text as? Spannable)?.let { Selection.selectAll(it) }
      target.clear()
      if (selectedText != null) target.add(Menu.NONE, android.R.id.copy, 0, android.R.string.copy)
      menu.populate(target)
      return true
    }
    override fun onPrepareActionMode(mode: ActionMode, target: Menu) = false
    override fun onActionItemClicked(mode: ActionMode, item: MenuItem): Boolean {
      if (item.itemId == android.R.id.copy) {
        val field = editor
        val copy = if (field == null) selectedText else {
          val value = field.text
          val start = field.selectionStart
          val end = field.selectionEnd
          val lower = minOf(start, end).coerceAtMost(value.length)
          val upper = maxOf(start, end).coerceAtMost(value.length)
          if (lower < 0 || lower == upper) null else value.subSequence(lower, upper).toString()
        }
        if (copy != null) context.getSystemService(ClipboardManager::class.java)
          .setPrimaryClip(ClipData.newPlainText(null, copy))
      }
      mode.finish()
      return true
    }
    override fun onDestroyActionMode(mode: ActionMode) {
      active = null
      menu.close()
    }
  }

  init {
    alignMaterialFrame()
    setOnCreateContextMenuListener(contextActions)
    setOnLongClickListener {
      if (!edit) false else startActionMode(callback, ActionMode.TYPE_FLOATING) != null
    }
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    if (command) return super.dispatchTouchEvent(event)
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      if (edit) bindEditor()
      childTap = (!edit || editor == null) && hasActions() && hasTapTarget(this, event.x, event.y)
    }
    // Let a nested native button handle taps. Cancel its press only after
    // Android has recognized the hold and opened the context menu.
    if (childTap) hold.onTouchEvent(event)
    return super.dispatchTouchEvent(event)
  }

  override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
    if (command) return true
    if (edit && event.actionMasked == MotionEvent.ACTION_DOWN) bindEditor()
    if (childTap || (edit && editor != null) || !hasActions())
      return super.onInterceptTouchEvent(event)
    // React containers consume DOWN even in the padding around their labels.
    return true
  }

  private fun hasActions() = (edit && selectedText != null) || (menu.items != null && menu.items != "[]")

  private fun selectionTarget(view: View): TextView? {
    if (view is TextView && view.text.toString() == selectedText) return view
    if (view is ViewGroup) for (index in 0 until view.childCount)
      selectionTarget(view.getChildAt(index))?.let { return it }
    return null
  }

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
    bindEditor()
    updateCommand()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    updateCommand()
  }

  private fun bindEditor() {
    val target = if (edit && selectedText != null) selectionTarget(this) else null
    if (target !== editor) {
      editor?.customSelectionActionModeCallback = null
      editor = target
    }
    target?.apply {
      if (!isTextSelectable) setTextIsSelectable(true)
      customSelectionActionModeCallback = callback
    }
  }

  override fun onDetachedFromWindow() {
    childTap = false
    active?.finish()
    menu.close()
    super.onDetachedFromWindow()
  }
}
