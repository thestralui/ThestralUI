import ExpoModulesCore
import UIKit

public final class ThestralInteractionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralInteraction")
    Constant("contextMenuEvents") { true }
    View(InteractionMenuView.self) {
      Events("onMenuDisplay", "onCommit", "onMenuAction", "onMenuDeferred", "onMenuRequest", "onMenuDismiss", "onSubmenuChange")
      Prop("submenuPath") { (view, path: [String]?) in view.submenuPath = path }
      OnViewDidUpdateProps { (view: InteractionMenuView) in view.refreshLevel() }
      Prop("menuOpen") { (view, open: Bool) in view.menuOpen = open }
      Prop("menuLongPress") { (view, longPress: Bool) in view.menuLongPress = longPress }
      Prop("colorScheme") { (view, scheme: String?) in view.applyColorScheme(scheme) }
      Prop("mode") { (view, mode: String?) in view.mode = mode }
      Prop("hasPreview") { (view, hasPreview: Bool) in view.hasPreview = hasPreview }
      Prop("canCommit") { (view, canCommit: Bool) in view.canCommit = canCommit }
      Prop("selectedText") { (view, text: String?) in view.selectedText = text }
      Prop("menuItems") { (view, items: [[String: Any]]?) in view.menu.items = items ?? []; view.itemsUpdated() }
    }
  }
}

final class InteractionMenuView: ExpoView, UIContextMenuInteractionDelegate, UIEditMenuInteractionDelegate {
  let onMenuRequest = EventDispatcher()
  let onMenuDismiss = EventDispatcher()
  let onMenuDisplay = EventDispatcher()
  let onCommit = EventDispatcher()
  let onMenuAction = EventDispatcher()
  let onMenuDeferred = EventDispatcher()
  let onSubmenuChange = EventDispatcher()
  let menu = NativeMenu()
  var submenuPath: [String]? {
    didSet {
      if oldValue != submenuPath {
        needsRefresh = true
        setNeedsLayout()
      }
    }
  }
  private var needsRefresh = false
  private var displayingContext = false

  func itemsUpdated() {
    if submenuPath != nil { needsRefresh = true }
    setNeedsLayout()
  }

  func refreshLevel() {
    guard needsRefresh else { return }
    needsRefresh = false
    if commandID != nil { edit.reloadVisibleMenu() }
    if displayingContext {
      context.updateVisibleMenu { [weak self] original in self?.level() ?? original }
    }
  }
  func applyColorScheme(_ scheme: String?) {
    overrideUserInterfaceStyle = scheme == "dark" ? .dark : scheme == "light" ? .light : .unspecified
  }

