import ExpoModulesCore
import UIKit

public final class ThestralGlassModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralGlass")

    Constant("glassButtonsAvailable") {
      #if compiler(>=6.2)
      if #available(iOS 26.0, *) {
        return Bundle.main.object(forInfoDictionaryKey: "UIDesignRequiresCompatibility") as? Bool != true
      }
      #endif
      return false
    }

    AsyncFunction("resolveMenuItems") { (request: String, items: [[String: Any]]) in
      MainActor.assumeIsolated { NativeMenu.resolve(request, items: items) }
    }.runOnQueue(.main)

    View(GlassButtonView.self) {
      Events("onActivate", "onIntrinsicSize", "onMenuAction", "onMenuDeferred", "onMenuDisplay")
      Prop("measureInitialSize") { (view: GlassButtonView, pending: Bool) in
        view.measureInitialSize = pending
      }
      Prop("preferredWidthInLayout") { (view: GlassButtonView, width: Double?) in
        view.preferredWidthInLayout = width.map { CGFloat($0) }
        view.setNeedsLayout()
      }
      Prop("menuItems") { (view, items: [[String: Any]]?) in
        view.menu.items = items ?? []
        view.menuChanged = true
      }
      Prop("menuTrigger") { (view, trigger: String?) in view.menuTrigger = trigger }
      Prop("menuSelection") { (view, selection: String?) in view.menuSelection = selection }
      Prop("contentSizeCategory") { (view, category: String?) in
        view.typographyCategory = category == "accessibilityExtraExtraExtraLarge" ? .accessibilityExtraExtraExtraLarge : nil
        view.button.contentSizeCategory = view.typographyCategory
        if #available(iOS 17.0, *) {
          if category == "accessibilityExtraExtraExtraLarge" {
            view.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
          } else {
            view.traitOverrides.remove(UITraitPreferredContentSizeCategory.self)
          }
        }
      }
      Prop("typography") { (view, token: [String: Any]?) in view.typography = ControlTypography(token) }
      Prop("title") { (view, title: String?) in view.title = title }
      Prop("systemImage") { (view, name: String?) in view.symbol = name }
      Prop("leadingSystemImage") { (view, name: String?) in view.leadingSymbol = name }
      Prop("titleUnderline") { (view, style: String?) in view.dottedTitle = style == "dotted" }
      Prop("symbolEffect") { (view, effect: String?) in view.symbolEffect = effect }
      Prop("compactHeight") { (view, height: CGFloat?) in view.button.compactHeight = height }
      Prop("compactWidth") { (view, width: CGFloat?) in view.button.compactWidth = width }
      Prop("minimumTitleInset") { (view, value: CGFloat?) in view.button.minimumTitleInset = value }
      Prop("compactLeadingInset") { (view, value: CGFloat?) in view.button.compactLeadingInset = value }
      Prop("compactTrailingInset") { (view, value: CGFloat?) in view.button.compactTrailingInset = value }
      Prop("fillStrokeWidth") { (view, value: CGFloat?) in view.fillStrokeWidth = value }
      Prop("fillStrokeColor") { (view, value: UIColor?) in view.fillStrokeColor = value }
      Prop("systemImageSize") { (view, size: CGFloat?) in view.symbolSize = size }
      Prop("imagePlacement") { (view, placement: String?) in view.placement = placement }
      Prop("filled") { (view, filled: Bool) in view.filled = filled }
      Prop("prominent") { (view, prominent: Bool) in view.prominent = prominent }
      Prop("controlShape") { (view, shape: String?) in view.shape = shape }
      Prop("cornerRadius") { (view, radius: CGFloat?) in view.radius = radius }
      Prop("controlTint") { (view, color: UIColor?) in view.controlTint = color }
      Prop("materialBackgroundColor") { (view, color: UIColor?) in view.materialBackgroundColor = color }
      Prop("controlHighlightedTint") { (view, color: UIColor?) in view.highlightedTint = color }
      Prop("foregroundColor") { (view, color: UIColor?) in view.foreground = color }
      Prop("preserveDisabledTitleColor") { (view, preserve: Bool) in view.preserveDisabledTitleColor = preserve }
      Prop("systemImageColor") { (view, color: UIColor?) in view.systemImageColor = color }
      Prop("colorScheme") { (view, scheme: String?) in
        view.overrideUserInterfaceStyle = scheme == "dark" ? .dark : scheme == "light" ? .light : .unspecified
      }
      Prop("controlDisabled") { (view, disabled: Bool) in view.button.isEnabled = !disabled }
      Prop("controlSelected") { (view, selected: Bool) in view.button.isSelected = selected }
      Prop("controlExpanded") { (view, expanded: Bool?) in
        if #available(iOS 18.0, *) {
          view.button.accessibilityExpandedStatus = expanded.map { $0 ? .expanded : .collapsed } ?? .unsupported
        }
      }
      Prop("controlLabel") { (view, label: String?) in view.button.accessibilityLabel = label }
      Prop("controlHint") { (view, hint: String?) in view.button.accessibilityHint = hint }
      Prop("controlValue") { (view, value: [String: Any]?) in view.button.setControlValue(value) }
      Prop("controlID") { (view, id: String?) in view.button.accessibilityIdentifier = id }
      OnViewDidUpdateProps { (view: GlassButtonView) in view.applyConfiguration() }
    }

    Constant("inputControlsAvailable") { true }
    View(SystemInputView.self) {
      Events("onInputChange", "onInputSize")
      Prop("configuration") { (view, config: [String: Any]) in view.input.apply(config) }
      Prop("controlAccent") { (view, color: UIColor?) in view.input.controlAccent = color }
    }

    Constant("gaugeAvailable") { true }
    View(GaugeTrackView.self) {
      Prop("configuration") { (view, config: [String: Any]) in view.configuration = config }
      Prop("controlAccent") { (view, color: UIColor?) in view.accent = color }
      OnViewDidUpdateProps { (view: GaugeTrackView) in view.update() }
    }

    Constant("windowTintAvailable") { true }
    View(SystemWindowTintView.self) {
      Prop("controlAccent") { (view, color: UIColor?) in view.controlAccent = color }
    }

    Constant("pageControlAvailable") { true }
    View(PageIndicatorView.self) {
      Events("onPageChange")
      Prop("compact") { (view, compact: Bool) in
        configureCarouselPageControl(view.control, compact: compact)
      }
      Prop("controlAccent") { (view, color: UIColor?) in
        view.tintColor = color
        view.control.currentPageIndicatorTintColor = color
      }
      Prop("count") { (view, count: Int) in view.pageCount = count }
      Prop("page") { (view, page: Int) in view.page = page }
      Prop("selectionRevision") { (view, revision: Int?) in view.acknowledged = revision }
      Prop("direction") { (view, direction: String?) in
        view.control.direction = direction == "rtl" ? .rightToLeft : direction == "ltr" ? .leftToRight : .natural
      }
      Prop("controlLabel") { (view, label: String?) in view.control.accessibilityLabel = label }
      Prop("controlValue") { (view, value: String?) in view.control.accessibilityValue = value }
      Prop("controlID") { (view, id: String?) in view.control.accessibilityIdentifier = id }
      OnViewDidUpdateProps { (view: PageIndicatorView) in
        view.selection.apply(to: view.control, count: view.pageCount, page: view.page, acknowledged: view.acknowledged)
      }
    }
  }
}

