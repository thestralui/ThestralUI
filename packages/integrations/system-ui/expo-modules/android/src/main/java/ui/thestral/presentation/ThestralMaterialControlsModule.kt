package ui.thestral.presentation

import android.content.Context
import android.content.res.Configuration
import android.view.ContextThemeWrapper
import android.view.View
import android.widget.ImageView
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ReactPointerEventsView
import com.google.android.material.R as M
import com.google.android.material.color.MaterialColors
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.views.ExpoView

internal fun Context.materialTheme(dark: Boolean =
  resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
): Context {
  // A Material activity already owns its palette, including dynamic colors
  // and any contrast overlays. Wrap only non-Material or forced appearances.
  val accent = android.util.TypedValue()
  val currentDark = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
  if (dark == currentDark && theme.resolveAttribute(M.attr.isMaterial3Theme, accent, true) && accent.data != 0) return this
  return ContextThemeWrapper(this, if (dark) M.style.Theme_Material3_Dark_NoActionBar else M.style.Theme_Material3_Light_NoActionBar)
}

private val symbols = mapOf(
  "up" to R.drawable.thestral_expand_less,
  "down" to R.drawable.thestral_expand_more,
  "left" to R.drawable.thestral_chevron_left,
  "right" to R.drawable.thestral_chevron_right,
  "back" to R.drawable.thestral_arrow_back,
  "forward" to R.drawable.thestral_arrow_forward,
  "chevron.forward" to R.drawable.thestral_arrow_forward,
  "arrow.up" to R.drawable.thestral_expand_less,
  "arrow.down" to R.drawable.thestral_expand_more,
  "arrow.backward" to R.drawable.thestral_arrow_back,
  "arrow.forward" to R.drawable.thestral_arrow_forward,
  "check" to R.drawable.thestral_check,
  "more" to R.drawable.thestral_more_horiz,
  "add" to R.drawable.thestral_add,
  "remove" to R.drawable.thestral_remove,
  "search" to R.drawable.thestral_search,
  "delete" to R.drawable.thestral_delete,
  "archive" to R.drawable.thestral_archive,
  "close" to R.drawable.thestral_close,
  "edit" to R.drawable.thestral_edit,
  "share" to R.drawable.thestral_share,
  "info" to R.drawable.thestral_info,
  "favorite" to R.drawable.thestral_favorite,
  "star" to R.drawable.thestral_star,
  "heart" to R.drawable.thestral_favorite,
  "plus.circle" to R.drawable.thestral_add_circle,
  "plus" to R.drawable.thestral_add,
  "minus" to R.drawable.thestral_remove,
  "chevron.down" to R.drawable.thestral_arrow_drop_down,
  "chevron.up" to R.drawable.thestral_expand_less,
  "chevron.left" to R.drawable.thestral_chevron_left,
  "chevron.right" to R.drawable.thestral_chevron_right,
  "chevron.backward" to R.drawable.thestral_arrow_back,
  "arrow.left" to R.drawable.thestral_arrow_back,
  "arrow.right" to R.drawable.thestral_arrow_forward,
  "info.circle" to R.drawable.thestral_info,
  "archivebox" to R.drawable.thestral_archive,
  "trash" to R.drawable.thestral_delete,
  "figure.walk" to R.drawable.thestral_directions_walk,
  "tram" to R.drawable.thestral_tram,
  "bicycle" to R.drawable.thestral_directions_bike,
  "bookmark" to R.drawable.thestral_bookmark,
  "square.and.arrow.up" to R.drawable.thestral_share,
  "square.and.pencil" to R.drawable.thestral_edit,
  "pencil" to R.drawable.thestral_edit,
  "books.vertical" to R.drawable.thestral_local_library,
  "magnifyingglass" to R.drawable.thestral_search,
  "xmark" to R.drawable.thestral_close,
  "checkmark" to R.drawable.thestral_check,
  "ellipsis" to R.drawable.thestral_more_horiz,
)

private val drawableName = Regex("[a-z][a-z0-9_]*")

internal fun materialIcon(symbol: String?, context: Context? = null): Int {
  val name = symbol?.removeSuffix(".fill") ?: return 0
  symbols[name]?.let { return it }
  // Only look up drawable entry names. getIdentifier also accepts numeric
  // IDs and package-qualified resources, which are not symbol names.
  val entry = name.replace('.', '_')
  if (!drawableName.matches(entry)) return 0
  if (context != null) {
    val local = context.resources.getIdentifier(entry, "drawable", context.packageName)
    if (local != 0) {
      try {
        context.resources.getValue(local, android.util.TypedValue(), true)
        return local
      } catch (_: android.content.res.Resources.NotFoundException) {
        // The app may provide a drawable for only some configurations.
      }
    }
  }
  return when (name) {
    "person", "person.circle", "person.crop.circle" -> R.drawable.thestral_person
    "chart", "chart.bar", "chart.bar.xaxis", "bar_chart" -> R.drawable.thestral_bar_chart
    "grid", "square.grid.2x2", "square.grid.3x3", "grid_view" -> R.drawable.thestral_grid
    // Limit named system artwork to the public Android drawable constants.
    else -> try {
      android.R.drawable::class.java.getField(entry).getInt(null)
    } catch (_: ReflectiveOperationException) {
      0
    }
  }
}