  var hasPreview = false
  var canCommit = false
  var selectedText: String?
  // UIKit's context menu has no public programmatic presentation API.
  // Controlled menus anchor a UIEditMenuInteraction to the same trigger.
  var menuOpen = false {
    didSet {
      if !menuOpen { dismissCommandMenu() }
      setNeedsLayout()
    }
  }
  var menuLongPress = false { didSet { updateCommandGesture() } }
  private var commandID: NSString?
  private weak var commandButton: UIButton?
  private lazy var commandTap = UITapGestureRecognizer(target: self, action: #selector(requestCommand(_:)))
  private lazy var commandHold = UILongPressGestureRecognizer(target: self, action: #selector(requestCommand(_:)))

  private func updateCommandGesture() {
    // UIButton owns touches inside its face. Use its primary action for
    // managed submenus so touch, keyboard and VoiceOver share one request.
    var button: UIButton?
    if mode == "command", submenuPath != nil, !menuLongPress {
      var view: UIView = self
      while view.subviews.count == 1, let child = view.subviews.first {
        if let trigger = child as? GlassButtonView {
          if !trigger.button.showsMenuAsPrimaryAction { button = trigger.button }
          break
        }
        view = child
      }
    }
    if button !== commandButton {
      commandButton?.removeTarget(self, action: #selector(requestButtonMenu), for: .primaryActionTriggered)
      commandButton = button
      button?.addTarget(self, action: #selector(requestButtonMenu), for: .primaryActionTriggered)
    }
    commandTap.isEnabled = !menuLongPress && button == nil
    commandHold.isEnabled = menuLongPress
  }

  @objc private func requestButtonMenu(_ sender: UIButton) {
    guard !menuOpen, sender.isEnabled, sender.isDescendant(of: self) else { return }
    onMenuRequest()
  }

  @objc private func requestCommand(_ gesture: UIGestureRecognizer) {
    guard !menuOpen, gesture.state == (menuLongPress ? .began : .ended) else { return }
    onMenuRequest()
  }

  private func dismissCommandMenu() {
    guard commandID != nil else { return }
    commandID = nil
    edit.dismissMenu()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    if mode == "command" { updateCommandGesture() }
    guard mode == "command", menuOpen, commandID == nil, window != nil,
          !bounds.isEmpty, !menu.items.isEmpty else { return }
    let id = UUID().uuidString as NSString
    commandID = id
    becomeFirstResponder()
    let anchor = CGPoint(x: bounds.midX, y: bounds.midY)
    edit.presentEditMenu(with: UIEditMenuConfiguration(identifier: id, sourcePoint: anchor))
  }

  var mode: String? {
    didSet {
      guard mode != oldValue else { return }
      if oldValue == "context" { removeInteraction(context) }
      if oldValue == "edit" { removeInteraction(edit); removeGestureRecognizer(hold) }
      if oldValue == "command" {
        updateCommandGesture()
        dismissCommandMenu()
        removeInteraction(edit)
        removeGestureRecognizer(commandTap)
        removeGestureRecognizer(commandHold)
      }
      if mode == "command" {
        addInteraction(edit)
        addGestureRecognizer(commandTap)
        addGestureRecognizer(commandHold)
        updateCommandGesture()
        setNeedsLayout()
      }
      if mode == "context" { addInteraction(context) }
      if mode == "edit" { addInteraction(edit); addGestureRecognizer(hold) }
    }
  }
  private lazy var context = UIContextMenuInteraction(delegate: self)
  private lazy var edit = UIEditMenuInteraction(delegate: self)
  private lazy var hold = UILongPressGestureRecognizer(target: self, action: #selector(editSelection(_:)))

  private func actions() -> UIMenu {
    if let id = menu.items.first?["id"] as? String { onMenuDisplay(["id": id]) }
    return level()
  }

  private func level() -> UIMenu {
    menu.makeMenu(submenuPath: submenuPath,
                  navigate: { [weak self] path in self?.onSubmenuChange(["path": path]) },
                  onAction: { [weak self] id in self?.onMenuAction(["id": id]) },
                  onDeferred: { [weak self] id, request in self?.onMenuDeferred(["id": id, "request": request]) })
  }

  private func previewController() -> UIViewController? {
    // Snapshot without reparenting the React view. Its layout and row ownership stay intact.
    guard hasPreview, let source = subviews.last?.subviews.first else { return nil }
    return InteractionPreview.controller(source: source)
  }

  func contextMenuInteraction(_ interaction: UIContextMenuInteraction, configurationForMenuAtLocation location: CGPoint) -> UIContextMenuConfiguration? {
    guard !menu.items.isEmpty else { return nil }
    displayingContext = true
    let preview: UIContextMenuContentPreviewProvider? = hasPreview ? { [weak self] in self?.previewController() } : nil
    return UIContextMenuConfiguration(identifier: nil, previewProvider: preview) { [weak self] _ in self?.actions() }
  }

  func contextMenuInteraction(_ interaction: UIContextMenuInteraction,
                              willEndFor configuration: UIContextMenuConfiguration,
                              animator: UIContextMenuInteractionAnimating?) {
    displayingContext = false
    onMenuDismiss()
  }

  private func sourcePreview() -> UITargetedPreview? {
    // Dismissal can follow removal of the trigger from its window.
    guard !hasPreview, window != nil, let source = InteractionPreview.liftTarget(in: self),
          source.window != nil else { return nil }
    return UITargetedPreview(view: source)
  }

  @available(iOS 16.0, *)
  func contextMenuInteraction(_ interaction: UIContextMenuInteraction, configuration: UIContextMenuConfiguration, highlightPreviewForItemWithIdentifier identifier: NSCopying) -> UITargetedPreview? {
    sourcePreview()
  }

  @available(iOS 16.0, *)
  func contextMenuInteraction(_ interaction: UIContextMenuInteraction, configuration: UIContextMenuConfiguration, dismissalPreviewForItemWithIdentifier identifier: NSCopying) -> UITargetedPreview? {
    sourcePreview()
  }

  func contextMenuInteraction(_ interaction: UIContextMenuInteraction, willPerformPreviewActionForMenuWith configuration: UIContextMenuConfiguration, animator: UIContextMenuInteractionCommitAnimating) {
    guard canCommit else { return }
    animator.preferredCommitStyle = .dismiss
    animator.addCompletion { [weak self] in self?.onCommit() }
  }

  override var canBecomeFirstResponder: Bool { mode == "edit" || mode == "command" || super.canBecomeFirstResponder }

  override func canPerformAction(_ action: Selector, withSender sender: Any?) -> Bool {
    if mode == "edit" && action == #selector(copy(_:)) { return selectedText?.isEmpty == false }
    return super.canPerformAction(action, withSender: sender)
  }

  override func copy(_ sender: Any?) {
    if let selectedText { UIPasteboard.general.string = selectedText }
  }

  @objc private func editSelection(_ gesture: UILongPressGestureRecognizer) {
    guard gesture.state == .began else { return }
    becomeFirstResponder()
    edit.presentEditMenu(with: UIEditMenuConfiguration(identifier: nil, sourcePoint: gesture.location(in: self)))
  }

  func editMenuInteraction(_ interaction: UIEditMenuInteraction, menuFor configuration: UIEditMenuConfiguration, suggestedActions: [UIMenuElement]) -> UIMenu? {
    if mode == "command" { return actions() }
    return InteractionPreview.editMenu(suggested: suggestedActions, additional: actions())
  }

  func editMenuInteraction(_ interaction: UIEditMenuInteraction, willDismissMenuFor configuration: UIEditMenuConfiguration, animator: UIEditMenuInteractionAnimating) {
    guard let commandID, commandID == configuration.identifier as? NSString else { return }
    self.commandID = nil
    menuOpen = false
    onMenuDismiss()
  }

  func editMenuInteraction(_ interaction: UIEditMenuInteraction, targetRectFor configuration: UIEditMenuConfiguration) -> CGRect {
    bounds
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      if mode == "context" { context.dismissMenu() }
      if mode == "edit" { edit.dismissMenu() }
      if mode == "command" { dismissCommandMenu() }
    } else if mode == "command" {
      setNeedsLayout()
    }
  }
}
