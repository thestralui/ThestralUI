import ExpoModulesCore
import UIKit
import SwiftUI

public final class ThestralGlassModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralGlass")

    Constant("liquidGlassActive") { liquidGlassActive }
    Constant("buttonMenus") { true }
    Constant("alignedSwitch") { true }
    Constant("touchTooltips") { true }

    AsyncFunction("resolveMenuItems") { (request: String, items: [[String: Any]]) in
      MainActor.assumeIsolated { NativeMenu.resolve(request, items: items) }
    }.runOnQueue(.main)

    View(SystemMaterialGroupView.self) {}
    View(SelectTriggerView.self) {}
    View(TooltipView.self) {
      Prop("text") { (view, text: String?) in view.text = text ?? "" }
    }
    View(SystemMaterialView.self) {
      Prop("materialCorners") { (view, values: [Double]?) in view.materialCorners = values ?? [] }
      Prop("glassEffectStyle") { (view, style: String?) in
        view.material.effect = UIBlurEffect(style: style == "clear" ? .systemUltraThinMaterial : .systemMaterial)
      }
      Prop("tintColor") { (view, color: UIColor?) in view.material.contentView.backgroundColor = color }
      Prop("colorScheme") { (view, scheme: String?) in
        view.overrideUserInterfaceStyle = scheme == "dark" ? .dark : scheme == "light" ? .light : .unspecified
      }
    }

    View(GlassButtonView.self) {
      AsyncFunction("focusButtonForVoiceOver") { (view: GlassButtonView) in
        MainActor.assumeIsolated {
          guard UIAccessibility.isVoiceOverRunning, let target = view.voiceOverTarget else { return }
          UIAccessibility.post(notification: .layoutChanged, argument: target)
        }
      }
      Events("onActivate", "onControlAction", "onIntrinsicSize", "onMenuAction", "onMenuDeferred", "onMenuDisplay", "onMenuDismiss")
      Prop("measureInitialSize") { (view: GlassButtonView, pending: Bool) in
        view.measureInitialSize = pending
      }
      Prop("usesIntrinsicHeight") { (view: GlassButtonView, enabled: Bool) in
        view.usesIntrinsicHeight = enabled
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
      Prop("controlActions") { (view, actions: [[String: String]]?) in
        view.button.setControlActions(actions) { [weak view] name in
          view?.onControlAction(["actionName": name])
        }
      }
      Prop("controlRole") { (view, role: String?) in view.button.setControlRole(role) }
      Prop("controlSize") { (view, size: String?) in view.controlSize = size }
      Prop("buttonVariant") { (view, variant: String?) in view.buttonVariant = variant }
      Prop("compactHeight") { (view, height: CGFloat?) in view.compactHeight = height }
      Prop("compactWidth") { (view, width: CGFloat?) in view.compactWidth = width }
      Prop("highlightedTint") { (view, color: UIColor?) in view.highlightedTint = color }
      Prop("delayPressIn") { (view, delay: Double?) in view.button.delayPressIn = delay ?? 0 }
      Prop("delayPressOut") { (view, delay: Double?) in view.button.delayPressOut = delay ?? 0 }
      Prop("pressRetentionOffset") { (view, offsets: [String: Double]?) in view.button.retention = offsets }
      Prop("controlAccessible") { (view, enabled: Bool?) in view.button.controlAccessible = enabled ?? true }
      Prop("controlFocusable") { (view, enabled: Bool?) in view.button.controlFocusable = enabled ?? true }
      Prop("controlStatus") { (view, words: [String]?) in view.button.controlStatus = words ?? [] }
      Prop("systemImageSize") { (view, size: CGFloat?) in view.symbolSize = size }
      Prop("imagePlacement") { (view, placement: String?) in view.placement = placement }
      Prop("filterChip") { (view, chip: Bool) in view.filterChip = chip }
      Prop("filled") { (view, filled: Bool) in view.filled = filled }
      Prop("prominent") { (view, prominent: Bool) in view.prominent = prominent }
      Prop("controlShape") { (view, shape: String?) in view.shape = shape }
      Prop("controlTint") { (view, color: UIColor?) in view.controlTint = color }
      Prop("foregroundColor") { (view, color: UIColor?) in view.foreground = color }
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

    Constant("controlGroups") {
      if #available(iOS 16.0, *) { return true }
      return false
    }
    View(SystemControlGroupView.self) {
      Events("onGroupSize", "onGroupAction")
      Prop("actions") { (view, actions: [[String: Any]]) in view.update(actions) }
    }

    View(SystemInputView.self) {
      Events("onInputChange", "onInputSize", "onInputSlide", "onInputKeyDown", "onInputFocus", "onInputBlur", "onInputSelection", "onInputEdit")
      Prop("configuration") { (view, config: [String: Any]) in view.input.apply(config) }
      AsyncFunction("focus") { (view: SystemInputView, binding: String) in
        MainActor.assumeIsolated { view.input.focusEditor(binding) }
      }
      AsyncFunction("blur") { (view: SystemInputView, binding: String) in
        MainActor.assumeIsolated { view.input.blurEditor(binding) }
      }
      AsyncFunction("setSelection") { (view: SystemInputView, binding: String, start: Int, end: Int) in
        MainActor.assumeIsolated { view.input.selectEditor(binding, start: start, end: end) }
      }
    }

    View(GaugeTrackView.self) {
      Prop("configuration") { (view, config: [String: Any]) in view.configuration = config }
      Prop("controlAccent") { (view, color: UIColor?) in view.accent = color }
      OnViewDidUpdateProps { (view: GaugeTrackView) in view.update() }
    }

    View(SystemWindowTintView.self) {
      Prop("controlAccent") { (view, color: UIColor?) in view.controlAccent = color }
    }

    View(PageIndicatorView.self) {
      Events("onPageChange", "onPageSize")
      Prop("compact") { (view, compact: Bool?) in
        view.compact = compact
        configureCarouselPageControl(view.control, compact: compact)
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
        view.sizeToPages()
      }
    }
  }
}

