import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

private final class TabUpdate: UIFocusUpdateContext {
  weak var destination: UIView?
  override var nextFocusedView: UIView? { destination }
  override var focusHeading: UIFocusHeading { .next }
}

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
    let tab = TabUpdate()
    tab.destination = editor
    XCTAssertTrue(controller.shouldUpdateFocus(in: tab))
    XCTAssertTrue(editor.becomeFirstResponder())
    tab.destination = background
    XCTAssertFalse(controller.shouldUpdateFocus(in: tab))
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

  @MainActor private func makeWindow() -> (UIWindow, UIViewController) {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 480))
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
