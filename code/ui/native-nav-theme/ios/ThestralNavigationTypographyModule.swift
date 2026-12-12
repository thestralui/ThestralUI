import ExpoModulesCore
import React
import UIKit

struct NavigationFont: Record {
  @Field var family: String
  @Field var size: Double
  @Field var weight: String
  @Field var textStyle: String
  @Field var maxFontSizeMultiplier: Double = 0

  private var ramp: UIFont.TextStyle {
    switch textStyle {
    case "caption1": return .caption1
    case "caption2": return .caption2
    case "footnote": return .footnote
    case "subheadline": return .subheadline
    case "callout": return .callout
    case "headline": return .headline
    case "title3": return .title3
    case "title2": return .title2
    case "title1": return .title1
    case "largeTitle": return .largeTitle
    default: return .body
    }
  }

  func pointSize(for traits: UITraitCollection) -> CGFloat {
    let scaled = UIFontMetrics(forTextStyle: ramp).scaledValue(for: size, compatibleWith: traits)
    return maxFontSizeMultiplier >= 1 ? min(size * maxFontSizeMultiplier, scaled) : scaled
  }

  func font(for traits: UITraitCollection) -> UIFont {
    baseFont(at: pointSize(for: traits))
  }

  private func baseFont(at points: CGFloat) -> UIFont {
    RCTFont.update(nil, withFamily: family, size: NSNumber(value: points),
                   weight: weight, style: nil, variant: nil, scaleMultiplier: 1)
  }

  var inlineFont: NavigationInlineFont {
    NavigationInlineFont(base: baseFont(at: size), style: ramp, maximum: maxFontSizeMultiplier >= 1 ? size * maxFontSizeMultiplier : nil)
  }
}

public final class ThestralNavigationTypographyModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralNavigationTypography")

    AsyncFunction("scaledSize") { (font: NavigationFont) -> Double in
      let category = UIApplication.shared.preferredContentSizeCategory
      return font.pointSize(for: UITraitCollection(preferredContentSizeCategory: category))
    }.runOnQueue(.main)

    Constant("scrollRegistrationAvailable") { true }
    Constant("scrollViewportAvailable") { true }
    View(NavigationScrollRegionView.self) {
      Events("onViewportInset")
      Prop("avoidTabAccessory") { (view, avoid: Bool) in view.avoidTabAccessory = avoid }
    }

    View(NavigationItemTitleView.self) {
      Events("onSelect")
      Prop("heading") { (view, font: NavigationFont) in view.heading = font }
      Prop("ink") { (view, value: UIColor?) in view.ink = value ?? .label }
      Prop("details") { (view, details: [String: Any]) in view.details = details }
      Prop("typography") { (view, font: NavigationFont) in view.typography = font }
      OnViewDidUpdateProps { (view: NavigationItemTitleView) in view.update() }
    }

    View(NavigationAccessoryView.self) {
      Events("onSelect")
      Prop("symbol") { (view, value: String) in view.configuration.image = UIImage(systemName: value) }
      Prop("name") { (view, value: String) in
        view.button.accessibilityLabel = value
        view.configuration.title = value
      }
      Prop("typography") { (view, value: NavigationFont) in view.typography = value }
      OnViewDidUpdateProps { (view: NavigationAccessoryView) in view.setNeedsLayout() }
    }

    View(NavigationItemButtonView.self) {
      Events("onSelect", "onContentWidth")
      Prop("dark") { (view, dark: Bool) in view.dark = dark }
      Prop("materialTint") { (view, tint: UIColor?) in view.materialTint = tint }
      Prop("details") { (view, data: [String: Any]) in view.details = data }
      Prop("typography") { (view, font: NavigationFont) in view.typography = font }
      Prop("caption") { (view, font: NavigationFont) in view.caption = font }
      Prop("ink") { (view, value: UIColor?) in view.ink = value ?? .label }
      Prop("name") { (view, value: String) in view.spokenName = value }
      Prop("identifier") { (view, value: String) in view.identifier = value }
      Prop("disabled") { (view, value: Bool) in view.disabled = value }
      Prop("selected") { (view, value: Bool?) in view.selected = value == true }
      Prop("expanded") { (view, value: Bool?) in view.expanded = value }
      OnViewDidUpdateProps { (view: NavigationItemButtonView) in view.configure() }
    }

    View(NavigationPortraitView.self) {
      Events("onSelect")
      Prop("pinned") { (view, value: Bool?) in view.pinned = value == true }
      Prop("uri") { (view, uri: String?) in view.load(uri) }
      Prop("initials") { (view, value: String) in view.initials = value }
      Prop("size") { (view, value: Double?) in view.imageSize = value.map { CGFloat($0) } ?? PlatformLayout.profileImageSize }
      Prop("cornerRadius") { (view, radius: Double?) in view.cornerRadius = radius.map { CGFloat($0) } }
      Prop("ringColor") { (view, value: UIColor?) in view.ring = value ?? .label }
      Prop("name") { (view, value: String) in view.button.accessibilityLabel = value }
      Prop("identifier") { (view, value: String) in view.button.accessibilityIdentifier = value }
      Prop("disabled") { (view, value: Bool) in view.button.isEnabled = !value }
      OnViewDidUpdateProps { (view: NavigationPortraitView) in view.drawPortrait() }
    }

    View(NavigationSearchFontView.self) {
      Events("onNavigationAction", "onSearchAccessory")
      Prop("submitKey") { (view, value: String?) in view.submitKey = value }
      Prop("searchAccessory") { (view, data: [String: String]?) in view.searchAccessory = data }
      Prop("searchPrompt") { (view, data: [String: String]?) in view.searchPrompt = data }
      Prop("groups") { (view, groups: [[[String: Any]]]?) in view.groups = groups }
      Prop("actionTint") { (view, tint: UIColor?) in view.actionTint = tint }
      OnViewDidUpdateProps { (view: NavigationSearchFontView) in view.refresh() }
      Prop("typography") { (view, font: NavigationFont) in
        view.typography = font
      }
    }
  }
}

