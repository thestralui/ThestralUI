import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class LayerCommandTests: XCTestCase {
  @MainActor func testModalRejectsOutsideKeyboardFocusAndRestoresThePriorField() async throws {
    let (window, host) = makeWindow()
    defer { window.isHidden = true }
    let background = UITextField(frame: CGRect(x: 0, y: 0, width: 150, height: 44))
    host.view.addSubview(background)
    XCTAssertTrue(background.becomeFirstResponder())

    let scope = CommandScopeView(appContext: nil)
    scope.frame = host.view.bounds
    let editor = UITextField(frame: CGRect(x: 0, y: 100, width: 150, height: 44))
    scope.addSubview(editor)
    host.view.addSubview(scope)
    scope.containsFocus = true
    await afterMount()
    let controller = try XCTUnwrap(host.children.first as? DrawnModalFocusController)
    XCTAssertTrue(controller.view === scope)
    XCTAssertTrue(scope.hasFirstResponder)
    XCTAssertFalse(background.isFirstResponder)
    XCTAssertTrue(controller.permitsFocus(to: editor))
    XCTAssertTrue(editor.becomeFirstResponder())
    XCTAssertFalse(controller.permitsFocus(to: background))
    XCTAssertFalse(controller.permitsFocus(to: nil))
    await afterMount()
    XCTAssertTrue(editor.isFirstResponder)

    // The exit animation keeps the same portal mounted until after close.
    scope.containsFocus = false
    XCTAssertTrue(host.children.isEmpty)
    XCTAssertTrue(scope.superview === host.view)
    XCTAssertTrue(background.isFirstResponder)
    XCTAssertFalse(editor.isFirstResponder)
    scope.containsFocus = true
    await afterMount()
    XCTAssertTrue(scope.hasFirstResponder)
    scope.removeFromSuperview()
    XCTAssertTrue(host.children.isEmpty)
    XCTAssertTrue(background.isFirstResponder)
  }

  @MainActor func testClosingSimultaneouslyMountedModalsRestoresFocusOneLayerAtATime() async {
    let (window, host) = makeWindow()
    defer { window.isHidden = true }
    let background = UITextField(frame: CGRect(x: 0, y: 0, width: 150, height: 44))
    host.view.addSubview(background)
    XCTAssertTrue(background.becomeFirstResponder())
    let lower = CommandScopeView(appContext: nil)
    let upper = CommandScopeView(appContext: nil)
    // Both controllers snapshot the original editor before either can enter.
    for scope in [lower, upper] {
      scope.frame = host.view.bounds
      scope.containsFocus = true
      host.view.addSubview(scope)
    }
    await afterMount()
    XCTAssertTrue(upper.hasFirstResponder)
    XCTAssertFalse(background.isFirstResponder)
    upper.containsFocus = false
    XCTAssertTrue(lower.hasFirstResponder)
    XCTAssertFalse(background.isFirstResponder)
    lower.containsFocus = false
    XCTAssertTrue(background.isFirstResponder)
    XCTAssertTrue(host.children.isEmpty)
  }

  @MainActor func testBareEscapeRoutesOnceToTheFrontmostEnabledScopeWithoutStealingAnEditor() throws {
    let (window, host) = makeWindow()
    defer { window.isHidden = true }
    let editor = UITextField()
    host.view.addSubview(editor)
    XCTAssertTrue(editor.becomeFirstResponder())
    var events: [String] = []
    let dialog = CommandScopeView(appContext: nil)
    let popup = CommandScopeView(appContext: nil)
    for (scope, id) in [(dialog, "dialog"), (popup, "popup")] {
      scope.setCommands([["id": id, "key": "Escape", "title": "Close"]])
      scope.onInvoke.onEventSent = { event in
        if let id = event["value"] as? String { events.append(id) }
      }
      host.view.addSubview(scope)
    }
    let escape = try XCTUnwrap(popup.keyCommands?.first)
    XCTAssertEqual(escape.input, UIKeyCommand.inputEscape)
    XCTAssertTrue(escape.modifierFlags.isEmpty)
    XCTAssertFalse(escape.wantsPriorityOverSystemBehavior)
    let previous = try XCTUnwrap(dialog.keyCommands?.first)
    dialog.invoke(previous)
    XCTAssertTrue(events.isEmpty)
    let forwarded = try XCTUnwrap(host.keyCommands?.first { $0.input == UIKeyCommand.inputEscape })
    _ = host.perform(forwarded.action, with: forwarded)
    XCTAssertEqual(events, ["popup"])
    XCTAssertTrue(editor.isFirstResponder)
    popup.setCommands([["id": "popup", "key": "Escape", "title": "Close", "enabled": false]])
    popup.invoke(escape)
    dialog.invoke(previous)
    XCTAssertEqual(events, ["popup", "dialog"])
    dialog.removeFromSuperview()
    dialog.invoke(previous)
    XCTAssertEqual(events, ["popup", "dialog"])
    XCTAssertFalse(host.keyCommands?.contains { $0.input == UIKeyCommand.inputEscape } == true)
  }

  @MainActor func testFocusedDialogEditorForwardsOnlyBareEscapeToAnOverlaidSibling() throws {
    let (window, host) = makeWindow()
    defer { window.isHidden = true }
    let dialog = CommandScopeView(appContext: nil)
    dialog.frame = host.view.bounds
    dialog.containsFocus = true
    dialog.setCommands([
      ["id": "dialog", "key": "Escape", "title": "Close dialog"],
      ["id": "find", "key": "k", "title": "Find"],
    ])
    let editor = UITextField(frame: CGRect(x: 0, y: 100, width: 150, height: 44))
    dialog.addSubview(editor)
    host.view.addSubview(dialog)
    XCTAssertTrue(editor.becomeFirstResponder())
    let popup = CommandScopeView(appContext: nil)
    popup.setCommands([["id": "popup", "key": "Escape", "title": "Close popup"]])
    host.view.addSubview(popup)
    var events: [String] = []
    for scope in [dialog, popup] {
      scope.onInvoke.onEventSent = { event in
        if let id = event["value"] as? String { events.append(id) }
      }
      let commands = try XCTUnwrap(scope.keyCommands)
      XCTAssertFalse(commands.contains { $0.wantsPriorityOverSystemBehavior })
    }
    let escape = try XCTUnwrap(dialog.keyCommands?.first { $0.input == UIKeyCommand.inputEscape })
    let action = try XCTUnwrap(escape.action)
    XCTAssertTrue(dialog.canPerformAction(action, withSender: escape))
    dialog.invoke(escape)
    XCTAssertTrue(events.isEmpty)
    XCTAssertTrue(UIApplication.shared.sendAction(action, to: nil, from: escape, for: nil))
    XCTAssertEqual(events, ["popup"])
    XCTAssertTrue(editor.isFirstResponder)
    let find = try XCTUnwrap(dialog.keyCommands?.first { $0.input == "k" })
    XCTAssertTrue(UIApplication.shared.sendAction(action, to: nil, from: find, for: nil))
    XCTAssertEqual(events, ["popup", "find"])
    let modified = UIKeyCommand(title: "Close", action: action, input: UIKeyCommand.inputEscape,
                                modifierFlags: .command, propertyList: "dialog")
    XCTAssertFalse(dialog.canPerformAction(action, withSender: modified))
    _ = dialog.perform(action, with: modified)
    XCTAssertEqual(events, ["popup", "find"])
    popup.removeFromSuperview()
    XCTAssertTrue(UIApplication.shared.sendAction(action, to: nil, from: escape, for: nil))
    XCTAssertEqual(events, ["popup", "find", "dialog"])
    dialog.setCommands([])
    XCTAssertFalse(dialog.canPerformAction(action, withSender: escape))
    _ = dialog.perform(action, with: escape)
    XCTAssertEqual(events, ["popup", "find", "dialog"])
    dialog.removeFromSuperview()
    XCTAssertFalse(host.keyCommands?.contains { $0.input == UIKeyCommand.inputEscape } == true)
  }

  @MainActor func testDrawnKeyboardTargetsReportOnlyTheirOwnKeysAndForwardShortcuts() throws {
    let (window, host) = makeWindow()
    defer { window.isHidden = true }
    var events: [[String: Any]] = []
    let tab = UIView(frame: CGRect(x: 0, y: 0, width: 80, height: 44))
    let other = UIView(frame: CGRect(x: 80, y: 0, width: 80, height: 44))
    host.view.addSubview(tab)
    host.view.addSubview(other)
    let target = try XCTUnwrap(KeyboardTarget(host: tab, tag: 42, binding: 7, axis: "horizontal", observe: true) { events.append($0) })
    let next = try XCTUnwrap(KeyboardTarget(host: other, tag: 43, binding: 8, axis: "vertical", observe: false) { events.append($0) })
    XCTAssertNil(KeyboardTarget(host: UITextField(), tag: 1, binding: 1, axis: "both", observe: true) { _ in })
    XCTAssertTrue(tab.hitTest(CGPoint(x: 10, y: 10), with: nil) === tab)
    XCTAssertFalse(target.isAccessibilityElement)
    target.focusTarget()
    XCTAssertTrue(target.isFirstResponder)
    XCTAssertFalse(target.dispatch("k", modifiers: [.command, .shift]))
    XCTAssertEqual(events.first?["focusedTag"] as? Int, 42)
    XCTAssertEqual(events.first?["binding"] as? Int, 7)
    XCTAssertEqual(events.first?["key"] as? String, "k")
    XCTAssertEqual(events.first?["shiftKey"] as? Bool, true)
    XCTAssertEqual(events.first?["metaKey"] as? Bool, true)
    XCTAssertTrue(target.dispatch(UIKeyCommand.inputRightArrow, modifiers: []))
    XCTAssertEqual(events.last?["key"] as? String, "ArrowRight")
    next.focusTarget()
    XCTAssertTrue(next.isFirstResponder)
    XCTAssertFalse(target.dispatch(UIKeyCommand.inputRightArrow, modifiers: []))
    XCTAssertFalse(next.dispatch(UIKeyCommand.inputRightArrow, modifiers: []))
    XCTAssertFalse(next.dispatch(UIKeyCommand.inputUpArrow, modifiers: [.control]))
    XCTAssertTrue(next.dispatch(UIKeyCommand.inputDownArrow, modifiers: []))
    XCTAssertEqual(events.count, 3)
    XCTAssertEqual(events.last?["focusedTag"] as? Int, 43)
    XCTAssertEqual(events.last?["key"] as? String, "ArrowDown")
    next.removeFromSuperview()
    XCTAssertFalse(next.dispatch(UIKeyCommand.inputDownArrow, modifiers: []))
  }

  @MainActor func testFocusedDisclosureReportsHomeEndAndOnlyItsOwnAxis() throws {
    let (window, host) = makeWindow()
    defer { window.isHidden = true }
    let disclosure = SystemDisclosureContent(frame: host.view.bounds)
    disclosure.apply(["label": "Details"])
    host.view.addSubview(disclosure)
    var events: [[String: Any]] = []
    let target = try XCTUnwrap(KeyboardTarget(host: disclosure, tag: 99, binding: 10, axis: "accordion-vertical", observe: false) { events.append($0) })
    target.focusTarget()
    XCTAssertFalse(target.dispatch(UIKeyCommand.inputLeftArrow, modifiers: []))
    XCTAssertFalse(target.dispatch(UIKeyCommand.inputHome, modifiers: [.command]))
    for key in [UIKeyCommand.inputHome, UIKeyCommand.inputEnd, UIKeyCommand.inputDownArrow] {
      XCTAssertTrue(target.dispatch(key, modifiers: []))
    }
    XCTAssertEqual(events.compactMap { $0["key"] as? String }, ["Home", "End", "ArrowDown"])
    XCTAssertTrue(events.allSatisfy { $0["focusedTag"] as? Int == 99 })
  }

  @MainActor private func makeWindow() -> (UIWindow, UIViewController) {
    let window: UIWindow
    if let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first {
      window = UIWindow(windowScene: scene)
    } else {
      window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 480))
    }
    let host = UIViewController()
    window.rootViewController = host
    window.makeKeyAndVisible()
    return (window, host)
  }

  @MainActor private func afterMount() async {
    await withCheckedContinuation { continuation in
      DispatchQueue.main.async { continuation.resume() }
    }
  }
}
