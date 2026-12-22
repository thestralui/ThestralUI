package ui.thestral.presentation

import android.content.Context
import android.view.LayoutInflater
import android.view.Menu
import android.view.MenuItem
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.FrameLayout
import android.widget.ImageButton
import androidx.appcompat.widget.PopupMenu
import androidx.coordinatorlayout.widget.CoordinatorLayout
import androidx.core.view.children
import androidx.core.widget.doAfterTextChanged
import com.google.android.material.R as M
import com.google.android.material.appbar.CollapsingToolbarLayout
import com.google.android.material.appbar.MaterialToolbar
import com.google.android.material.bottomappbar.BottomAppBar
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.android.material.button.MaterialButton
import com.google.android.material.floatingactionbutton.FloatingActionButton
import com.google.android.material.navigation.NavigationBarView
import com.google.android.material.navigationrail.NavigationRailView
import com.google.android.material.search.SearchBar
import com.google.android.material.search.SearchView
import com.google.android.material.tabs.TabLayout
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher

@OptimizedRecord
class MaterialNavigationAction : Record {
  @Field var id = ""
  @Field var label = ""
  @Field var systemImage: String? = null
  @Field var disabled = false
  @Field var selected = false
}

@OptimizedRecord
class MaterialNavigationItem : Record {
  @Field var id = ""
  @Field var label = ""
  @Field var accessibilityLabel: String? = null
  @Field var systemImage: String? = null
  @Field var badge: String? = null
  @Field var disabled = false
  @Field var selected = false
  @Field var actions: List<MaterialNavigationAction> = emptyList()
}

@OptimizedRecord
class MaterialNavigationConfig : Record {
  @Field var kind = ""
  @Field var dark = false
  @Field var title = ""
  @Field var subtitle: String? = null
  @Field var back: MaterialNavigationItem? = null
  @Field var items: List<MaterialNavigationItem> = emptyList()
  @Field var iconOnly = false
  @Field var value = ""
  @Field var autoFocus = false
  @Field var submitKey: String? = null
  @Field var dismissLabel: String? = null
  @Field var dismissTestID: String? = null
  @Field var scope: String? = null
}

// WRAP_CONTENT receives the available window height as an AT_MOST spec.
// BottomNavigationView treats a zero-size UNSPECIFIED spec as its minimum
// height, clipping independently rounded text and indicator measurements.
internal fun measureNavigationControl(control: View, widthSpec: Int, windowHeight: Int): Pair<Int, Int> {
  val height = View.MeasureSpec.makeMeasureSpec(windowHeight, View.MeasureSpec.AT_MOST)
  val width = if (control is FloatingActionButton)
    View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED) else widthSpec
  control.measure(width, height)
  return control.measuredWidth to control.measuredHeight
}