// Each mounted route owns its navigation item even while it sits behind a push.
// UIKit or the router may replace that item's search controller on return.
final class NavigationSearchFontView: ExpoView {
  let onNavigationAction = EventDispatcher()
  let onSearchAccessory = EventDispatcher()
  var submitKey: String?
  var searchAccessory: [String: String]?
  var searchPrompt: [String: String]?
  var groups: [[[String: Any]]]?
  var actionTint: UIColor?
  var typography: NavigationFont?
  private weak var owner: UIViewController?
  private var installed: [UIBarButtonItem] = []
  private var needsUpdate = true
  func refresh() {
    needsUpdate = true
    apply()
  }
  private weak var item: UINavigationItem?
  private let searchFont = NavigationSearchFontBinding()
  private var stopObservingWindow: (() -> Void)?
  private var categoryObserver: NSObjectProtocol?
  private var observation: NSKeyValueObservation?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isAccessibilityElement = false
    isUserInteractionEnabled = false
    categoryObserver = NotificationCenter.default.addObserver(forName: UIContentSizeCategory.didChangeNotification,
      object: nil, queue: .main) { [weak self] _ in
      DispatchQueue.main.async { self?.refresh() }
    }
    if #available(iOS 17.0, *) {
      registerForTraitChanges([UITraitPreferredContentSizeCategory.self, UITraitVerticalSizeClass.self]) {
        (view: NavigationSearchFontView, _: UITraitCollection) in view.refresh()
      }
    }
  }

  deinit {
    stopObservingWindow?()
    if let categoryObserver { NotificationCenter.default.removeObserver(categoryObserver) }
  }

  private var sceneTraits: UITraitCollection {
    let sceneCategory = window?.traitCollection.preferredContentSizeCategory
    let category = sceneCategory.flatMap { $0 == .unspecified ? nil : $0 } ?? UIApplication.shared.preferredContentSizeCategory
    return UITraitCollection(preferredContentSizeCategory: category)
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    stopObservingWindow?()
    stopObservingWindow = nil
    if #available(iOS 17, *), let window {
      let registration = window.registerForTraitChanges([UITraitPreferredContentSizeCategory.self, UITraitVerticalSizeClass.self]) {
        [weak self] (_: UIWindow, _: UITraitCollection) in self?.refresh()
      }
      stopObservingWindow = { [weak window] in window?.unregisterForTraitChanges(registration) }
    }
    bind()
    if window != nil {
      DispatchQueue.main.async { [weak self] in self?.bind() }
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    bind()
  }

  private func bind() {
    var responder: UIResponder? = window == nil ? nil : self
    var next: UIViewController?
    while let current = responder {
      if let controller = current as? UIViewController,
         controller.navigationController?.viewControllers.contains(controller) == true {
        next = controller
        break
      }
      responder = current.next
    }
    if owner !== next {
      if let owner, !installed.isEmpty, owner.toolbarItems?.elementsEqual(installed, by: { $0 === $1 }) == true {
        owner.setToolbarItems(nil, animated: false)
        if owner.navigationController?.topViewController === owner {
          owner.navigationController?.setToolbarHidden(true, animated: false)
        }
      }
      installed = []
      owner = next
      needsUpdate = true
    }
    if groups != nil {
      apply()
      return
    }
    let nextItem = next?.navigationItem
    guard nextItem !== item else { apply(); return }
    observation = nil
    searchFont.detach()
    item = nextItem
    observation = nextItem?.observe(\.searchController, options: [.initial, .new]) { [weak self] _, _ in
      self?.apply()
    }
  }

  private func apply() {
    if let groups {
      guard needsUpdate, let owner, let typography else { return }
      needsUpdate = false
      installed = NavigationToolbarItems.make(groups, font: typography.font(for: sceneTraits), tint: actionTint) { [weak self] id in
        self?.onNavigationAction(["id": id])
      }
      owner.setToolbarItems(installed, animated: false)
      if owner.navigationController?.topViewController === owner {
        owner.navigationController?.setToolbarHidden(installed.isEmpty, animated: false)
      }
      return
    }
    guard let typography else { return }
    let traits = sceneTraits
    searchFont.update(item?.searchController?.searchBar, font: typography.font(for: traits),
                      category: traits.preferredContentSizeCategory, submitKey: submitKey, accessory: searchAccessory,
                      controller: item?.searchController, prompt: searchPrompt,
                      onPress: { [weak self] in self?.onSearchAccessory([:]) })
  }
}