final class SystemWindowTintView: ExpoView {
  private let scope = SystemWindowTintScope()
  var controlAccent: UIColor? {
    didSet { scope.apply(controlAccent, in: window) }
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    scope.apply(controlAccent, in: window)
  }
}

final class GlassButtonView: ExpoView {
  let button = GlassControlButton(type: .system)
  let onActivate = EventDispatcher()
  let onIntrinsicSize = EventDispatcher()
  let onMenuDisplay = EventDispatcher()
  let onMenuAction = EventDispatcher()
  let onMenuDeferred = EventDispatcher()
  let menu = NativeMenu()
  var menuChanged = false
  var menuTrigger: String?
  var menuSelection: String?
  private var endCategoryObservation: (() -> Void)?
  var typographyCategory: UIContentSizeCategory?
  var typography: ControlTypography?
  var title: String?
  var leadingSymbol: String?
  var dottedTitle = false
  var symbol: String?
  var symbolSize: CGFloat?
  var symbolEffect: String?
  private var previousSymbol: SymbolState?
  private var measuredSymbolBounds = CGSize.zero
  var placement: String?
  var prominent = false
  var filled = false
  var fillStrokeWidth: CGFloat?
  var fillStrokeColor: UIColor?
  var shape: String?
  var radius: CGFloat?
  var controlTint: UIColor?
  var materialBackgroundColor: UIColor?
  var highlightedTint: UIColor?
  var foreground: UIColor?
  var preserveDisabledTitleColor = false
  var systemImageColor: UIColor?
  private var symbolInk: UIColor? {
    guard (!prominent || filled), symbol != nil else { return nil }
    return systemImageColor ?? (!filled && title?.isEmpty != false ? foreground : nil)
  }
  var preferredWidthInLayout: CGFloat?
  var measureInitialSize = false {
    didSet {
      if oldValue && !measureInitialSize {
        // Subsequent dimensions, including authored percentages, belong to Yoga.
        setViewSize(CGSize(width: CGFloat.nan, height: CGFloat.nan))
      }
    }
  }
  private var lastSize = CGSize.zero

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isAccessibilityElement = false
    button.addTarget(self, action: #selector(activate), for: .primaryActionTriggered)
    button.addTarget(self, action: #selector(displayMenu), for: .menuActionTriggered)
    addSubview(button)
    if #available(iOS 17.0, *) {
      registerForTraitChanges([UITraitPreferredContentSizeCategory.self, UITraitUserInterfaceStyle.self, UITraitAccessibilityContrast.self]) {
        (view: GlassButtonView, _: UITraitCollection) in view.applyConfiguration()
      }
    }
  }

