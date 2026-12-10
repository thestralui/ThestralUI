import ExpoModulesCore
import UIKit

final class CommandScopeView: ExpoView {
  let onInvoke = EventDispatcher()
  private var fieldCommands: Set<String> = []
  private var searchCommands: Set<String> = []
  private let searchFocus = SearchCommandFocus()
  private var shortcuts: [UIKeyCommand] = []
  private static let scopes = NSHashTable<CommandScopeView>.weakObjects()
  private static var installed = false
  override var canBecomeFirstResponder: Bool {
    // UIKit may restore an eligible enclosing view when a search controller resigns.
    if #available(iOS 26, *) { return false }
    return true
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
      shortcut.wantsPriorityOverSystemBehavior = true
      return shortcut
    }
    updateSearchFocus()
    UIMenuSystem.main.setNeedsRebuild()
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    NotificationCenter.default.removeObserver(self, name: UIWindow.didBecomeKeyNotification, object: nil)
    guard let window else {
      searchFocus.cancel()
      Self.scopes.remove(self)
      UIMenuSystem.main.setNeedsRebuild()
      return
    }
    Self.scopes.add(self)
    NotificationCenter.default.addObserver(self, selector: #selector(windowBecameKey), name: UIWindow.didBecomeKeyNotification, object: window)
    if #available(iOS 26, *) {
      Self.configureMainMenu()
    } else if !window.hasFirstResponder {
      // Earlier systems deliver these shortcuts through the view responder chain.
      becomeFirstResponder()
    }
    UIMenuSystem.main.setNeedsRebuild()
  }

  @available(iOS 26, *)
  static func configureMainMenu() {
    guard !installed else { return }
    installed = true
    UIMainMenuSystem.shared.setBuildConfiguration(.init()) { builder in
      (UIApplication.shared.delegate as? UIResponder)?.buildMenu(with: builder)
      var commands = active?.shortcuts ?? []
      if let escape = UIApplication.shared.visiblePresentation?.dismissCommand { commands.append(escape) }
      guard !commands.isEmpty else { return }
      builder.insertChild(UIMenu(title: "", options: .displayInline, children: commands), atEndOfMenu: .view)
    }
  }

  @objc private func windowBecameKey() { UIMenuSystem.main.setNeedsRebuild() }
  // Responder key commands must resolve their selector on the responder that owns them.
  // The application handles that same selector when a main-menu command has no focused scope.
  @objc func thestralInvokeNavigation(_ command: UIKeyCommand) { invoke(command) }

  static var active: CommandScopeView? { scopes.allObjects.first { $0.window?.isKeyWindow == true } }

  func invoke(_ command: UIKeyCommand) {
    guard let id = command.propertyList as? String, shortcuts.contains(where: { $0.propertyList as? String == id }),
          window?.rootViewController?.presentedViewController == nil else { return }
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
      guard let root = self?.window?.rootViewController, root.presentedViewController == nil,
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
private extension UIApplication {
  var visiblePresentation: PresentationContentController? {
    let keyWindow = connectedScenes.compactMap { $0 as? UIWindowScene }.first {
      $0.activationState == .foregroundActive && $0.keyWindow != nil
    }?.keyWindow
    var controller = keyWindow?.rootViewController
    while let next = controller?.presentedViewController { controller = next }
    return controller as? PresentationContentController
  }

  @objc func thestralDismissPresentation(_ command: UIKeyCommand) {
    visiblePresentation?.thestralDismissPresentation(command)
  }
  @objc func thestralInvokeNavigation(_ command: UIKeyCommand) { CommandScopeView.active?.invoke(command) }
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