/// React can attach the route before it mounts the marked scroll view and its tab controller.
final class NavigationScrollRegionView: ExpoView {
  private let binding = NavigationScrollBinding()
  private var scheduled = false

  let onViewportInset = EventDispatcher()
  var avoidTabAccessory = false { didSet { if oldValue != avoidTabAccessory { scheduleBinding() } } }
  private var lastInset: CGFloat = .zero
  private var lastAutomaticInset: CGFloat = .zero
  private var lastKeyboardInset: CGFloat = .zero
  private weak var observedController: UITabBarController?
  private var guideObserver: NavigationLayoutProbe?
  private var barObserver: NavigationLayoutProbe?
  private var accessoryObserver: NavigationLayoutProbe?

  private func updateViewport() {
    var inset: CGFloat = .zero
    var keyboardInset: CGFloat = .zero
    if #available(iOS 26.0, *), avoidTabAccessory, let tab = binding.tabController,
       let window, window === tab.view.window {
      if observedController !== tab {
        guideObserver?.removeFromSuperview()
        let observer = NavigationLayoutProbe()
        observer.isUserInteractionEnabled = false
        observer.accessibilityElementsHidden = true
        observer.translatesAutoresizingMaskIntoConstraints = false
        observer.changed = { [weak self] in self?.scheduleBinding() }
        let guide = tab.contentLayoutGuide
        tab.view.insertSubview(observer, at: 0)
        // The same probe schedules a measurement when the docked keyboard moves inside
        // the tab content guide. A floating keyboard leaves this guide at rest.
        let preferredEdge = observer.bottomAnchor.constraint(equalTo: guide.bottomAnchor)
        preferredEdge.priority = .defaultHigh
        NSLayoutConstraint.activate([
          observer.leadingAnchor.constraint(equalTo: guide.leadingAnchor),
          observer.trailingAnchor.constraint(equalTo: guide.trailingAnchor),
          observer.topAnchor.constraint(equalTo: guide.topAnchor),
          preferredEdge,
          observer.bottomAnchor.constraint(lessThanOrEqualTo: tab.view.keyboardLayoutGuide.topAnchor)
        ])
        guideObserver = observer
        observedController = tab
      }
      let guide = tab.isTabBarHidden ? bounds : tab.view.convert(tab.contentLayoutGuide.layoutFrame, to: self)
      let accessory = tab.isTabBarHidden ? nil : tab.bottomAccessory?.contentView
      if accessoryObserver?.superview !== accessory {
        accessoryObserver?.removeFromSuperview()
        accessoryObserver = nil
        if let accessory {
          let observer = NavigationLayoutProbe(frame: accessory.bounds)
          observer.autoresizingMask = [.flexibleWidth, .flexibleHeight]
          observer.isUserInteractionEnabled = false
          observer.accessibilityElementsHidden = true
          observer.changed = { [weak self] in self?.scheduleBinding() }
          accessory.addSubview(observer)
          accessoryObserver = observer
        }
      }
      let bar = tab.tabBar
      if barObserver?.superview !== bar {
        barObserver?.removeFromSuperview()
        let observer = NavigationLayoutProbe(frame: bar.bounds)
        observer.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        observer.isUserInteractionEnabled = false
        observer.accessibilityElementsHidden = true
        observer.changed = { [weak self] in self?.scheduleBinding() }
        bar.insertSubview(observer, at: 0)
        barObserver = observer
      }
      let barFrame = !tab.isTabBarHidden && !bar.isHidden && bar.alpha > 0 && bar.window === window
        ? bar.convert(bar.bounds, to: self) : nil
      let frame = accessory.flatMap { $0.window === window && !$0.isHidden ? $0.convert($0.bounds, to: self) : nil }
      inset = NavigationScrollBinding.bottomClearance(in: bounds, guide: guide, accessory: frame,
                                                       inline: accessory?.traitCollection.tabAccessoryEnvironment == .inline, tabBar: barFrame)
      let keyboard = tab.view.convert(tab.view.keyboardLayoutGuide.layoutFrame, to: self)
      keyboardInset = NavigationScrollBinding.keyboardClearance(in: bounds, keyboard: keyboard,
                                                               restingHeight: tab.view.safeAreaInsets.bottom)
      inset = max(inset, keyboardInset)
    } else {
      accessoryObserver?.removeFromSuperview()
      accessoryObserver = nil
      guideObserver?.removeFromSuperview()
      guideObserver = nil
      barObserver?.removeFromSuperview()
      barObserver = nil
      observedController = nil
    }
    let automatic = binding.automaticBottomInset
    if abs(inset - lastInset) > 0.25 || abs(automatic - lastAutomaticInset) > 0.25 || abs(keyboardInset - lastKeyboardInset) > 0.25 {
      lastInset = inset
      lastAutomaticInset = automatic
      lastKeyboardInset = keyboardInset
      onViewportInset(["bottom": inset, "automaticBottom": automatic, "keyboardBottom": keyboardInset])
    }
  }

  override func safeAreaInsetsDidChange() {
    super.safeAreaInsetsDidChange()
    scheduleBinding()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    binding.update(in: self)
    updateViewport()
  }

  override func didAddSubview(_ subview: UIView) {
    super.didAddSubview(subview)
    scheduleBinding()
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil { binding.remove(); updateViewport() } else { scheduleBinding() }
  }

  private func scheduleBinding() {
    guard !scheduled else { return }
    scheduled = true
    DispatchQueue.main.async { [weak self] in
      guard let self else { return }
      self.scheduled = false
      self.binding.update(in: self)
      self.updateViewport()
    }
  }
}

private final class NavigationLayoutProbe: UIView {
  var changed: (() -> Void)?
  override func layoutSubviews() {
    super.layoutSubviews()
    changed?()
  }
}
