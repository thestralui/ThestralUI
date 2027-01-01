package ui.thestral.presentation

import android.content.Context
import android.graphics.drawable.Drawable
import android.graphics.drawable.LayerDrawable
import android.view.LayoutInflater
import android.view.Menu
import android.view.MenuItem
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.FrameLayout
import android.widget.ImageButton
import androidx.appcompat.content.res.AppCompatResources
import androidx.appcompat.widget.PopupMenu
import androidx.appcompat.widget.Toolbar
import androidx.coordinatorlayout.widget.CoordinatorLayout
import androidx.core.view.children
import androidx.core.widget.doAfterTextChanged
import androidx.recyclerview.widget.RecyclerView
import com.google.android.material.R as M
import com.google.android.material.appbar.CollapsingToolbarLayout
import com.google.android.material.appbar.MaterialToolbar
import com.google.android.material.bottomappbar.BottomAppBar
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.android.material.button.MaterialButton
import com.google.android.material.color.MaterialColors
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
  @Field var testID: String? = null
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
  @Field var eventCount: Int? = null
  @Field var autoFocus = false
  @Field var submitKey: String? = null
  @Field var dismissLabel: String? = null
  @Field var testID: String? = null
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
  private val onQuery by EventDispatcher<Map<String, Any>>()
  private val onSubmit by EventDispatcher<Map<String, String>>()
  private val onFocusChange by EventDispatcher<Map<String, Boolean>>()
  private var config: MaterialNavigationConfig? = null
  private var editor: SearchView? = null
  private var searchBar: SearchBar? = null
  private var defaultDismissLabel: CharSequence? = null
  private var defaultDismissIcon: Drawable? = null
  private var updating = false
  private var nativeEventCount = 0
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
      // The IME can deliver several edits before React commits the first one.
      // Never replace newer text or its composing span with an older render.
      val acknowledged = next.eventCount ?: nativeEventCount
      val value = if (acknowledged < nativeEventCount) editor?.text?.toString() ?: next.value else next.value
      nativeEventCount = maxOf(nativeEventCount, acknowledged)
      val created = old?.kind != next.kind || old.dark != next.dark
      if (created) replace(search(theme, next))
      else if (next.scope != old.scope) editor?.hide()
      searchBar?.inputIdentifier(if (editor?.isShowing == true) null else next.testID)
      searchBar?.hint = next.title
      searchBar?.setText(value)
      editor?.let {
        it.editText.inputIdentifier(next.testID)
        it.hint = next.title
        if (created || old.items != next.items || old.dismissLabel != next.dismissLabel ||
          old.dismissTestID != next.dismissTestID) {
          it.bindSearchActions(next)
          searchBar?.apply {
            menu.clear()
            bindActions(next.items)
          }
        }
        it.editText.imeOptions = if (next.submitKey == "return") EditorInfo.IME_ACTION_NONE else EditorInfo.IME_ACTION_SEARCH
        if (it.text.toString() != value) {
          updating = true
          it.setText(value)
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
          val icon = materialIcon(child.systemImage, context)
          if (icon != 0) setIcon(icon)
          isCheckable = child.selected
          isChecked = child.selected
          setOnMenuItemClickListener {
            onAction(mapOf("id" to child.id, "parent" to item.id))
            true
          }
        }
      }
      menu.show()
    }
  }

  private fun Toolbar.toolbarIcon(resource: Int): Drawable {
    val icon = requireNotNull(AppCompatResources.getDrawable(context, resource)).mutate()
    MaterialColors.getColorStateListOrNull(context, androidx.appcompat.R.attr.colorControlNormal)
      ?.let(icon::setTintList)
    // AppCompat resets the bounds from intrinsic size when binding the
    // action. Give app and framework drawables the same 24dp box as our vectors.
    val size = resources.getDimensionPixelSize(M.dimen.m3_comp_nav_bar_item_icon_size)
    if (icon.intrinsicWidth == size && icon.intrinsicHeight == size) return icon
    return LayerDrawable(arrayOf(icon)).apply { setLayerSize(0, size, size) }
  }

  private fun Toolbar.bind(next: MaterialNavigationConfig) {
    if (next.kind != "toolbar") {
      title = next.title
      subtitle = next.subtitle
    }
    next.back?.let { back ->
      val icon = materialIcon(back.systemImage, context)
      navigationIcon = toolbarIcon(if (icon != 0) icon else R.drawable.thestral_arrow_back)
      navigationContentDescription = back.label
      setNavigationOnClickListener { invoke(back, it) }
      children.filterIsInstance<ImageButton>().firstOrNull()?.inputIdentifier(back.id)
    }
    trackActionIdentifiers()
    bindActions(next.items)
  }

  // AppCompat moves actions between the toolbar and overflow as the width
  // changes. Bind the visible buttons after layout, by their native menu IDs.
  private fun Toolbar.trackActionIdentifiers() {
    addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> bindActionIdentifiers() }
  }

  private fun Toolbar.bindActionIdentifiers() {
    val next = config ?: return
    for (index in 0 until menu.size()) {
      val id = next.items.getOrNull(index)?.id ?: next.dismissTestID
      findViewById<View>(menu.getItem(index).itemId)?.inputIdentifier(id)
    }
  }

  private fun SearchView.bindSearchActions(next: MaterialNavigationConfig) {
    val label = next.dismissLabel
    toolbar.navigationContentDescription = label ?: defaultDismissLabel
    toolbar.navigationIcon = if (label == null) defaultDismissIcon else null
    toolbar.children.filterIsInstance<ImageButton>().firstOrNull()?.inputIdentifier(next.dismissTestID)
    toolbar.menu.clear()
    toolbar.bindActions(next.items)
    // A custom dismiss action follows the query and any search accessories.
    // Without one, Material keeps its standard leading navigation button.
    if (label != null) {
      toolbar.menu.add(Menu.NONE, View.generateViewId(), Menu.NONE, label).apply {
        setIcon(R.drawable.thestral_close)
        setShowAsAction(MenuItem.SHOW_AS_ACTION_ALWAYS)
        setOnMenuItemClickListener {
          hide()
          true
        }
      }
      toolbar.bindActionIdentifiers()
    }
  }

  private fun Toolbar.bindActions(items: List<MaterialNavigationItem>) {
    for (item in items) {
      val id = View.generateViewId()
      menu.add(Menu.NONE, id, Menu.NONE, item.label).apply {
        val icon = materialIcon(item.systemImage, context)
        if (icon != 0) setIcon(toolbarIcon(icon))
        isEnabled = !item.disabled
        setShowAsAction(MenuItem.SHOW_AS_ACTION_IF_ROOM)
        setOnMenuItemClickListener {
          invoke(item, findViewById<View>(id) ?: this@bindActions)
          true
        }
      }
    }
    bindActionIdentifiers()
  }

  private fun button(theme: Context, next: MaterialNavigationConfig): View {
    val item = next.items.first()
    val icon = materialIcon(item.systemImage, context)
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
    button.inputIdentifier(item.id)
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
            val icon = materialIcon(item.systemImage, context)
            if (icon != 0) setIcon(icon)
            androidx.core.view.MenuItemCompat.setContentDescription(this, item.accessibilityLabel ?: item.label)
          }
          if (item.selected) setCheckedItem(index + 1)
        }
        // The long sidebar recycles its rows as they scroll into view.
        children.filterIsInstance<RecyclerView>().firstOrNull()?.addOnChildAttachStateChangeListener(
          object : RecyclerView.OnChildAttachStateChangeListener {
            override fun onChildViewAttachedToWindow(view: View) {
              view.inputIdentifier(next.items.getOrNull(view.id - 1)?.testID)
            }
            override fun onChildViewDetachedFromWindow(view: View) = Unit
          }
        )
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
          val icon = materialIcon(item.systemImage, context)
          if (icon != 0) tab.setIcon(icon)
          if (icon == 0 || !next.iconOnly) tab.text = item.label
          addTab(tab, item.selected)
          tab.view.inputIdentifier(item.testID)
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
      else if (this is BottomNavigationView) labelVisibilityMode = NavigationBarView.LABEL_VISIBILITY_LABELED
      next.items.forEachIndexed { index, tab ->
        val itemId = index + 1
        menu.add(0, itemId, index, tab.label).apply {
          isEnabled = !tab.disabled
          val icon = materialIcon(tab.systemImage, context)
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
      // Adding an item can rebuild every Material destination. Set test IDs
      // only after the last insertion, keeping its numeric selection ID intact.
      next.items.forEachIndexed { index, tab ->
        findViewById<View>(index + 1)?.inputIdentifier(tab.testID)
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
    bar.trackActionIdentifiers()
    field.toolbar.trackActionIdentifiers()
    defaultDismissLabel = field.toolbar.navigationContentDescription
    defaultDismissIcon = field.toolbar.navigationIcon
    var barAccessibility: Int? = null
    field.editText.doAfterTextChanged {
      if (!updating) {
        nativeEventCount++
        onQuery(mapOf("text" to it.toString(), "eventCount" to nativeEventCount))
      }
    }
    field.editText.setOnEditorActionListener { input, _, _ ->
      onSubmit(mapOf("text" to input.text.toString()))
      field.clearFocusAndHideKeyboard()
      true
    }
    field.addTransitionListener { _, _, state ->
      when (state) {
        SearchView.TransitionState.SHOWING -> onFocusChange(mapOf("focused" to true))
        SearchView.TransitionState.SHOWN -> {
          // Inline results live alongside the field, outside Material's overlay.
          // Keep them accessible and hide only the covered, collapsed bar.
          field.setModalForAccessibility(false)
          if (barAccessibility == null) barAccessibility = bar.importantForAccessibility
          bar.importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
          bar.inputIdentifier(null)
          field.requestFocusAndShowKeyboard()
        }
        SearchView.TransitionState.HIDDEN -> {
          barAccessibility?.let { bar.importantForAccessibility = it }
          barAccessibility = null
          bar.inputIdentifier(config?.testID)
          onFocusChange(mapOf("focused" to false))
        }
        else -> Unit
      }
    }
    if (next.autoFocus) field.post { if (field.isAttachedToWindow) field.show() }
    return FrameLayout(theme).apply {
      addView(bar, FrameLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT))
      addView(field, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    }
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    // Fabric can lay out the whole hierarchy before mounting it. Material
    // decides whether to paint the title during the collapsing toolbar's layout.
    if (config?.kind == "large") findViewById<CollapsingToolbarLayout>(R.id.thestral_collapsing)?.requestLayout()
  }

  override fun onDetachedFromWindow() {
    popup?.dismiss()
    popup = null
    super.onDetachedFromWindow()
  }
}
