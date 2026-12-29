import ExpoModulesCore
import UIKit

public final class ThestralNavigationTypographyModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralNavigationTypography")

    View(NavigationSidebarView.self) {
      Events("onAction")
      Prop("configuration") { (view, data: [String: Any]) in view.configure(data) }
    }

    View(NavigationScrollRegionView.self) {
      Events("onViewportInset")
      Prop("avoidTabAccessory") { (view, avoid: Bool) in view.avoidTabAccessory = avoid }
    }

    View(NavigationItemTitleView.self) {
      Events("onSelect")
      Prop("details") { (view, details: [String: Any]) in view.details = details }
      OnViewDidUpdateProps { (view: NavigationItemTitleView) in view.update() }
    }

    View(NavigationAccessoryView.self) {
      Events("onSelect")
      Prop("symbol") { (view, value: String) in view.configuration.image = UIImage(systemName: value) }
      Prop("name") { (view, value: String) in
        view.button.accessibilityLabel = value
        view.configuration.title = value
      }
      OnViewDidUpdateProps { (view: NavigationAccessoryView) in view.update() }
    }

    View(NavigationItemButtonView.self) {
      Events("onSelect")
      Prop("materialTint") { (view, tint: UIColor?) in view.materialTint = tint }
      Prop("details") { (view, data: [String: Any]) in view.details = data }
      Prop("ink") { (view, value: UIColor?) in view.ink = value }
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
      Prop("ringColor") { (view, value: UIColor?) in view.ring = value }
      Prop("name") { (view, value: String) in view.button.accessibilityLabel = value }
      Prop("identifier") { (view, value: String) in view.button.accessibilityIdentifier = value }
      Prop("disabled") { (view, value: Bool) in view.button.isEnabled = !value }
      OnViewDidUpdateProps { (view: NavigationPortraitView) in view.drawPortrait() }
    }

    View(NavigationSearchFontView.self) {
      Events("onNavigationAction", "onSearchAccessory")
      Prop("autoCorrect") { (view, value: Bool?) in view.autoCorrect = value }
      Prop("spellCheck") { (view, value: Bool?) in view.spellCheck = value }
      Prop("submitKey") { (view, value: String?) in view.submitKey = value }
      Prop("searchAccessory") { (view, data: [String: String]?) in view.searchAccessory = data }
      Prop("groups") { (view, groups: [[[String: Any]]]?) in view.groups = groups }
      OnViewDidUpdateProps { (view: NavigationSearchFontView) in view.refresh() }
    }
  }
}

// Each mounted route owns its navigation item even while it sits behind a push.
// UIKit or the router may replace that item's search controller on return.
final class NavigationSearchFontView: ExpoView {
  let onNavigationAction = EventDispatcher()
  let onSearchAccessory = EventDispatcher()
  var autoCorrect: Bool?
  var spellCheck: Bool?
  var submitKey: String?
  var searchAccessory: [String: String]?
  var groups: [[[String: Any]]]?
  private weak var owner: UIViewController?
  private var installed: [UIBarButtonItem] = []
  private var needsUpdate = true
  private let search = NavigationSearchFontBinding()
  private let visibility = NavigationToolbarVisibility()
  private let registration = NavigationToolbarRegistration()
  private var observation: NSKeyValueObservation?

  func refresh() {
    needsUpdate = true
    bind()
  }

  override func didMoveToSuperview() {
    super.didMoveToSuperview()
    if superview == nil {
      registration.cancel()
      bind(to: nil)
    } else if window == nil {
      prepareToolbar()
    }
  }

  override func willMove(toWindow newWindow: UIWindow?) {
    if newWindow != nil, window == nil { prepareToolbar() }
    super.willMove(toWindow: newWindow)
  }

  // A toolbar installed after the navigation controller has appeared uses
  // UIKit's live-update sizing. Supply the route's items before presentation,
  // just as a view controller would in loadView.
  private func prepareToolbar() {
    guard groups != nil else { return }
    registration.register(self) { [weak self] route in self?.bind(to: route) }
    var responder = next
    while let current = responder {
      if let route = current as? UIViewController {
        guard !(route is UINavigationController || route is UITabBarController),
              route.parent == nil || route.navigationController?.viewControllers.contains(route) == true else { return }
        bind(to: route)
        return
      }
      responder = current.next
    }
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    registration.cancel()
    if window == nil {
      bind(to: nil)
    } else {
      bind()
      DispatchQueue.main.async { [weak self] in
        if self?.window != nil { self?.bind() }
      }
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    bind()
  }

  private func detachToolbar() {
    visibility.detach()
    if let owner, !installed.isEmpty, owner.toolbarItems?.elementsEqual(installed, by: { $0 === $1 }) == true {
      owner.setToolbarItems(nil, animated: false)
      if let stack = owner.navigationController, stack.topViewController === owner {
        stack.setToolbarHidden(true, animated: false)
      }
    }
    installed = []
  }

  private func bind() {
    if groups != nil, window == nil, superview != nil {
      prepareToolbar()
      return
    }
    registration.cancel()
    bind(to: navigationOwner)
  }

  private func bind(to next: UIViewController?) {
    if owner !== next {
      observation = nil
      search.detach()
      detachToolbar()
      owner = next
      needsUpdate = true
    }
    guard let owner else { return }
    if let groups {
      observation = nil
      search.detach()
      if needsUpdate {
        needsUpdate = false
        installed = NavigationToolbarItems.make(groups) { [weak self] id in self?.onNavigationAction(["id": id]) }
        owner.setToolbarItems(installed, animated: false)
      }
      visibility.attach(to: owner)
    } else {
      detachToolbar()
      if observation == nil {
        observation = owner.navigationItem.observe(\.searchController, options: [.new]) { [weak self] _, _ in self?.bind() }
      }
      search.update(owner.navigationItem, submitKey: submitKey, autoCorrect: autoCorrect, spellCheck: spellCheck, accessory: searchAccessory) { [weak self] in
        self?.onSearchAccessory([:])
      }
    }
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