final class TooltipView: ExpoView, UIGestureRecognizerDelegate {
  private let tip = UIToolTipInteraction(defaultToolTip: "")
  private lazy var hold = UILongPressGestureRecognizer(target: self, action: #selector(pressed))
  private var callout: UIView?
  var text = "" {
    didSet {
      tip.defaultToolTip = text
      if oldValue != text { dismiss() }
    }
  }

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addInteraction(tip)
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    dismiss()
    hold.view?.removeGestureRecognizer(hold)
    guard let window, traitCollection.userInterfaceIdiom == .phone else { return }
    // React Native cancels the trigger's press only for a recognizer outside
    // its root. Scope this window recognizer to touches inside our own trigger.
    hold.delegate = self
    hold.allowedTouchTypes = [NSNumber(value: UITouch.TouchType.direct.rawValue)]
    window.addGestureRecognizer(hold)
  }

  func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
    !text.isEmpty && touch.view?.isDescendant(of: self) == true
  }

  func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer,
                         shouldBeRequiredToFailBy other: UIGestureRecognizer) -> Bool {
    // A switch starts tracking a stationary hold before the tooltip delay.
    // Give help priority over that hold while leaving taps and drags alone.
    guard !text.isEmpty, other is UILongPressGestureRecognizer else { return false }
    var view = other.view
    while let current = view, current !== self {
      if current is UISwitch { return current.isDescendant(of: self) }
      view = current.superview
    }
    return false
  }

  @objc private func pressed() {
    switch hold.state {
    case .began:
      callout = TooltipCallout.show(text, from: self)
    case .ended, .cancelled, .failed:
      dismiss()
    default:
      break
    }
  }

  private func dismiss() {
    callout?.removeFromSuperview()
    callout = nil
  }
}

// Fabric maps the public combobox role to an empty trait set. Keep its
// label, value, disabled and selected state, and expose the same node to
// the VoiceOver Buttons rotor after every Fabric accessibility update.
final class SelectTriggerView: ExpoView {
  override var accessibilityTraits: UIAccessibilityTraits {
    get { super.accessibilityTraits.union(.button) }
    set { super.accessibilityTraits = newValue.union(.button) }
  }
}

// Before iOS 26, UIKit can group material views but cannot merge their effects.
final class SystemMaterialGroupView: ExpoView {}