  @objc private func activate() {
    if !button.showsMenuAsPrimaryAction { onActivate() }
  }

  @objc private func displayMenu() {
    if let id = menu.items.first?["id"] as? String { onMenuDisplay(["id": id]) }
  }

  func applyConfiguration() {
    #if compiler(>=6.2)
    if #available(iOS 26.0, *) {
      var config = button.glassConfiguration(prominent: prominent, filled: filled, tint: controlTint, foreground: foreground, materialBackground: materialBackgroundColor, typography: typography, category: typographyCategory, preserveDisabledTitleColor: preserveDisabledTitleColor)
      let titleFont = typography?.buttonFont(for: controlTypographyTraits(category: typographyCategory)) ?? .preferredFont(forTextStyle: .body, compatibleWith: traitCollection)
      config.setGlassTitle(title, leadingSymbol: leadingSymbol, dotted: dottedTitle, font: titleFont, ink: foreground ?? .label)
      config.image = symbol.flatMap { UIImage(systemName: $0) }
      config.imagePlacement = placement == "trailing" ? .trailing : placement == "top" ? .top : .leading
      config.imagePadding = PlatformLayout.buttonImageGap
      button.applyCompactInsets(to: &config)
      if filled, let width = fillStrokeWidth, let color = fillStrokeColor {
        config.background.strokeWidth = max(0, width)
        config.background.strokeColor = color
      }
      config.titleLineBreakMode = .byWordWrapping
      fitSymbol(in: &config)
      if shape == "roundedRectangle" {
        config.cornerStyle = .fixed
        config.background.cornerRadius = radius ?? PlatformLayout.roundedButtonRadius
      } else {
        config.cornerStyle = .capsule
      }
      let symbolState = SymbolState(name: symbol, trigger: button.isSelected ? "selected" : "normal")
      let effect = symbolState.change(from: previousSymbol, effect: symbolEffect, reduceMotion: UIAccessibility.isReduceMotionEnabled,
                                      crossFade: UIAccessibility.prefersCrossFadeTransitions)
      previousSymbol = symbolState
      if effect == "replace" { button.imageView?.playSymbolChange(effect, image: config.image) }
      button.setGlassConfiguration(config, highlightedTint: prominent || filled ? nil : highlightedTint, symbolInk: symbolInk)
      if effect != "replace" { button.imageView?.playSymbolChange(effect, image: config.image) }
      button.showsMenuAsPrimaryAction = !menu.items.isEmpty && menuTrigger != "longPress"
      button.changesSelectionAsPrimaryAction = !menu.items.isEmpty && menuSelection == "single"
      if menuChanged {
        menuChanged = false
        button.menu = menu.items.isEmpty ? nil : menu.makeMenu(
          onAction: { [weak self] id in self?.onMenuAction(["id": id]) },
          onDeferred: { [weak self] id, request in self?.onMenuDeferred(["id": id, "request": request]) }
        )
      }
      button.titleLabel?.numberOfLines = 0
      if measureInitialSize, title?.isEmpty == false, window != nil {
        // Submit the system control's natural size directly in this mount transaction.
        // The JS size event still acknowledges it and handles constrained layouts.
      setViewSize(button.glassContentSize(availableWidth: .zero, circle: shape == "circle"))
      }
      setNeedsLayout()
    }
    #endif
  }

  private func fitSymbol(in config: inout UIButton.Configuration) {
    measuredSymbolBounds = button.bounds.size
    if let image = config.image {
      config.preferredSymbolConfigurationForImage = button.glassSymbolConfiguration(
        for: image, preferredPointSize: symbolSize, iconOnly: title?.isEmpty != false,
        traits: traitCollection, titleFont: typography?.buttonFont(for: controlTypographyTraits(category: typographyCategory)),
        disclosure: placement == "trailing" && (symbol == "chevron.down" || symbol == "chevron.left" || symbol == "chevron.right")
      )
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    if shape == "circle" {
      let side = min(bounds.width, bounds.height)
      let host = CGRect(x: bounds.midX - side / 2, y: bounds.midY - side / 2, width: side, height: side)
      button.frame = button.compactFrame(in: host, circle: true)
    } else {
      button.frame = button.compactFrame(in: bounds)
    }
    if button.bounds.size != measuredSymbolBounds, title?.isEmpty != false,
       var config = button.authoredConfiguration {
      fitSymbol(in: &config)
      button.setGlassConfiguration(config, highlightedTint: prominent || filled ? nil : highlightedTint, symbolInk: symbolInk)
    }
    let size = button.glassContentSize(availableWidth: bounds.width, circle: shape == "circle",
                                      preferredWidthInLayout: preferredWidthInLayout)
    if size != lastSize && window != nil {
      lastSize = size
      onIntrinsicSize(["width": size.width, "height": size.height])
    }
  }

  override func tintColorDidChange() {
    super.tintColorDidChange()
    if prominent && controlTint == nil { applyConfiguration() }
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    endCategoryObservation?()
    endCategoryObservation = observeWindowTypography { [weak self] in self?.applyConfiguration() }
    applyConfiguration()
    setNeedsLayout()
  }
}

final class PageIndicatorView: ExpoView {
  let control = makeCarouselPageControl()
  let onPageChange = EventDispatcher()
  var selection = CarouselPageSelection()
  var acknowledged: Int?
  var pageCount = 0
  var page = 0

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isAccessibilityElement = false
    control.addTarget(self, action: #selector(selectPage), for: .valueChanged)
    addSubview(control)
  }

  @objc private func selectPage() {
    onPageChange(selection.request(control.currentPage))
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    control.frame = bounds
  }
}
