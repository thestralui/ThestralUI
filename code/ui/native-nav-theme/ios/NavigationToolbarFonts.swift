import UIKit

/// Own only the options the route supplied. UIKit retains its title, large
/// content viewer, menu disclosure, automatic colors and accessibility order.
@MainActor
final class NavigationTitleBinding {
  private weak var item: UINavigationItem?
  private var previousStyle: UINavigationItem.ItemStyle?
  private var previousSubtitle: String?
  private var previousMenu: (([UIMenuElement]) -> UIMenu?)?
  private var appliedStyle: UINavigationItem.ItemStyle?
  private var appliedSubtitle: String?
  private var appliedMenu: UIMenu?

  func update(_ next: UINavigationItem?, details: [String: Any], onSelect: @escaping (String) -> Void) {
    detach()
    guard let next else { return }
    item = next
    if let alignment = details["alignment"] as? String {
      previousStyle = next.style
      let style: UINavigationItem.ItemStyle = alignment == "leading" ? .browser : .navigator
      appliedStyle = style
      next.style = style
    }
    if #available(iOS 26, *), let subtitle = details["subtitle"] as? String {
      previousSubtitle = next.subtitle
      appliedSubtitle = subtitle
      next.subtitle = subtitle
    }
    if let entries = details["actions"] as? [[String: Any]], !entries.isEmpty {
      let menu = NavigationToolbarItems.menu(entries, onSelect: onSelect)
      previousMenu = next.titleMenuProvider
      appliedMenu = menu
      next.titleMenuProvider = { _ in menu }
    }
  }

  func detach() {
    defer {
      item = nil
      previousMenu = nil
      previousStyle = nil
      previousSubtitle = nil
      appliedStyle = nil
      appliedSubtitle = nil
      appliedMenu = nil
    }
    guard let item else { return }
    if let previousStyle, item.style == appliedStyle { item.style = previousStyle }
    if #available(iOS 26, *), let appliedSubtitle, item.subtitle == appliedSubtitle {
      item.subtitle = previousSubtitle
    }
    if let appliedMenu, item.titleMenuProvider?([]) === appliedMenu { item.titleMenuProvider = previousMenu }
  }
}

@MainActor
enum NavigationToolbarItems {
  static func menu(_ commands: [[String: Any]], onSelect: @escaping (String) -> Void) -> UIMenu {
    UIMenu(children: commands.compactMap { command -> UIAction? in
      guard let key = command["id"] as? String, let label = command["label"] as? String else { return nil }
      let action = UIAction(title: label,
                            image: (command["systemImage"] as? String).flatMap { UIImage(systemName: $0) },
                            attributes: command["disabled"] as? Bool == true ? [.disabled] : [],
                            state: command["selected"] as? Bool == true ? .on : .off) { _ in onSelect(key) }
      action.accessibilityIdentifier = key
      return action
    })
  }

  static func make(_ groups: [[[String: Any]]], onSelect: @escaping (String) -> Void) -> [UIBarButtonItem] {
    var items: [UIBarButtonItem] = []
    for group in groups where !group.isEmpty {
      if !items.isEmpty { items.append(.flexibleSpace()) }
      for descriptor in group {
        guard let title = descriptor["label"] as? String, let id = descriptor["id"] as? String else { continue }
        let name = descriptor["systemImage"] as? String
        let image = name.flatMap { UIImage(systemName: $0) }
        let item: UIBarButtonItem
        if let commands = descriptor["actions"] as? [[String: Any]] {
          let choices = menu(commands, onSelect: onSelect)
          if let image {
            item = UIBarButtonItem(image: image, menu: choices)
          } else {
            item = UIBarButtonItem(title: title, menu: choices)
          }
        } else {
          let action = UIAction { _ in onSelect(id) }
          if name == "square.and.arrow.up" {
            item = UIBarButtonItem(systemItem: .action)
            item.primaryAction = action
          } else if let image {
            // Supplying a title as well as a symbol changes the intrinsic width
            // of a shared toolbar group. The spoken name belongs on the item.
            item = UIBarButtonItem(image: image, style: .plain, target: nil, action: nil)
            item.primaryAction = action
            item.title = nil
          } else {
            item = UIBarButtonItem(title: title, image: nil, primaryAction: action, menu: nil)
          }
        }
        if let disabled = descriptor["disabled"] as? Bool { item.isEnabled = !disabled }
        if let selected = descriptor["selected"] as? Bool { item.isSelected = selected }
        item.accessibilityLabel = title
        item.accessibilityIdentifier = id
        items.append(item)
      }
    }
    return items
  }
}