// Keep the blur behind React content regardless of the order Fabric mounts children.
final class SystemMaterialView: ExpoView {
  let material = UIVisualEffectView(effect: UIBlurEffect(style: .systemMaterial))
  var materialCorners: [Double] = [] {
    didSet { if oldValue != materialCorners { setNeedsLayout() } }
  }

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    material.isUserInteractionEnabled = false
    addSubview(material)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    material.frame = bounds
    material.applyMaterialCorners(materialCorners)
    sendSubviewToBack(material)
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
  var voiceOverTarget: UIButton? {
    button.window != nil && button.isAccessibilityElement && !button.isHidden ? button : nil
  }
  let onActivate = EventDispatcher()
  let onControlAction = EventDispatcher()
  let onIntrinsicSize = EventDispatcher()
  let onMenuDisplay = EventDispatcher()
  let onMenuDismiss = EventDispatcher()
  let onMenuAction = EventDispatcher()
  let onMenuDeferred = EventDispatcher()
  let menu = NativeMenu()
  var menuChanged = false
  private var reconcileMenu: () -> Void = {}
  var menuTrigger: String?
  var menuSelection: String? {
    didSet { if menuSelection != oldValue { menuChanged = true } }
  }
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
  var controlSize: String?
  var buttonVariant: String?
  var usesIntrinsicHeight = false
  var compactHeight: CGFloat?
  var compactWidth: CGFloat?
  var highlightedTint: UIColor?
  var placement: String?
  var prominent = false
  var filled = false
  var filterChip = false
  var shape: String?
  var controlTint: UIColor?
  var foreground: UIColor?
  var systemImageColor: UIColor?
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
    button.menuDidClose = { [weak self, reconcileMenu] animator in
      self?.onMenuDismiss()
      if let animator { animator.addCompletion(reconcileMenu) }
      else { reconcileMenu() }
    }
    if let id = menu.items.first?["id"] as? String { onMenuDisplay(["id": id]) }
  }

  func applyConfiguration() {
    var config = button.glassConfiguration(prominent: prominent, filled: filled, filterChip: filterChip, variant: buttonVariant,
      tint: controlTint, foreground: foreground ?? systemImageColor, typography: typography, category: typographyCategory,
      selectedTitle: button.isSelected && title?.isEmpty == false && foreground != nil)
    switch controlSize {
    case "xs": config.buttonSize = .mini
    case "sm": config.buttonSize = .small
    case "md": config.buttonSize = .medium
    case "lg", "xl": config.buttonSize = .large
    default: if (compactHeight ?? .zero) > .zero { config.buttonSize = .small }
    }
    let titleFont = typography?.buttonFont(for: controlTypographyTraits(category: typographyCategory)) ?? .preferredFont(forTextStyle: .body, compatibleWith: traitCollection)
    config.setGlassTitle(title, leadingSymbol: symbol == nil ? nil : leadingSymbol, dotted: dottedTitle, font: titleFont)
    config.image = (symbol ?? leadingSymbol).flatMap { UIImage(systemName: $0) }
    if (symbol ?? leadingSymbol) != nil, config.image == nil {
      #if DEBUG
      NSLog("[ThestralUI] Button has no matching system symbol. Using its title or accessible label.")
      #endif
      if !config.hasGlassTitle {
        let label = button.accessibilityLabel?.trimmingCharacters(in: .whitespacesAndNewlines)
        if let label, !label.isEmpty { config.title = label }
        else { config.image = UIImage(systemName: "questionmark.circle") }
      }
    }
    config.imagePlacement = placement == "trailing" ? .trailing : placement == "top" ? .top : .leading
    if config.image != nil && config.hasGlassTitle { config.imagePadding = PlatformLayout.buttonImageGap }
    if let size = symbolSize, size.isFinite, size > 0 {
      config.preferredSymbolConfigurationForImage = .init(pointSize: size)
    }
    config.titleLineBreakMode = .byWordWrapping
    if shape == "roundedRectangle" { config.cornerStyle = .medium }
    else if shape == "capsule" || shape == "circle" { config.cornerStyle = .capsule }
    let symbolState = SymbolState(name: symbol ?? leadingSymbol, trigger: button.isSelected ? "selected" : "normal")
    var imageViewEffect = symbolState.change(from: previousSymbol, effect: symbolEffect, reduceMotion: UIAccessibility.isReduceMotionEnabled,
                                              crossFade: UIAccessibility.prefersCrossFadeTransitions)
    previousSymbol = symbolState
    #if compiler(>=6.2)
    if #available(iOS 26, *), imageViewEffect == "replace" {
      config.symbolContentTransition = UISymbolContentTransition(.replace)
      imageViewEffect = nil
    }
    #endif
    button.applySymbolChange(imageViewEffect, image: config.image) {
      let regular = !filled && !prominent && !filterChip && (buttonVariant == nil || buttonVariant == "glass")
      button.setGlassConfiguration(config, highlight: highlightedTint, contrastOnPress: regular)
    }
    button.showsMenuAsPrimaryAction = !menu.items.isEmpty && menuTrigger != "longPress"
    if menuChanged {
      menuChanged = false
      reconcileMenu = menu.install(on: button, singleSelection: menuSelection == "single",
        onAction: { [weak self] id in self?.onMenuAction(["id": id]) },
        onDeferred: { [weak self] id, request in self?.onMenuDeferred(["id": id, "request": request]) },
        reconcile: { [weak self] in
          self?.menuChanged = true
          self?.applyConfiguration()
        })
    }
    button.titleLabel?.numberOfLines = 0
    if measureInitialSize, title?.isEmpty == false, window != nil {
      // Submit the system control's natural size directly in this mount transaction.
      // The JS size event still acknowledges it and handles constrained layouts.
      setViewSize(button.glassContentSize(availableWidth: .zero, circle: shape == "circle"))
    }
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    let natural = button.sizeThatFits(CGSize(width: bounds.width, height: .greatestFiniteMagnitude))
    let face = button.faceSize(in: bounds.size, natural: natural,
      compactWidth: compactWidth, compactHeight: compactHeight,
      intrinsicHeight: filterChip || usesIntrinsicHeight, circle: shape == "circle")
    button.expandsHitTarget = face.height < bounds.height || face.width < bounds.width
    button.frame = usesIntrinsicHeight
      ? centeredControlFrame(face, intrinsicWidth: button.intrinsicContentSize.width)
      : CGRect(x: bounds.midX - face.width / 2, y: bounds.midY - face.height / 2,
               width: face.width, height: face.height)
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
  let onPageSize = EventDispatcher()
  var selection = CarouselPageSelection()
  var acknowledged: Int?
  var compact: Bool?
  private var intrinsicSize = CGSize.zero

  func sizeToPages() {
    let size = control.size(forNumberOfPages: control.numberOfPages)
    if size != intrinsicSize {
      intrinsicSize = size
      onPageSize(["width": size.width, "height": size.height])
    }
  }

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

