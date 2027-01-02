package ui.thestral.presentation

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.text.Selection
import android.text.Spannable
import android.text.SpannableString
import android.text.style.ForegroundColorSpan
import android.view.ActionMode
import android.view.ContextThemeWrapper
import android.view.GestureDetector
import android.view.Menu
import android.view.KeyEvent
import android.view.MenuItem
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.ListView
import android.widget.TextView
import androidx.appcompat.widget.PopupMenu
import androidx.core.view.MenuCompat
import androidx.core.view.MenuItemCompat
import androidx.core.view.allViews
import com.facebook.react.R as ReactR
import com.google.android.material.R as M
import com.google.android.material.color.MaterialColors
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.util.UUID
import org.json.JSONArray
import org.json.JSONObject

// Only windows added by this presentation use this context. Keep the native
// list and its keyboard selection, scroll position and submenu stack alive
// across a palette change. PopupMenu has no public list or updateTheme API.
private class MenuContext(base: Context) : ContextThemeWrapper(base, base.resources.newTheme().apply { setTo(base.theme) }) {
  private val lists = mutableSetOf<ListView>()
  var navigate: ((Int) -> Boolean)? = null
  private val windows by lazy {
    val original = baseContext.getSystemService(WINDOW_SERVICE) as WindowManager
    object : WindowManager by original {
      override fun addView(view: View, params: ViewGroup.LayoutParams) {
        original.addView(view, params)
        view.allViews.filterIsInstance<ListView>().forEach { list ->
          lists.add(list)
          // PopupMenu normally closes after every item click. Route managed
          // navigation without closing, while leaving leaf actions to AppCompat.
          navigate?.let { move ->
            val originalClick = list.onItemClickListener
            list.setOnItemClickListener { parent, child, position, id ->
              if (!move(position)) originalClick?.onItemClick(parent, child, position, id)
            }
            list.setOnKeyListener { _, key, event ->
              (key == KeyEvent.KEYCODE_BACK || key == KeyEvent.KEYCODE_ESCAPE) &&
                event.action == KeyEvent.ACTION_DOWN && move(-1)
            }
          }
          list.addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
            override fun onViewAttachedToWindow(view: View) {}
            override fun onViewDetachedFromWindow(view: View) { lists.remove(list) }
          })
        }
      }
    }
  }
  override fun getSystemService(name: String): Any? =
    if (name == WINDOW_SERVICE) windows else super.getSystemService(name)

  fun retheme(next: Context) {
    theme.setTo(next.theme)
    val surface = MaterialColors.getColor(next, M.attr.colorSurface, Color.TRANSPARENT)
    val text = next.obtainStyledAttributes(intArrayOf(android.R.attr.textColorPrimary))
    val colors = try { text.getColorStateList(0) } finally { text.recycle() }
    for (list in lists) {
      // Backgrounds are owned by PopupWindow. Tint the drawable in place
      // to preserve its shape and elevation.
      var parent: View? = list
      while (parent != null && parent.background == null) parent = parent.parent as? View
      parent?.backgroundTintList = ColorStateList.valueOf(surface)
      list.invalidateViews()
      if (colors != null) list.post {
        list.allViews.filterIsInstance<TextView>().forEach { it.setTextColor(colors) }
      }
    }
  }
}