/// UIKit sizes the initial toolbar when its navigation view first enters
/// the hierarchy. A Fabric child can be created before its route has a stack.
/// Listen only during that gap and only accept the marker's own screen.
@MainActor
final class NavigationToolbarRegistration: NSObject {
  static let willAttach = Notification.Name("RNSScreenStackWillAttachNavigationController")
  private weak var marker: UIView?
  private var prepare: ((UIViewController) -> Void)?

  func register(_ view: UIView, prepare: @escaping (UIViewController) -> Void) {
    guard marker !== view else { return }
    cancel()
    marker = view
    self.prepare = prepare
    NotificationCenter.default.addObserver(self, selector: #selector(willAttachStack(_:)),
                                            name: Self.willAttach, object: nil)
  }

  func cancel() {
    guard prepare != nil else { return }
    NotificationCenter.default.removeObserver(self, name: Self.willAttach, object: nil)
    marker = nil
    prepare = nil
  }

  @objc private func willAttachStack(_ notification: Notification) {
    guard let stack = notification.object as? UINavigationController,
          let route = stack.topViewController, let root = route.viewIfLoaded,
          let marker, marker.window == nil, marker.isDescendant(of: root) else { return }
    // A nested screen belongs to its own controller and stack.
    var responder: UIResponder? = marker
    while let current = responder, current !== root {
      if current is UIViewController { return }
      responder = current.next
    }
    guard responder === root else { return }
    let install = prepare
    cancel()
    install?(route)
  }
}

/// A child receives the route's appearance callbacks without replacing the
/// navigation controller's delegate, which belongs to the router.
final class NavigationToolbarVisibility: UIViewController {
  func attach(to owner: UIViewController) {
    if parent !== owner {
      detach()
      owner.addChild(self)
      view.isHidden = true
      view.isUserInteractionEnabled = false
      view.frame = .zero
      owner.view.addSubview(view)
      didMove(toParent: owner)
    }
    refresh(animated: false)
  }

  func detach() {
    guard parent != nil else { return }
    willMove(toParent: nil)
    view.removeFromSuperview()
    removeFromParent()
  }

  private func refresh(animated: Bool) {
    guard let parent, let stack = parent.navigationController, stack.topViewController === parent else { return }
    let hidden = parent.toolbarItems?.isEmpty != false
    if stack.isToolbarHidden != hidden { stack.setToolbarHidden(hidden, animated: animated) }
  }

  override func viewWillAppear(_ animated: Bool) {
    super.viewWillAppear(animated)
    refresh(animated: animated)
  }

  override func viewWillDisappear(_ animated: Bool) {
    super.viewWillDisappear(animated)
    guard let stack = parent?.navigationController else { return }
    let destination = transitionCoordinator?.viewController(forKey: .to) ?? stack.topViewController
    guard destination !== parent else { return }
    stack.setToolbarHidden(destination?.toolbarItems?.isEmpty != false, animated: animated)
    transitionCoordinator?.animate(alongsideTransition: nil) { [weak self] _ in self?.refresh(animated: false) }
  }
}

/// A router can host the accessory beside its tabs, outside every route.
/// Bind to the nearest tab container in that subtree, never another scene.
@available(iOS 26, *)
@MainActor
final class NavigationTabAccessoryBinding {
  private weak var owner: UITabBarController?
  private var original: UITabAccessory?
  private let accessory: UITabAccessory

  init(button: UIButton) {
    accessory = UITabAccessory(contentView: button)
  }

  func update(from host: UIView) {
    let next = host.window == nil ? nil : Self.tabs(near: host)
    guard next !== owner else { return }
    if let owner, owner.bottomAccessory === accessory {
      owner.bottomAccessory = original
    }
    owner = next
    original = next?.bottomAccessory
    next?.bottomAccessory = accessory
  }

  private static func tabs(near host: UIView) -> UITabBarController? {
    func find(in view: UIView, candidates: inout [UITabBarController]) {
      guard !view.isHidden, view.alpha > 0, candidates.count < 2 else { return }
      if let tabs = view.next as? UITabBarController {
        candidates.append(tabs)
        return
      }
      for child in view.subviews { find(in: child, candidates: &candidates) }
    }
    var branch = host
    while let parent = branch.superview {
      if let tabs = parent.next as? UITabBarController { return tabs }
      var candidates: [UITabBarController] = []
      for sibling in parent.subviews where sibling !== branch {
        find(in: sibling, candidates: &candidates)
      }
      if !candidates.isEmpty { return candidates.count == 1 ? candidates.first : nil }
      if parent.next is UIViewController { return (parent.next as? UIViewController)?.tabBarController }
      branch = parent
    }
    return nil
  }
}