class MaterialNavigationView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  private val onAction by EventDispatcher<Map<String, String>>()
  private val onQuery by EventDispatcher<Map<String, String>>()
  private val onSubmit by EventDispatcher<Map<String, String>>()
  private val onFocusChange by EventDispatcher<Map<String, Boolean>>()
  private var config: MaterialNavigationConfig? = null
  private var editor: SearchView? = null
  private var searchBar: SearchBar? = null
  private var defaultDismissLabel: CharSequence? = null
  private var updating = false
  private var popup: PopupMenu? = null
  private val onIntrinsicSize by EventDispatcher<Map<String, Double>>()
  private var naturalSize: Pair<Int, Int>? = null

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val control = getChildAt(0)
    val kind = config?.kind
    if (control != null && (kind == "tabs" || kind == "accessory")) {
      val windowHeight = rootView.height.takeIf { it > 0 } ?: resources.displayMetrics.heightPixels
      val size = measureNavigationControl(control, widthMeasureSpec, windowHeight)
      if (size != naturalSize && size.first > 0 && size.second > 0) {
        naturalSize = size
        val density = resources.displayMetrics.density.toDouble()
        onIntrinsicSize(mapOf("width" to size.first / density, "height" to size.second / density))
      }
    }
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }

  fun configure(next: MaterialNavigationConfig) {
    val old = config
    config = next
    clipChildren = next.kind != "accessory"
    clipToPadding = next.kind != "accessory"
    val theme = themed(next.dark)
    if (next.kind == "search") {
      if (old?.kind != next.kind || old.dark != next.dark) replace(search(theme, next))
      else if (next.scope != old.scope) editor?.hide()
      searchBar?.hint = next.title
      searchBar?.setText(next.value)
      editor?.let {
        it.hint = next.title
        it.toolbar.navigationContentDescription = next.dismissLabel ?: defaultDismissLabel
        it.toolbar.children.filterIsInstance<ImageButton>().firstOrNull()?.inputIdentifier(next.dismissTestID)
        if (next.items.isNotEmpty() || !old?.items.isNullOrEmpty()) {
          it.toolbar.menu.clear()
          it.toolbar.bindActions(next.items)
          searchBar?.apply {
            menu.clear()
            bindActions(next.items)
          }
        }
        it.editText.imeOptions = if (next.submitKey == "return") EditorInfo.IME_ACTION_NONE else EditorInfo.IME_ACTION_SEARCH
        if (it.text.toString() != next.value) {
          updating = true
          it.setText(next.value)
          it.editText.setSelection(it.editText.length())
          updating = false
        }
      }
      return
    }
    replace(when (next.kind) {
      "tabs", "rail" -> tabs(theme, next)
      "circle", "accessory" -> button(theme, next)
      "toolbar" -> BottomAppBar(theme).apply {
        // The React host reserves the navigation bar inset around this view.
        setOnApplyWindowInsetsListener { _, insets -> insets }
        bind(next)
      }
      "large" -> CoordinatorLayout(theme).apply {
        LayoutInflater.from(theme).inflate(R.layout.thestral_large_toolbar, this, true)
        findViewById<MaterialToolbar>(R.id.thestral_toolbar).bind(next)
        findViewById<CollapsingToolbarLayout>(R.id.thestral_collapsing).title = next.title
      }
      else -> MaterialToolbar(theme).apply { bind(next) }
    })
  }

  private fun invoke(item: MaterialNavigationItem, anchor: View) {
    if (item.disabled) return
    if (item.actions.isEmpty()) {
      onAction(mapOf("id" to item.id))
      return
    }
    popup?.dismiss()
    popup = PopupMenu(anchor.context, anchor).also { menu ->
      for (child in item.actions) {
        menu.menu.add(child.label).apply {
          isEnabled = !child.disabled
          val icon = materialIcon(child.systemImage)
          if (icon != 0) setIcon(icon)
          isCheckable = child.selected
          isChecked = child.selected
          setOnMenuItemClickListener {
            onAction(mapOf("id" to child.id, "parent" to item.id))
            true
          }
        }
      }
      menu.setForceShowIcon(true)
      menu.show()
    }
  }

  private fun androidx.appcompat.widget.Toolbar.bind(next: MaterialNavigationConfig) {
    if (next.kind != "toolbar") {
      title = next.title
      subtitle = next.subtitle
    }
    next.back?.let { back ->
      val icon = materialIcon(back.systemImage)
      setNavigationIcon(if (icon != 0) icon else R.drawable.thestral_arrow_back)
      navigationContentDescription = back.label
      setNavigationOnClickListener { invoke(back, it) }
    }
    bindActions(next.items)
  }

  private fun androidx.appcompat.widget.Toolbar.bindActions(items: List<MaterialNavigationItem>) {
    for (item in items) {
      val id = View.generateViewId()
      menu.add(Menu.NONE, id, Menu.NONE, item.label).apply {
        val icon = materialIcon(item.systemImage)
        if (icon != 0) setIcon(icon)
        isEnabled = !item.disabled
        setShowAsAction(MenuItem.SHOW_AS_ACTION_IF_ROOM)
        setOnMenuItemClickListener {
          invoke(item, findViewById<View>(id) ?: this@bindActions)
          true
        }
      }
    }
  }

  private fun button(theme: Context, next: MaterialNavigationConfig): View {
    val item = next.items.first()
    val icon = materialIcon(item.systemImage)
    val button = if (next.kind == "accessory" && icon != 0) {
      FloatingActionButton(theme).apply { setImageResource(icon) }
    } else {
      MaterialButton(theme, null, M.attr.materialIconButtonFilledStyle).apply {
        if (icon != 0) setIconResource(icon) else text = item.label
      }
    }
    button.isEnabled = !item.disabled
    button.isSelected = item.selected
    button.contentDescription = item.label
    button.setOnClickListener { invoke(item, it) }
    return button
  }

  private fun tabs(theme: Context, next: MaterialNavigationConfig): View {
    val navigation = if (next.kind == "rail") NavigationRailView(theme) else BottomNavigationView(theme)
    return if (next.items.size > navigation.maxItemCount && next.kind == "rail") {
      com.google.android.material.navigation.NavigationView(theme).apply {
        next.items.forEachIndexed { index, item ->
          menu.add(0, index + 1, index, item.label).apply {
            isEnabled = !item.disabled
            isCheckable = true
            val icon = materialIcon(item.systemImage)
            if (icon != 0) setIcon(icon)
            androidx.core.view.MenuItemCompat.setContentDescription(this, item.accessibilityLabel ?: item.label)
          }
          if (item.selected) setCheckedItem(index + 1)
        }
        setNavigationItemSelectedListener {
          val item = next.items[it.itemId - 1]
          invoke(item, this)
          item.selected
        }
      }
    } else if (next.kind != "rail" && next.items.size > 5) {
      // BottomNavigationView enforces a five-item limit. Keep every destination
      // available in a horizontally scrollable Material strip on larger routes.
      TabLayout(theme).apply {
        tabMode = TabLayout.MODE_SCROLLABLE
        next.items.forEach { item ->
          val tab = newTab().setContentDescription(item.accessibilityLabel ?: item.label)
          val icon = materialIcon(item.systemImage)
          if (icon != 0) tab.setIcon(icon)
          if (icon == 0 || !next.iconOnly) tab.text = item.label
          addTab(tab, item.selected)
          item.badge?.let { tab.orCreateBadge.text = it }
        }
        val current = selectedTabPosition
        addOnTabSelectedListener(object : TabLayout.OnTabSelectedListener {
          private var restoring = false
          override fun onTabSelected(tab: TabLayout.Tab) {
            if (restoring) return
            // TabLayout announces selection after changing it. Wait for the
            // router's next state before accepting a cancellable tab press.
            if (tab.position != current) {
              restoring = true
              selectTab(getTabAt(current))
              restoring = false
            }
            if (isAttachedToWindow) invoke(next.items[tab.position], this@apply)
          }
          override fun onTabReselected(tab: TabLayout.Tab) = onTabSelected(tab)
          override fun onTabUnselected(tab: TabLayout.Tab) = Unit
        })
      }
    } else navigation.apply {
      // The host reserves the safe area for both the bar and any adjacent action.
      setOnApplyWindowInsetsListener { _, insets -> insets }
      if (next.iconOnly) labelVisibilityMode = NavigationBarView.LABEL_VISIBILITY_UNLABELED
      next.items.forEachIndexed { index, tab ->
        val itemId = index + 1
        menu.add(0, itemId, index, tab.label).apply {
          isEnabled = !tab.disabled
          val icon = materialIcon(tab.systemImage)
          if (icon != 0) setIcon(icon)
          androidx.core.view.MenuItemCompat.setContentDescription(this, tab.accessibilityLabel ?: tab.label)
        }
        tab.badge?.let { label ->
          val badge = getOrCreateBadge(itemId)
          val number = label.toIntOrNull()
          if (number != null) badge.number = number else badge.text = label
        }
        if (tab.selected) selectedItemId = itemId
      }
      setOnItemSelectedListener {
        val tab = next.items[it.itemId - 1]
        invoke(tab, this)
        // React Navigation confirms the route change and can prevent tabPress.
        tab.selected
      }
    }

  }

  private fun search(theme: Context, next: MaterialNavigationConfig): View {
    val bar = SearchBar(theme)
    searchBar = bar
    val field = SearchView(theme)
    editor = field
    field.setupWithSearchBar(bar)
    defaultDismissLabel = field.toolbar.navigationContentDescription
    field.editText.doAfterTextChanged { if (!updating) onQuery(mapOf("text" to it.toString())) }
    field.editText.setOnEditorActionListener { input, _, _ ->
      onSubmit(mapOf("text" to input.text.toString()))
      field.clearFocusAndHideKeyboard()
      true
    }
    field.addTransitionListener { _, _, state ->
      when (state) {
        SearchView.TransitionState.SHOWING -> onFocusChange(mapOf("focused" to true))
        SearchView.TransitionState.SHOWN -> field.requestFocusAndShowKeyboard()
        SearchView.TransitionState.HIDDEN -> onFocusChange(mapOf("focused" to false))
        else -> Unit
      }
    }
    if (next.autoFocus) field.post { if (field.isAttachedToWindow) field.show() }
    return FrameLayout(theme).apply {
      addView(bar, FrameLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT))
      addView(field, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    }
  }

  override fun onDetachedFromWindow() {
    popup?.dismiss()
    popup = null
    super.onDetachedFromWindow()
  }
}