/** Keep the exact action ids attached to the displayed menu, even after a React update. */
internal class MaterialMenuSession(
  private val display: (String) -> Unit,
  private val action: (String) -> Unit,
  private val deferred: (String, String) -> Unit
) {
  var items: String? = null
  var submenuPath: List<String>? = null
  var onSubmenuChange: ((List<String>) -> Unit)? = null
  private var displayedPath: List<String>? = null
  private var displayedItems: String? = null
  private val destinations = mutableMapOf<Int, List<String>>()
  private var levelPath = emptyList<String>()

  private fun navigate(menu: Menu, position: Int): Boolean {
    val path = if (position < 0) {
      if (levelPath.isEmpty()) return false
      levelPath.dropLast(1)
    } else {
      if (position >= menu.size()) return false
      destinations[menu.getItem(position).itemId] ?: return false
    }
    onSubmenuChange?.invoke(path)
    return true
  }

  fun refreshLevel() {
    val current = popup ?: return
    if (submenuPath == displayedPath && (submenuPath == null || items == displayedItems)) return
    clearRows()
    current.menu.clear()
    populate(current.menu, context = palette, notify = false)
  }

  private var popup: PopupMenu? = null
  private var palette: MenuContext? = null
  private val destructive = mutableMapOf<MenuItem, String>()
  fun retheme(theme: Context) {
    palette?.retheme(theme)
    destructive.forEach { (item, title) -> styleDestructive(item, title, theme) }
  }

  private fun styleDestructive(item: MenuItem, title: String, context: Context) {
    val error = MaterialColors.getColor(context, androidx.appcompat.R.attr.colorError, Color.RED)
    val color = if (item.isEnabled) error else MaterialColors.compositeARGBWithAlpha(error, 97)
    item.title = SpannableString(title).apply {
      setSpan(ForegroundColorSpan(color), 0, length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
    }
    item.icon?.mutate()?.setTint(color)
  }
  val gravity get() = popup?.gravity ?: android.view.Gravity.NO_GRAVITY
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
    clearRows()
    palette = null
  }

  private fun clearRows() {
    destinations.clear()
    loaders.forEach { pending.remove(it) }
    loaders.clear()
    destructive.clear()
  }

  fun show(anchor: View, single: Boolean, theme: Context = anchor.context, onDismiss: (() -> Unit)? = null) {
    close()
    val context = MenuContext(theme)
    palette = context
    val popupMenu = PopupMenu(context, anchor, android.view.Gravity.START)
    popup = popupMenu
    if (submenuPath != null) {
      popupMenu.setForceShowIcon(true)
      context.navigate = { position -> navigate(popupMenu.menu, position) }
    }
    populate(popupMenu.menu, single, context)
    popupMenu.setOnDismissListener {
      if (popup === popupMenu) {
        popup = null
        close()
        onDismiss?.invoke()
      }
    }
    popupMenu.show()
  }

  private fun branch(nodes: JSONArray, id: String): JSONObject? {
    for (index in 0 until nodes.length()) {
      val item = nodes.getJSONObject(index)
      if (item.optBoolean("disabled")) continue
      when (item.optString("type")) {
        "section", "group" -> branch(item.getJSONArray("items"), id)?.let { return it }
        "submenu" -> if (item.getString("id") == id) return item
      }
    }
    return null
  }

  private fun navigationItem(item: MenuItem, path: List<String>) {
    if (!item.isEnabled) return
    destinations[item.itemId] = path
    item.setOnMenuItemClickListener {
      onSubmenuChange?.invoke(path)
      true
    }
  }

  fun populate(menu: Menu, single: Boolean = false, context: Context? = palette, notify: Boolean = true) {
    var source = JSONArray(items ?: "[]")
    if (notify) source.optJSONObject(0)?.let { display(it.getString("id")) }
    displayedPath = submenuPath
    displayedItems = items
    levelPath = emptyList()
    var title = ""
    for (id in submenuPath.orEmpty()) {
      val row = branch(source, id) ?: break
      levelPath = levelPath + id
      title = row.optString("title")
      source = row.getJSONArray("items")
    }
    val level = Level()
    if (levelPath.isNotEmpty()) {
      val back = menu.add(Menu.NONE, View.generateViewId(), level.order++, title)
      back.setIcon(R.drawable.thestral_arrow_back)
      if (context != null) MenuItemCompat.setContentDescription(back, context.getString(androidx.appcompat.R.string.abc_action_bar_up_description))
      navigationItem(back, levelPath.dropLast(1))
    }
    append(menu, source, single, context, level)
  }

  // Android keeps equal-order items in insertion order. Allocate one slot
  // per source row, and give the entire deferred result its original slot.
  private class Level(var order: Int = 0, var group: Int = 1)

  private fun append(menu: Menu, source: JSONArray, single: Boolean, context: Context?,
                     level: Level, slot: Int? = null) {
    for (i in 0 until source.length()) {
      val entry = source.getJSONObject(i)
      val id = entry.getString("id")
      val title = entry.optString("title")
      val symbol = materialIcon(entry.optString("systemImage"), context)
      val order = slot ?: level.order++
      val group = level.group
      val itemID = View.generateViewId()
      when (entry.optString("type")) {
        "group", "section" -> {
          MenuCompat.setGroupDividerEnabled(menu, true)
          level.group++
          if (title.isNotBlank()) menu.add(level.group, itemID, order, title).isEnabled = false
          append(menu, entry.getJSONArray("items"), single, context, level, slot)
          level.group++
        }
        "submenu" -> {
          if (submenuPath != null) {
            val row = menu.add(group, itemID, order, title)
            row.isEnabled = !entry.optBoolean("disabled")
            row.setIcon(if (symbol != 0) symbol else R.drawable.thestral_arrow_forward)
            navigationItem(row, levelPath + id)
            continue
          }
          val submenu = menu.addSubMenu(group, itemID, order, title)
          if (symbol != 0) submenu.setIcon(symbol)
          submenu.item.isEnabled = !entry.optBoolean("disabled")
          submenu.item.setOnMenuItemClickListener {
            if (submenu.size() == 0) append(submenu, entry.getJSONArray("items"), false, context, Level())
            false // let Android open the prepared submenu
          }
        }
        "deferred" -> {
          val request = UUID.randomUUID().toString()
          menu.add(group, itemID, order, androidx.appcompat.R.string.abc_action_menu_overflow_description).apply {
            setIcon(R.drawable.thestral_more_horiz)
            isEnabled = false
          }
          loaders.add(request)
          pending[request] = { result ->
            loaders.remove(request)
            menu.removeItem(itemID)
            append(menu, result, single, context, Level(group = group), order)
          }
          deferred(id, request)
        }
        else -> {
          val mixed = entry.optString("state") == "mixed"
          val caption = if (mixed) "− $title" else title
          val item = menu.add(group, itemID, order, caption)
          if (mixed && context != null) {
            val label = if (entry.isNull("accessibilityLabel")) title else entry.getString("accessibilityLabel")
            MenuItemCompat.setContentDescription(item, "$label, " + context.getString(ReactR.string.state_mixed_description))
          } else if (!entry.isNull("accessibilityLabel")) {
            MenuItemCompat.setContentDescription(item, entry.getString("accessibilityLabel"))
          }
          if (symbol != 0) item.setIcon(symbol)
          item.isEnabled = !entry.optBoolean("disabled")
          if (context != null && entry.optBoolean("destructive")) {
            destructive[item] = caption
            styleDestructive(item, caption, context)
          }
          if (entry.has("state") && !mixed) {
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
    if (single) menu.setGroupCheckable(level.group, true, true)
  }
}

class MaterialInteractionView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onSubmenuChange by EventDispatcher<Map<String, List<String>>>()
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
  var menuLongPress = false
    set(value) {
      field = value
      if (command) updateTrigger()
    }
  private fun updateTrigger() {
    setOnClickListener(if (command && !menuLongPress) OnClickListener { onMenuRequest(emptyMap()) } else null)
    isClickable = command && !menuLongPress
    isLongClickable = !command || menuLongPress
  }

  private val contextActions = OnCreateContextMenuListener { target, _, _ -> menu.populate(target, context = context) }
  private val edit get() = mode == "edit"
  private val command get() = mode == "command"
  var mode = "context"
    set(value) {
      if (field == value) return
      menu.close()
      field = value
      if (!edit) unbindEditor()
      // TextView asks its ancestors for a context menu before it attempts
      // native word selection. An edit trigger must let that request pass.
      setOnCreateContextMenuListener(if (edit || command) null else contextActions)
      updateTrigger()
    }
  var menuOpen = false
  var colorScheme: String? = null
  private var displayedDark: Boolean? = null
  internal fun commandTheme(): Context {
    val base = appContext.currentActivity ?: context
    return when (colorScheme) {
      "dark" -> base.materialTheme(true)
      "light" -> base.materialTheme(false)
      else -> base.materialTheme()
    }
  }

  // React owns the open request. Wait for Yoga to position the anchor before
  // measuring the popup, including for a menu that starts out open.
  fun updateCommand() {
    if (!command) return
    if (!menuOpen || !hasActions()) {
      menu.close()
    } else if (isAttachedToWindow && width > 0 && height > 0) {
      val theme = commandTheme()
      val dark = !MaterialColors.isColorLight(MaterialColors.getColor(theme, M.attr.colorSurface, Color.WHITE))
      val changed = displayedDark != dark
      displayedDark = dark
      if (menu.showing) {
        if (changed) menu.retheme(theme)
        menu.refreshLevel()
        return
      }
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
      menu.populate(target, context = context)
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
    menu.onSubmenuChange = { onSubmenuChange(mapOf("path" to it)) }
    setOnLongClickListener {
      if (command && menuLongPress) { onMenuRequest(emptyMap()); true }
      else edit && startActionMode(callback, ActionMode.TYPE_FLOATING) != null
    }
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    if (command && !menuLongPress) return super.dispatchTouchEvent(event)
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
    if (command && !menuLongPress) return true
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

  private var wasSelectable = false
  private var originalCallback: ActionMode.Callback? = null
  private fun unbindEditor() {
    val field = editor ?: return
    active?.finish()
    if (field.customSelectionActionModeCallback === callback) {
      field.customSelectionActionModeCallback = originalCallback
    }
    if (!wasSelectable) field.setTextIsSelectable(false)
    editor = null
    originalCallback = null
  }

  private fun bindEditor() {
    val target = if (edit && selectedText != null) selectionTarget(this) else null
    if (target !== editor) {
      unbindEditor()
      editor = target
      wasSelectable = target?.isTextSelectable == true
      originalCallback = target?.customSelectionActionModeCallback
    }
    target?.apply {
      if (!isTextSelectable) setTextIsSelectable(true)
      customSelectionActionModeCallback = callback
    }
  }

  override fun onDetachedFromWindow() {
    childTap = false
    unbindEditor()
    active?.finish()
    menu.close()
    super.onDetachedFromWindow()
  }
}