abstract class MaterialControlHost(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ReactPointerEventsView {
  override val pointerEvents = PointerEvents.BOX_ONLY
  override val shouldUseAndroidLayout = true

  init {
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  protected fun themed(dark: Boolean) = (appContext.currentActivity ?: context).materialTheme(dark)

  protected fun replace(control: View) {
    removeAllViews()
    addView(control, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
  }
}

class MaterialSymbolView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  val image = ImageView(context.materialTheme()).apply { scaleType = ImageView.ScaleType.FIT_CENTER }
  init { replace(image); tint(null) }

  fun tint(color: Int?) {
    image.setColorFilter(color ?: MaterialColors.getColor(image, androidx.appcompat.R.attr.colorPrimary))
  }
}

class ThestralMaterialControlsModule : Module() {
  private val messages = MaterialMessages()
  override fun definition() = ModuleDefinition {
    Name("ThestralMaterialControls")
    Constant("commandMenus") { true }
    Constant("anchoredPopovers") { true }
    AsyncFunction("showToast") { request: MaterialToast, promise: expo.modules.kotlin.Promise ->
      messages.show(appContext.currentActivity, request, promise)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("dismissToast") { id: String -> messages.dismiss(id) }.runOnQueue(Queues.MAIN)
    OnActivityDestroys { messages.close() }
    View(MaterialTooltipView::class) {
      Prop("text") { view: MaterialTooltipView, text: String? -> view.text = text }
      GroupView<MaterialTooltipView> {}
    }
    View(MaterialDialogView::class) {
      Events("onRequestClose", "onDismiss", "onViewport", "onAppear", "onTransition")
      Prop("dark") { view: MaterialDialogView, value: Boolean -> view.dark = value }
      Prop("open") { view: MaterialDialogView, value: Boolean -> view.open = value }
      Prop("popoverBackground") { view: MaterialDialogView, color: Int? -> view.popoverBackground = color }
      Prop("popoverBorderColor") { view: MaterialDialogView, color: Int? -> view.popoverBorderColor = color }
      Prop("placement") { view: MaterialDialogView, value: String? -> view.placement = value }
      Prop("allowBackgroundInteraction") { view: MaterialDialogView, allowed: Boolean ->
        view.allowBackgroundInteraction = allowed
      }
      Prop("acceptsInput") { view: MaterialDialogView, value: Boolean? -> view.acceptsInput = value != false }
      Prop("anchorID") { view: MaterialDialogView, value: String? -> view.anchorID = value }
      Prop("anchorTag") { view: MaterialDialogView, value: Int? -> view.anchorTag = value }
      Prop("anchorRect") { view: MaterialDialogView, value: Map<String, Double>? -> view.anchorRect = value }
      Prop("revision") { view: MaterialDialogView, _: Int -> view.acknowledge() }
      Prop("cancelable") { view: MaterialDialogView, value: Boolean -> view.cancelable = value }
      Prop("dismissOnTouchOutside") { view: MaterialDialogView, value: Boolean -> view.dismissOnTouchOutside = value }
      OnViewDidUpdateProps { view: MaterialDialogView -> view.update() }
      GroupView<MaterialDialogView> {
        AddChildView<View> { parent, child, index -> parent.content.addView(child, index) }
        GetChildCount { it.content.childCount }
        GetChildViewAt<View> { parent, index -> parent.content.getChildAt(index) }
        RemoveChildViewAt { parent, index -> parent.content.removeViewAt(index) }
        RemoveChildView<View> { parent, child -> parent.content.removeView(child) }
      }
    }
    Function("systemColors") { dark: Boolean ->
      (appContext.currentActivity ?: requireNotNull(appContext.reactContext)).systemColors(dark)
    }
    View(MaterialMapView::class) {
      Events("onSelectPlace")
      Prop("places") { view: MaterialMapView, places: List<MaterialPlace> -> view.places = places }
      Prop("mapLabel") { view: MaterialMapView, value: String? -> view.label = value }
      Prop("identifier") { view: MaterialMapView, value: String? -> view.identifier = value }
      Prop("dark") { view: MaterialMapView, value: Boolean? -> view.dark = value }
      OnViewDidUpdateProps { view: MaterialMapView -> view.update() }
    }
    View(MaterialPhotoView::class) {
      Events("onPhotoReady")
      Prop("photoLabel") { view: MaterialPhotoView, value: String? -> view.label = value }
      Prop("identifier") { view: MaterialPhotoView, value: String? -> view.identifier = value }
      Prop("source") { view: MaterialPhotoView, value: Map<String, String>? -> view.source = value }
      OnViewDidUpdateProps { view: MaterialPhotoView -> view.update() }
    }
    Function("hasSymbol") { symbol: String -> materialIcon(symbol, appContext.reactContext) != 0 }
    AsyncFunction("resolveMenuItems") { request: String, items: String ->
      MaterialMenuSession.resolve(request, items)
    }.runOnQueue(Queues.MAIN)
    View(MaterialSymbolView::class) {
      Prop("symbolName") { view: MaterialSymbolView, symbol: String? -> view.image.setImageResource(materialIcon(symbol, view.context)) }
      Prop("ink") { view: MaterialSymbolView, color: Int? -> view.tint(color) }
    }
    View(MaterialBackdropView::class) {
      Prop("dark") { view: MaterialBackdropView, dark: Boolean -> view.setAppearance(dark) }
      GroupView<MaterialBackdropView> {}
    }
    Constant("tintedBlur") { true }
    View(MaterialBlurView::class) {
      Prop("overlayColor") { view: MaterialBlurView, color: Int? -> view.overlayColor = color }
      GroupView<MaterialBlurView> {}
    }
    View(MaterialSurfaceView::class) {
      Prop("tintColor") { view: MaterialSurfaceView, color: Int? -> view.tintColor = color }
      Prop("surfaceColor") { view: MaterialSurfaceView, color: Int? -> view.surfaceColor = color }
      Prop("materialCorners") { view: MaterialSurfaceView, values: List<Double>? -> view.materialCorners = values }
      Prop("reduced") { view: MaterialSurfaceView, value: Boolean -> view.reduced = value }
      Prop("dark") { view: MaterialSurfaceView, dark: Boolean -> view.dark = dark }
      Prop("elevated") { view: MaterialSurfaceView, value: Boolean -> view.elevated = value }
      OnViewDidUpdateProps { view: MaterialSurfaceView -> view.updateSurface() }
    }
    Constant("plainLabels") { true }
    View(MaterialLabelView::class) {
      Events("onIntrinsicSize")
      // Handle the existing React Native testID on the text child instead of the layout.
      Prop("testID") { view: MaterialLabelView, value: String? -> view.identifier = value }
      Prop("configuration") { view: MaterialLabelView, config: MaterialLabelConfiguration -> view.configure(config) }
    }
    View(MaterialSelectableTextView::class) {
      Events("onIntrinsicSize")
      Prop("text") { view: MaterialSelectableTextView, text: String -> view.text = text }
      Prop("selectable") { view: MaterialSelectableTextView, value: Boolean -> view.selectable = value }
      Prop("size") { view: MaterialSelectableTextView, size: Float? -> view.size = size }
      Prop("align") { view: MaterialSelectableTextView, value: String? -> view.align = value }
      Prop("ink") { view: MaterialSelectableTextView, value: Int? -> view.ink = value }
      Prop("fontFamily") { view: MaterialSelectableTextView, value: String? -> view.family = value }
      Prop("typography") { view: MaterialSelectableTextView, options: SelectableTypography? -> view.typography = options }
      Prop("identifier") { view: MaterialSelectableTextView, value: String? -> view.identifier = value }
      Prop("label") { view: MaterialSelectableTextView, value: String? -> view.label = value }
      OnViewDidUpdateProps { view: MaterialSelectableTextView -> view.update() }
    }
    View(MaterialActionView::class) {
      Events("onActivate", "onControlAction", "onIntrinsicSize", "onMenuAction", "onMenuDisplay", "onMenuDismiss", "onMenuDeferred")
      Prop("configuration") { view: MaterialActionView, config: MaterialActionConfig -> view.configure(config) }
      Prop("menuItems") { view: MaterialActionView, items: String? -> view.menu.items = items }
    }
    View(MaterialInteractionView::class) {
      Events("onMenuAction", "onMenuDisplay", "onMenuDeferred", "onMenuRequest", "onMenuDismiss", "onSubmenuChange")
      Prop("submenuPath") { view: MaterialInteractionView, path: List<String>? -> view.menu.submenuPath = path }
      Prop("menuLongPress") { view: MaterialInteractionView, longPress: Boolean -> view.menuLongPress = longPress }
      Prop("colorScheme") { view: MaterialInteractionView, scheme: String? -> view.colorScheme = scheme }
      Prop("mode") { view: MaterialInteractionView, mode: String -> view.mode = mode }
      Prop("menuOpen") { view: MaterialInteractionView, open: Boolean -> view.menuOpen = open }
      Prop("selectedText") { view: MaterialInteractionView, text: String? -> view.selectedText = text }
      Prop("menuItems") { view: MaterialInteractionView, items: String? -> view.menu.items = items }
      OnViewDidUpdateProps { view: MaterialInteractionView -> view.updateCommand() }
      GroupView<MaterialInteractionView> {}
    }
    View(MaterialNavigationView::class) {
      Events("onAction", "onQuery", "onSubmit", "onFocusChange", "onIntrinsicSize")
      Prop("configuration") { view: MaterialNavigationView, config: MaterialNavigationConfig -> view.configure(config) }
    }
  }
}
