import ExpoModulesCore
import ObjectiveC
import UIKit

public final class ThestralRichTextModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralRichText")
    View(RichTextView.self) {
      Events("onShortcut")
      Prop("editable") { (view, editable: Bool) in view.editable = editable }
    }
  }
}

final class RichTextView: ExpoView {
  let onShortcut = EventDispatcher()
  lazy var pasteboard = UIPasteboard.general
  var editable = false {
    didSet { if editable != oldValue { UIMenuSystem.main.setNeedsRevalidate() } }
  }
  private weak var editor: UITextView?
  private var originalClass: AnyClass?
  private var originalPasteConfiguration: UIPasteConfiguration?

  override func mountChildComponentView(_ child: UIView, index: Int) {
    super.mountChildComponentView(child, index: index)
    guard let input = findEditor(in: child), let base = object_getClass(input) else { return }
    guard let restricted = Self.pasteSubclass(of: base) else {
      input.isUserInteractionEnabled = false
      return
    }
    editor = input
    originalClass = base
    originalPasteConfiguration = input.pasteConfiguration
    input.pasteConfiguration = UIPasteConfiguration(acceptableTypeIdentifiers: ["public.plain-text"])
    object_setClass(input, restricted)
  }

  override func unmountChildComponentView(_ child: UIView, index: Int) {
    if let editor, let originalClass, editor.isDescendant(of: child) {
      object_setClass(editor, originalClass)
      editor.pasteConfiguration = originalPasteConfiguration
      self.editor = nil
      self.originalClass = nil
      originalPasteConfiguration = nil
    }
    super.unmountChildComponentView(child, index: index)
  }

  private func findEditor(in view: UIView) -> UITextView? {
    if let input = view as? UITextView { return input }
    for child in view.subviews {
      if let input = findEditor(in: child) { return input }
    }
    return nil
  }

  // The editor implements paste: itself, bypassing UITextPasteDelegate and
  // starting image requests before JavaScript can inspect a change. Only the
  // mounted instance adopts this subclass. It adds no storage to the text view.
  private static var pasteClasses: [ObjectIdentifier: AnyClass] = [:]
  private static func pasteSubclass(of base: AnyClass) -> AnyClass? {
    let id = ObjectIdentifier(base)
    if let existing = pasteClasses[id] { return existing }
    let name = "ThestralPlainPaste_\(pasteClasses.count)"
    guard let subclass = objc_allocateClassPair(base, name, 0) else { return nil }
    let paste: @convention(block) (UITextView, AnyObject?) -> Void = { input, _ in
      var parent = input.superview
      while let view = parent, !(view is RichTextView) { parent = view.superview }
      guard let host = parent as? RichTextView, host.editable, input.isEditable,
            let text = host.pasteboard.string, !text.isEmpty else { return }
      input.insertText(text)
    }
    let implementation = imp_implementationWithBlock(paste)
    for action in ["paste:", "pasteAndMatchStyle:"] {
      guard class_addMethod(subclass, NSSelectorFromString(action), implementation, "v@:@") else {
        objc_disposeClassPair(subclass)
        imp_removeBlock(implementation)
        return nil
      }
    }
    objc_registerClassPair(subclass)
    pasteClasses[id] = subclass
    return subclass
  }

  private lazy var shortcuts: [UIKeyCommand] = {
    var actions: [(String, UIKeyModifierFlags, String)] = [
      ("b", .command, "bold"), ("i", .command, "italic"), ("u", .command, "underline"),
      ("k", .command, "link"), ("z", .command, "undo"), ("y", .command, "redo"),
      ("z", [.command, .shift], "redo"), ("x", [.command, .shift], "strike"),
      ("c", [.command, .shift], "code"), ("7", [.command, .shift], "orderedList"),
      ("8", [.command, .shift], "unorderedList"), (".", [.command, .shift], "blockquote"),
    ]
    for level in 1...6 { actions.append(("\(level)", [.command, .alternate], "h\(level)")) }
    return actions.map { input, flags, command in
      let key = UIKeyCommand(title: "", action: #selector(invokeShortcut(_:)),
                             input: input, modifierFlags: flags, propertyList: command)
      key.wantsPriorityOverSystemBehavior = true
      return key
    }
  }()

  override var keyCommands: [UIKeyCommand]? { editable ? shortcuts : nil }

  @objc private func invokeShortcut(_ key: UIKeyCommand) {
    guard editable, editor?.isFirstResponder == true,
          let command = key.propertyList as? String else { return }
    onShortcut(["command": command])
  }
}
