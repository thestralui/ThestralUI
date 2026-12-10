import ExpoModulesCore
import UIKit

public final class ThestralInteractionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralInteraction")
    View(InteractionMenuView.self) {
      Events("onMenuDisplay", "onCommit", "onMenuAction", "onMenuDeferred")
      Prop("mode") { (view, mode: String?) in view.mode = mode }
      Prop("hasPreview") { (view, hasPreview: Bool) in view.hasPreview = hasPreview }
      Prop("canCommit") { (view, canCommit: Bool) in view.canCommit = canCommit }
      Prop("selectedText") { (view, text: String?) in view.selectedText = text }
      Prop("menuItems") { (view, items: [[String: Any]]?) in view.menu.items = items ?? [] }
    }
  }
}

final class InteractionMenuView: ExpoView, UIContextMenuInteractionDelegate, UIEditMenuInteractionDelegate {
  let onMenuDisplay = EventDispatcher()
  let onCommit = EventDispatcher()
  let onMenuAction = EventDispatcher()
  let onMenuDeferred = EventDispatcher()
  let menu = NativeMenu()
  var hasPreview = false
  var canCommit = false
  var selectedText: String?
  var mode: String? {
    didSet {
      guard mode != oldValue else { return }
      if oldValue == "context" { removeInteraction(context) }
      if oldValue == "edit" { removeInteraction(edit); removeGestureRecognizer(hold) }
      if mode == "context" { addInteraction(context) }
      if mode == "edit" { addInteraction(edit); addGestureRecognizer(hold) }
    }
  }
  private lazy var context = UIContextMenuInteraction(delegate: self)
  private lazy var edit = UIEditMenuInteraction(delegate: self)
  private lazy var hold = UILongPressGestureRecognizer(target: self, action: #selector(editSelection(_:)))

  private func actions() -> UIMenu {
    if let id = menu.items.first?["id"] as? String { onMenuDisplay(["id": id]) }
    return menu.makeMenu(onAction: { [weak self] id in self?.onMenuAction(["id": id]) },
                  onDeferred: { [weak self] id, request in self?.onMenuDeferred(["id": id, "request": request]) })
  }

  private func previewController() -> UIViewController? {
    // Snapshot without reparenting the React view. Its layout and row ownership stay intact.
    let source = hasPreview ? subviews.last?.subviews.first : self
    return source.flatMap { InteractionPreview.controller(source: $0, capturesVisibleHierarchy: !hasPreview) }
  }

  func contextMenuInteraction(_ interaction: UIContextMenuInteraction, configurationForMenuAtLocation location: CGPoint) -> UIContextMenuConfiguration? {
    guard !menu.items.isEmpty else { return nil }
    let preview: UIContextMenuContentPreviewProvider? = hasPreview || canCommit ? { [weak self] in self?.previewController() } : nil
    return UIContextMenuConfiguration(identifier: nil, previewProvider: preview) { [weak self] _ in self?.actions() }
  }

  func contextMenuInteraction(_ interaction: UIContextMenuInteraction, willPerformPreviewActionForMenuWith configuration: UIContextMenuConfiguration, animator: UIContextMenuInteractionCommitAnimating) {
    guard canCommit else { return }
    animator.preferredCommitStyle = .dismiss
    animator.addCompletion { [weak self] in self?.onCommit() }
  }

  override var canBecomeFirstResponder: Bool { mode == "edit" || super.canBecomeFirstResponder }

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
    InteractionPreview.editMenu(suggested: suggestedActions, additional: actions())
  }

  func editMenuInteraction(_ interaction: UIEditMenuInteraction, targetRectFor configuration: UIEditMenuConfiguration) -> CGRect {
    bounds
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      if mode == "context" { context.dismissMenu() }
      if mode == "edit" { edit.dismissMenu() }
    }
  }
}