// SwiftUI owns the presentation and accessibility of adjacent push actions.
// Unlike a segmented picker, a ControlGroup does not retain a selection.
final class SystemControlGroupView: ExpoView {
  let onGroupSize = EventDispatcher()
  let onGroupAction = EventDispatcher()
  private var content: UIView?
  private var size: CGSize = .zero

  func update(_ entries: [[String: Any]]) {
    guard #available(iOS 16.0, *) else { return }
    let configuration = UIHostingConfiguration { [weak self] in
      SwiftUI.ControlGroup {
        ForEach(entries.indices, id: \.self) { index in
          let item = entries[index]
          SwiftUI.Button(item["title"] as? String ?? "") { [weak self] in
            self?.onGroupAction(["index": index])
          }
          .disabled(item["disabled"] as? Bool ?? false)
        }
      }
    }.margins(.all, .zero)
    if let host = content as? UIContentView {
      host.configuration = configuration
    } else {
      let host = configuration.makeContentView()
      content = host
      addSubview(host)
    }
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let content else { return }
    let fit = content.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
    let measured = CGSize(width: ceil(fit.width), height: ceil(fit.height))
    if window != nil, measured != size {
      size = measured
      onGroupSize(["width": size.width, "height": size.height])
    }
    content.frame = centeredControlFrame(CGSize(width: min(bounds.width, fit.width), height: fit.height))
  }
}
