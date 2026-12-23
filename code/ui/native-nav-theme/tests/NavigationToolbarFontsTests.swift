import UIKit

@main
struct NavigationToolbarFontsTests {
  @MainActor static func main() {
    for category: UIContentSizeCategory in [.extraSmall, .large, .extraExtraExtraLarge, .accessibilityExtraExtraExtraLarge] {
      for rtl in [false, true] {
        checkTitleAndItems(category: category, rtl: rtl)
      }
    }
    checkTabAccessory()
    checkToolbarRegistration()
    checkVisibility(prepareBeforeMount: false)
    checkVisibility(prepareBeforeMount: true)
    checkRestoration()
    print("Passed title, subtitle, toolbar, menu, action, visibility and router ownership checks.")
  }

  @MainActor private static func checkTabAccessory() {
    let root = UIViewController()
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
    window.rootViewController = root
    // A standalone UIKit test has no scene to mount the root view.
    window.addSubview(root.view)
    let tabs = UITabBarController()
    tabs.viewControllers = [UIViewController()]
    root.addChild(tabs)
    root.view.addSubview(tabs.view)
    tabs.didMove(toParent: root)
    let previous = UITabAccessory(contentView: UIView())
    tabs.bottomAccessory = previous
    let host = UIView()
    root.view.addSubview(host)
    let button = UIButton(configuration: .plain())
    precondition(host.window === window && tabs.view.next === tabs)
    let binding = NavigationTabAccessoryBinding(button: button)
    binding.update(from: host)
    precondition(tabs.bottomAccessory?.contentView === button)
    host.removeFromSuperview()
    binding.update(from: host)
    precondition(tabs.bottomAccessory === previous)
    root.view.addSubview(host)
    binding.update(from: host)
    let replacement = UITabAccessory(contentView: UIView())
    tabs.bottomAccessory = replacement
    host.removeFromSuperview()
    binding.update(from: host)
    precondition(tabs.bottomAccessory === replacement)
  }

  @MainActor private static func checkTitleAndItems(category: UIContentSizeCategory, rtl: Bool) {
    let owner = UIViewController()
    let navigation = UINavigationController(rootViewController: owner)
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
    window.traitOverrides.preferredContentSizeCategory = category
    window.rootViewController = navigation
    window.updateTraitsIfNeeded()
    let bar = navigation.navigationBar
    bar.semanticContentAttribute = rtl ? .forceRightToLeft : .forceLeftToRight
    let item = owner.navigationItem
    let binding = NavigationTitleBinding()
    let title = rtl ? "حي الفوانيس" : "Lantern Quarter"
    let city = rtl ? "بيلهافن" : "Bellhaven"
    let actions: [[String: Any]] = [
      ["id": "here", "label": title, "selected": true, "systemImage": "plus"],
      ["id": "next", "label": city, "disabled": true],
    ]
    owner.title = title
    let originalStyle = item.style
    let originalTint = bar.tintColor
    let originalTitle = bar.titleTextAttributes as NSDictionary?
    let originalLarge = bar.largeTitleTextAttributes as NSDictionary?
    var selections: [String] = []
    for alignment in ["leading", "center", "leading"] {
      binding.update(item, details: ["alignment": alignment, "subtitle": city, "actions": actions]) { selections.append($0) }
      precondition(item.style == (alignment == "leading" ? .browser : .navigator))
      for width: CGFloat in [320, 402, 834, 402, 320] {
        window.frame.size.width = width
        navigation.view.frame = window.bounds
        navigation.view.layoutIfNeeded()
        bar.layoutIfNeeded()
        precondition(item.title == title && item.subtitle == city && item.titleView == nil)
        precondition(bar.titleTextAttributes as NSDictionary? == originalTitle)
        precondition(bar.largeTitleTextAttributes as NSDictionary? == originalLarge)
        precondition(bar.tintColor == originalTint && item.backBarButtonItem == nil)
        precondition(item.leftBarButtonItem == nil && item.rightBarButtonItem == nil)
        precondition(!bar.traitOverrides.contains(UITraitPreferredContentSizeCategory.self))
        let menu = item.titleMenuProvider!([])!
        checkMenu(menu, first: title, second: city)
      }
      let selected = item.titleMenuProvider?([])?.children.first as! UIAction
      UIButton().sendAction(selected)
      precondition(selections == ["here"])
      selections.removeAll()
    }
    binding.detach()
    precondition(item.titleMenuProvider == nil && item.style == originalStyle)
    precondition(item.titleView == nil && item.title == title && item.subtitle == nil)
    let groups: [[[String: Any]]] = [
      [["id": "share", "label": "Share", "systemImage": "square.and.arrow.up"]],
      [["id": "more", "label": "More", "selected": true, "disabled": true, "actions": actions],
       ["id": "save", "label": "Save", "disabled": true, "selected": true]],
    ]
    let tools = NavigationToolbarItems.make(groups) { selections.append($0) }
    precondition(tools.count == 4)
    owner.setToolbarItems(tools, animated: false)
    precondition(owner.toolbarItems!.first === tools.first)
    for tool in [tools[0], tools[2], tools[3]] {
      precondition(tool.customView == nil && tool.tintColor == nil)
      precondition(tool.preferredMenuElementOrder == UIBarButtonItem().preferredMenuElementOrder)
      for state: UIControl.State in [.normal, .highlighted, .selected, .disabled] {
        precondition(tool.titleTextAttributes(for: state)?[.font] == nil)
        precondition(tool.titleTextAttributes(for: state)?[.foregroundColor] == nil)
      }
    }
    precondition(tools[0].isEnabled && !tools[0].isSelected && tools[0].accessibilityLabel == "Share")
    precondition(tools[0].accessibilityIdentifier == "share" && tools[0].primaryAction != nil)
    precondition(tools[2].isSelected && !tools[2].isEnabled && tools[2].accessibilityLabel == "More")
    precondition(tools[3].isSelected && !tools[3].isEnabled && tools[3].title == "Save")
    checkMenu(tools[2].menu!, first: title, second: city)
    UIButton().sendAction(tools[0].primaryAction!)
    UIButton().sendAction(tools[2].menu!.children.first as! UIAction)
    precondition(selections == ["share", "here"])
    let commands = NavigationToolbarItems.make([[
      ["id": "save", "label": "Save", "systemImage": "bookmark"],
      ["id": "menu", "label": "Menu", "systemImage": "ellipsis", "actions": actions],
    ]]) { selections.append($0) }
    for command in commands {
      precondition(command.image?.isSymbolImage == true && command.title == nil)
      precondition(command.style == .plain && command.customView == nil)
    }
    precondition(commands[0].accessibilityLabel == "Save" && commands[0].menu == nil)
    UIButton().sendAction(commands[0].primaryAction!)
    precondition(selections.last == "save")
    checkMenu(commands[1].menu!, first: title, second: city)
  }

