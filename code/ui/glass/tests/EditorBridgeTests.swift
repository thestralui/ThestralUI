import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class EditorBridgeTests: XCTestCase {
  @MainActor func testEditsRetainBindingAndAStaleEchoUpdatesOnlyDecoration() throws {
    let host = SystemInputContent()
    var config: [String: Any] = ["kind": "text", "stepContext": "one", "value": "", "textEventCount": 0]
    host.apply(config)
    let field = try XCTUnwrap(host.widget as? UITextField)
    var events: [[String: Any]] = []
    host.changed = { [weak host] value in
      if let host { events.append(host.changeEvent(value)) }
    }
    for value in ["a", "ab"] {
      field.text = value
      field.sendActions(for: .editingChanged)
    }
    XCTAssertEqual(events.compactMap { $0["textEventCount"] as? Int }, [1, 2])
    config["value"] = "a"
    config["textEventCount"] = 1
    config["placeholder"] = "Updated"
    host.apply(config)
    XCTAssertEqual(field.text, "ab")
    XCTAssertEqual(field.placeholder, "Updated")
    config["textEventCount"] = 2
    host.apply(config)
    XCTAssertEqual(field.text, "a")
    config["value"] = "second"
    config["stepContext"] = "two"
    config["textEventCount"] = 0
    host.apply(config)
    let replacement = try XCTUnwrap(host.widget as? UITextField)
    XCTAssertEqual(replacement.text, "second")
    field.sendActions(for: .editingChanged)
    XCTAssertEqual(events.count, 2)
    replacement.sendActions(for: .editingChanged)
    XCTAssertEqual(events.compactMap { $0["stepContext"] as? String }, ["one", "one", "two"])
    XCTAssertEqual(events.last?["textEventCount"] as? Int, 1)
  }

  @MainActor func testFocusAndBlurAddressOnlyTheEnabledBoundField() throws {
    let (window, host, field) = try mountedEditor()
    defer { window.isHidden = true }
    var events: [Bool] = []
    host.focusChanged = { binding, focused in
      XCTAssertEqual(binding, "one")
      events.append(focused)
    }
    host.focusEditor("old")
    XCTAssertFalse(field.isFirstResponder)
    host.focusEditor("one")
    XCTAssertTrue(field.isFirstResponder)
    host.blurEditor("old")
    XCTAssertTrue(field.isFirstResponder)
    host.blurEditor("one")
    XCTAssertFalse(field.isFirstResponder)
    host.apply(["kind": "text", "stepContext": "one", "disabled": true])
    host.focusEditor("one")
    XCTAssertFalse(field.isFirstResponder)
    XCTAssertEqual(events, [true, false])
  }

  @MainActor func testSelectionCommandsUseUTF16OffsetsAndPreserveComposition() throws {
    let (window, host, field) = try mountedEditor()
    defer { window.isHidden = true }
    var selections: [[Int]] = []
    host.selectionChanged = { binding, start, end in
      XCTAssertEqual(binding, "one")
      selections.append([start, end])
    }
    host.focusEditor("one")
    host.selectEditor("one", start: 1, end: 3)
    XCTAssertEqual(field.text(in: try XCTUnwrap(field.selectedTextRange)), "🚂")
    XCTAssertEqual(selections.last, [1, 3])
    host.selectEditor("old", start: 0, end: 1)
    XCTAssertEqual(field.text(in: try XCTUnwrap(field.selectedTextRange)), "🚂")
    field.setMarkedText("ni", selectedRange: NSRange(location: 2, length: 0))
    XCTAssertNotNil(field.markedTextRange)
    let composing = field.text
    host.apply(["kind": "text", "stepContext": "one", "textEventCount": 20, "value": "echo"])
    XCTAssertEqual(field.text, composing)
    XCTAssertNotNil(field.markedTextRange)
    field.unmarkText()
  }

  @MainActor private func mountedEditor() throws -> (UIWindow, SystemInputContent, UITextField) {
    let window: UIWindow
    if let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first {
      window = UIWindow(windowScene: scene)
    } else {
      window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 480))
    }
    let controller = UIViewController()
    window.rootViewController = controller
    let host = SystemInputContent(frame: CGRect(x: 0, y: 0, width: 300, height: 48))
    controller.view.addSubview(host)
    host.apply(["kind": "text", "value": "a🚂b", "stepContext": "one"])
    window.makeKeyAndVisible()
    host.layoutIfNeeded()
    return (window, host, try XCTUnwrap(host.widget as? UITextField))
  }
}
