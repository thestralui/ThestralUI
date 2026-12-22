import ExpoModulesCore
import UIKit

final class CommandScopeView: ExpoView {
  let onInvoke = EventDispatcher()
  private var fieldCommands: Set<String> = []
  private var searchCommands: Set<String> = []
  private let searchFocus = SearchCommandFocus()
  private var shortcuts: [UIKeyCommand] = []
  // UIKit routes commands through the editor's own responder chain. Only a
  // visible scope without a focused descendant can become the initial responder.
  override var canBecomeFirstResponder: Bool { visibleHost != nil && !shortcuts.isEmpty }

  private var visibleHost: UIViewController? {
    guard let window, window.isKeyWindow, var host = window.rootViewController else { return nil }
    while let next = host.presentedViewController { host = next }
    guard !host.isBeingDismissed, let root = host.viewIfLoaded,
          isDescendant(of: root), !isHidden, alpha > 0 else { return nil }
    return host
  }

  override var editingInteractionConfiguration: UIEditingInteractionConfiguration { .default }
  override var keyCommands: [UIKeyCommand]? { shortcuts }

  func setCommands(_ commands: [[String: Any]]) {
    fieldCommands = Set(commands.compactMap { $0["focusSearch"] is Bool ? $0["id"] as? String : nil })
    searchCommands = Set(commands.compactMap { $0["focusSearch"] as? Bool == true ? $0["id"] as? String : nil })
    shortcuts = commands.compactMap { command in
      guard let id = command["id"] as? String, let title = command["title"] as? String,
            let key = command["key"] as? String, command["enabled"] as? Bool != false else { return nil }
      let modifiers: UIKeyModifierFlags = command["shift"] as? Bool == true ? [.command, .shift] : .command
      let shortcut = UIKeyCommand(title: title, action: #selector(thestralInvokeNavigation(_:)), input: key, modifierFlags: modifiers, propertyList: id)
      return shortcut
    }
    updateSearchFocus()
    UIMenuSystem.main.setNeedsRevalidate()
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    guard window != nil else { searchFocus.cancel(); return }
    DispatchQueue.main.async { [weak self] in
      guard let self, let host = self.visibleHost, !host.view.hasFirstResponder,
            host.view.frontmostCommandScope === self else { return }
      self.becomeFirstResponder()
    }
  }

  override func canPerformAction(_ action: Selector, withSender sender: Any?) -> Bool {
    if action == #selector(thestralInvokeNavigation(_:)) {
      guard visibleHost != nil, let command = sender as? UIKeyCommand,
            let id = command.propertyList as? String else { return false }
      return shortcuts.contains { $0.propertyList as? String == id }
    }
    return super.canPerformAction(action, withSender: sender)
  }

  @objc func thestralInvokeNavigation(_ command: UIKeyCommand) { invoke(command) }

  func invoke(_ command: UIKeyCommand) {
    guard let id = command.propertyList as? String, shortcuts.contains(where: { $0.propertyList as? String == id }),
          visibleHost != nil else { return }
    searchFocus.cancel()
    if fieldCommands.contains(id) {
      searchFocus.request(id)
      if searchCommands.contains(id) {
        updateSearchFocus()
        return
      }
    }
    onInvoke(["value": id])
  }

  private func updateSearchFocus() {
    searchFocus.update(available: searchCommands) { [weak self] in
      guard let root = self?.visibleHost,
            let navigation = root.activeNavigation, navigation.transitionCoordinator == nil,
            let top = navigation.topViewController, top.viewIfLoaded?.window != nil,
            let controller = top.navigationItem.searchController else { return false }
      controller.isActive = true
      let field = controller.searchBar.searchTextField
      return field.isFirstResponder || field.becomeFirstResponder()
    }
  }
}

extension UIView {
  var hasFirstResponder: Bool { isFirstResponder || subviews.contains(where: { $0.hasFirstResponder }) }
}
private extension UIView {
  var frontmostCommandScope: CommandScopeView? {
    guard !isHidden, alpha > 0 else { return nil }
    for child in subviews.reversed() {
      if let scope = child.frontmostCommandScope { return scope }
    }
    guard let scope = self as? CommandScopeView, scope.canBecomeFirstResponder else { return nil }
    return scope
  }
}

private extension UIViewController {
  var activeNavigation: UINavigationController? {
    if let tab = self as? UITabBarController { return tab.selectedViewController?.activeNavigation }
    if let split = self as? UISplitViewController { return split.viewControllers.last?.activeNavigation }
    for child in children.reversed() where child.viewIfLoaded?.window != nil {
      if let navigation = child.activeNavigation { return navigation }
    }
    return self as? UINavigationController
  }
}
