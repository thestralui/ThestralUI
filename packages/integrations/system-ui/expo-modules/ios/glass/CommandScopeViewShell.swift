import ExpoModulesCore
import UIKit

final class CommandScopeView: ExpoView {
  let onInvoke = EventDispatcher()
  private var fieldCommands: Set<String> = []
  private var searchCommands: Set<String> = []
  private let searchFocus = SearchCommandFocus()
  private var shortcuts: [UIKeyCommand] = []
  private weak var focusController: DrawnModalFocusController?
  private weak var keyHost: UIViewController?
  var containsFocus = false {
    didSet { if containsFocus != oldValue { updateHost() } }
  }
  fileprivate var escapeCommand: UIKeyCommand? {
    shortcuts.first { $0.input == UIKeyCommand.inputEscape && $0.modifierFlags.isEmpty }
  }
  var isFrontmostModal: Bool {
    visibleHost?.view.frontmostScope(where: { $0.containsFocus }) === self
  }
  // UIKit routes commands through the editor's own responder chain. Only a
  // visible scope without a focused descendant can become the initial responder.
  override var canBecomeFirstResponder: Bool { visibleHost != nil && (!shortcuts.isEmpty || containsFocus) }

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
      let escape = key.lowercased() == "escape"
      let modifiers: UIKeyModifierFlags = escape ? [] : command["shift"] as? Bool == true ? [.command, .shift] : .command
      return UIKeyCommand(title: title, action: #selector(thestralInvokeNavigation(_:)),
        input: escape ? UIKeyCommand.inputEscape : key, modifierFlags: modifiers, propertyList: id)
    }
    updateHost()
    updateSearchFocus()
    UIMenuSystem.main.setNeedsRevalidate()
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    NotificationCenter.default.removeObserver(self, name: UIWindow.didBecomeKeyNotification, object: nil)
    if let window {
      NotificationCenter.default.addObserver(self, selector: #selector(updateHost),
        name: UIWindow.didBecomeKeyNotification, object: window)
    } else {
      searchFocus.cancel()
    }
    updateHost()
  }

  @objc private func updateHost() {
    let host = visibleHost
    // A retained portal can close without leaving its window.
    if !containsFocus || host !== focusController?.parent {
      focusController?.releaseFocus()
    }
    if containsFocus, let host, focusController?.parent == nil {
      // A retained portal can reopen while UIKit still associates it with
      // the detached controller. Clearing that controller's view would also
      // remove the portal from React's hierarchy.
      let controller = focusController ?? DrawnModalFocusController()
      focusController = controller
      controller.contain(self, in: host)
    }
    let nextKeyHost = escapeCommand == nil ? nil : host
    if keyHost !== nextKeyHost {
      keyHost?.refreshLayerEscape()
      keyHost = nextKeyHost
      keyHost?.refreshLayerEscape()
    }
    guard let host else { return }
    if isFirstResponder && !canBecomeFirstResponder { resignFirstResponder() }
    guard !host.view.hasFirstResponder else { return }
    DispatchQueue.main.async { [weak self] in
      guard let self, let host = self.visibleHost, !host.view.hasFirstResponder,
            host.view.frontmostScope(where: { $0.canBecomeFirstResponder }) === self else { return }
      self.becomeFirstResponder()
    }
  }

  override func canPerformAction(_ action: Selector, withSender sender: Any?) -> Bool {
    if action == #selector(thestralInvokeNavigation(_:)) {
      guard let host = visibleHost, let command = sender as? UIKeyCommand,
            let id = command.propertyList as? String,
            shortcuts.contains(where: { $0.propertyList as? String == id && $0.input == command.input && $0.modifierFlags == command.modifierFlags }) else { return false }
      if command.input != UIKeyCommand.inputEscape { return true }
      guard let top = host.view.frontmostScope(where: { $0.escapeCommand != nil }) else { return false }
      // UIKit validates the nearest matching command and stops there, even
      // when an editor's enclosing dialog sits behind a sibling popup.
      return top === self || hasFirstResponder
    }
    return super.canPerformAction(action, withSender: sender)
  }

  @objc func thestralInvokeNavigation(_ command: UIKeyCommand) {
    if command.input == UIKeyCommand.inputEscape {
      guard canPerformAction(#selector(thestralInvokeNavigation(_:)), withSender: command) else { return }
      visibleHost?.thestralInvokeLayerEscape(command)
    } else {
      invoke(command)
    }
  }

  func invoke(_ command: UIKeyCommand) {
    guard let id = command.propertyList as? String,
          canPerformAction(#selector(thestralInvokeNavigation(_:)), withSender: command) else { return }
    if command.input == UIKeyCommand.inputEscape,
       visibleHost?.view.frontmostScope(where: { $0.escapeCommand != nil }) !== self { return }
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
  func frontmostScope(where matches: (CommandScopeView) -> Bool) -> CommandScopeView? {
    guard !isHidden, alpha > 0 else { return nil }
    for child in subviews.reversed() {
      if let scope = child.frontmostScope(where: matches) { return scope }
    }
    guard let scope = self as? CommandScopeView, scope.window != nil, matches(scope) else { return nil }
    return scope
  }
}

private extension UIViewController {
  // An inline layer can be a sibling of the current editor. Forward Escape
  // from this presentation's responder chain without moving its text caret.
  func refreshLayerEscape() {
    let selector = #selector(thestralInvokeLayerEscape(_:))
    let current = keyCommands?.first { $0.action == selector }
    let active = viewIfLoaded?.frontmostScope(where: { $0.escapeCommand != nil })
    if active != nil && current == nil {
      addKeyCommand(UIKeyCommand(input: UIKeyCommand.inputEscape, modifierFlags: [], action: selector))
    } else if active == nil, let current {
      removeKeyCommand(current)
    }
  }

  @objc func thestralInvokeLayerEscape(_ command: UIKeyCommand) {
    guard command.input == UIKeyCommand.inputEscape, command.modifierFlags.isEmpty,
          let window = viewIfLoaded?.window, window.isKeyWindow,
          var host = window.rootViewController else { return }
    while let presented = host.presentedViewController { host = presented }
    guard let scope = host.viewIfLoaded?.frontmostScope(where: { $0.escapeCommand != nil }),
          let escape = scope.escapeCommand else { return }
    scope.invoke(escape)
  }

  var activeNavigation: UINavigationController? {
    if let tab = self as? UITabBarController { return tab.selectedViewController?.activeNavigation }
    if let split = self as? UISplitViewController { return split.viewControllers.last?.activeNavigation }
    for child in children.reversed() where child.viewIfLoaded?.window != nil {
      if let navigation = child.activeNavigation { return navigation }
    }
    return self as? UINavigationController
  }
}

// A drawn React view does not implement pressesBegan. Its transparent keyboard
// responder tracks that same rectangle without adding a Yoga or VoiceOver stop.
final class KeyboardTarget: UIView {
  private let binding: Int
  private let tagID: Int
  private let axis: String
  private let observe: Bool
  private let emit: ([String: Any]) -> Void

  init?(host: UIView, tag: Int, binding: Int, axis: String, observe: Bool, emit: @escaping ([String: Any]) -> Void) {
    guard !(host is UITextInput) else { return nil }
    self.binding = binding
    tagID = tag
    self.axis = axis
    self.observe = observe
    self.emit = emit
    super.init(frame: host.bounds)
    autoresizingMask = [.flexibleWidth, .flexibleHeight]
    isAccessibilityElement = false
    accessibilityElementsHidden = true
    host.addSubview(self)
  }

  required init?(coder: NSCoder) { nil }

  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? { nil }
  override var canBecomeFocused: Bool { canBecomeFirstResponder }
  override var canBecomeFirstResponder: Bool {
    guard let host = superview, window?.isKeyWindow == true else { return false }
    return !host.isHidden && host.alpha > 0 && host.isUserInteractionEnabled && (host as? UIControl)?.isEnabled != false
  }

  func focusTarget() {
    guard canBecomeFirstResponder else { return }
    if let system = UIFocusSystem.focusSystem(for: self) {
      system.requestFocusUpdate(to: self)
      system.updateFocusIfNeeded()
    }
    becomeFirstResponder()
  }

  override func didUpdateFocus(in context: UIFocusUpdateContext, with coordinator: UIFocusAnimationCoordinator) {
    super.didUpdateFocus(in: context, with: coordinator)
    if context.nextFocusedView === self { becomeFirstResponder() }
    else if isFirstResponder { resignFirstResponder() }
  }

  override func pressesBegan(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    let unhandled = presses.filter { press in
      guard let key = press.key else { return true }
      return !dispatch(key.charactersIgnoringModifiers, modifiers: key.modifierFlags)
    }
    if !unhandled.isEmpty { super.pressesBegan(unhandled, with: event) }
  }

  func dispatch(_ input: String, modifiers: UIKeyModifierFlags) -> Bool {
    guard isFirstResponder, canBecomeFirstResponder, !input.isEmpty else { return false }
    let key: String
    switch input {
    case UIKeyCommand.inputLeftArrow: key = "ArrowLeft"
    case UIKeyCommand.inputRightArrow: key = "ArrowRight"
    case UIKeyCommand.inputUpArrow: key = "ArrowUp"
    case UIKeyCommand.inputDownArrow: key = "ArrowDown"
    case UIKeyCommand.inputHome: key = "Home"
    case UIKeyCommand.inputEnd: key = "End"
    case UIKeyCommand.inputEscape: key = "Escape"
    case "\r", "\n": key = "Enter"
    case "\t": key = "Tab"
    default: key = input
    }
    let arrow: Bool
    switch key {
    case "ArrowLeft", "ArrowRight": arrow = axis != "vertical" && axis != "accordion-vertical"
    case "ArrowUp", "ArrowDown": arrow = axis != "horizontal" && axis != "accordion-horizontal"
    case "Home", "End": arrow = axis.hasPrefix("accordion-")
    default: arrow = false
    }
    let move = arrow && modifiers.intersection([.command, .control, .alternate, .shift]).isEmpty
    if observe || move {
      emit(["binding": binding, "focusedTag": tagID, "key": key,
            "shiftKey": modifiers.contains(.shift), "metaKey": modifiers.contains(.command),
            "ctrlKey": modifiers.contains(.control), "altKey": modifiers.contains(.alternate)])
    }
    return move
  }
}