  @MainActor private static func checkMenu(_ menu: UIMenu, first: String, second: String) {
    let commands = menu.children as! [UIAction]
    precondition(commands.count == 2 && commands.map(\.title) == [first, second])
    precondition(commands[0].state == .on && commands[0].image?.isSymbolImage == true)
    precondition(commands[0].accessibilityIdentifier == "here" && commands[1].accessibilityIdentifier == "next")
    precondition(commands[1].state == .off && commands[1].attributes.contains(.disabled))
  }

  @MainActor private static func checkRestoration() {
    let item = UINavigationItem(title: "Router")
    let original = UIMenu(title: "Existing", children: [])
    item.titleMenuProvider = { _ in original }
    item.subtitle = "Initial"
    let binding = NavigationTitleBinding()
    let config: [String: Any] = ["subtitle": "Applied", "actions": [["id": "one", "label": "One"]]]
    binding.update(item, details: config) { _ in }
    precondition(item.titleMenuProvider?([]) !== original && item.subtitle == "Applied")
    let other = UINavigationItem()
    binding.update(other, details: config) { _ in }
    precondition(item.titleMenuProvider?([]) === original && item.subtitle == "Initial")
    let replacement = UIMenu(title: "Changed externally", children: [])
    other.titleMenuProvider = { _ in replacement }
    other.subtitle = "External"
    other.titleView = UIView()
    let externalView = other.titleView
    binding.detach()
    precondition(other.titleMenuProvider?([]) === replacement && other.subtitle == "External")
    precondition(other.titleView === externalView)
  }

  @MainActor private static func checkVisibility(prepareBeforeMount: Bool) {
    let first = UIViewController(), second = UIViewController()
    let observer = NavigationToolbarVisibility()
    first.toolbarItems = [UIBarButtonItem(systemItem: .done)]
    if prepareBeforeMount { observer.attach(to: first) }
    let stack = UINavigationController(rootViewController: first)
    if prepareBeforeMount {
      observer.viewWillAppear(false)
    } else {
      observer.attach(to: first)
    }
    precondition(observer.parent === first && !stack.isToolbarHidden)
    stack.setViewControllers([first, second], animated: false)
    observer.viewWillDisappear(false)
    precondition(stack.isToolbarHidden)
    stack.setViewControllers([first], animated: false)
    observer.viewWillAppear(false)
    precondition(!stack.isToolbarHidden)
    observer.detach()
    precondition(observer.parent == nil && observer.view.superview == nil)
  }

  @MainActor private static func checkToolbarRegistration() {
    func attach(_ stack: UINavigationController) {
      NotificationCenter.default.post(name: Notification.Name("RNSScreenStackWillAttachNavigationController"), object: stack)
    }
    let route = UIViewController()
    let container = UIView(), marker = UIView()
    let pending = NavigationToolbarRegistration()
    let visibility = NavigationToolbarVisibility()
    var installed = 0
    // Fabric can create and register a toolbar before attaching the content
    // wrapper to the selected route.
    container.addSubview(marker)
    pending.register(marker) { owner in
      precondition(owner === route && owner.view.window == nil)
      owner.toolbarItems = [UIBarButtonItem(systemItem: .action)]
      visibility.attach(to: owner)
      installed += 1
    }
    let other = UINavigationController(rootViewController: UIViewController())
    attach(other)
    route.view.addSubview(container)
    let stack = UINavigationController(rootViewController: route)
    let covering = UIViewController()
    stack.setViewControllers([route, covering], animated: false)
    attach(stack)
    precondition(installed == 0 && other.isToolbarHidden && stack.isToolbarHidden)
    stack.setViewControllers([route], animated: false)
    attach(stack)
    attach(stack)
    precondition(installed == 1 && !stack.isToolbarHidden && route.toolbarItems?.count == 1)
    visibility.detach()
    pending.register(marker) { _ in preconditionFailure("A removed toolbar received a mount event") }
    pending.cancel()
    attach(stack)
    let child = UIViewController()
    route.addChild(child)
    route.view.addSubview(child.view)
    child.didMove(toParent: route)
    child.view.addSubview(container)
    pending.register(marker) { _ in preconditionFailure("A nested screen configured its enclosing stack") }
    attach(stack)
    pending.cancel()
  }
}
