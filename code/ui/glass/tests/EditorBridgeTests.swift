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

  @MainActor func testSpecialKeyboardsAndIndependentSpellingOnTheSameResponder() throws {
    let (window, host, field) = try mountedEditor()
    defer { window.isHidden = true }
    host.focusEditor("one")
    let keyboards: [(String, UIKeyboardType)] = [
      ("ascii-capable", .asciiCapable), ("numbers-and-punctuation", .numbersAndPunctuation),
      ("name-phone-pad", .namePhonePad), ("twitter", .twitter), ("web-search", .webSearch),
      ("ascii-capable-number-pad", .asciiCapableNumberPad)
    ]
    for (key, type) in keyboards {
      host.apply(["kind": "text", "stepContext": "one", "keyboardType": key,
                  "autoCorrect": false, "spellCheck": true])
      XCTAssertTrue(field === host.widget && field.isFirstResponder)
      XCTAssertEqual(field.keyboardType, type)
      XCTAssertEqual(field.autocorrectionType, .no)
      XCTAssertEqual(field.spellCheckingType, .yes)
    }
    host.apply(["kind": "text", "stepContext": "one", "autoCorrect": true, "spellCheck": false])
    XCTAssertEqual(field.spellCheckingType, .no)
    host.apply(["kind": "text", "stepContext": "one", "autoCorrect": false])
    XCTAssertEqual(field.spellCheckingType, .default)
  }

  @MainActor func testChangingTheKeyboardReloadsTheActiveInputView() async throws {
    let (window, host, field) = try mountedEditor()
    defer { window.isHidden = true }
    field.inputView = UIView(frame: CGRect(x: 0, y: 0, width: 320, height: 120))
    host.focusEditor("one")
    let replacement = UIView(frame: CGRect(x: 0, y: 0, width: 320, height: 140))
    field.inputView = replacement
    host.apply(["kind": "text", "stepContext": "one", "keyboardType": "number-pad"])
    let shown = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
      MainActor.assumeIsolated { replacement.window != nil }
    }, object: nil)
    await fulfillment(of: [shown], timeout: 3)
    XCTAssertTrue(field.isFirstResponder)
  }

  @MainActor func testWithdrawalBeforeWindowAttachmentCancelsOnlyAutomaticFocus() async throws {
    let (window, host, _) = try mountedEditor()
    defer { window.isHidden = true }
    let pending = SystemInputContent(frame: host.bounds)
    pending.apply(["kind": "text", "stepContext": "pending", "autoFocus": true])
    host.superview?.addSubview(pending)
    let field = try XCTUnwrap(pending.widget as? UITextField)
    pending.apply(["kind": "text", "stepContext": "pending", "autoFocus": false])
    await withCheckedContinuation { continuation in DispatchQueue.main.async { continuation.resume() } }
    XCTAssertFalse(field.isFirstResponder)
    pending.focusEditor("pending")
    XCTAssertTrue(field.isFirstResponder)
  }

  @MainActor func testSelectionOnFocusAlsoWorksForCopyOnlyValues() throws {
    let (window, host, field) = try mountedEditor()
    defer { window.isHidden = true }
    for locked in [true, false] {
      host.apply(["kind": "text", "stepContext": "one", "value": "a🚂b",
                  "selectTextOnFocus": true, "readOnly": locked])
      host.focusEditor("one")
      XCTAssertEqual(field.text(in: try XCTUnwrap(field.selectedTextRange)), "a🚂b")
      host.blurEditor("one")
    }
  }

  @MainActor func testMarkedTextReplaysOnlyTheLatestResetAndReportsUtf16Edits() throws {
    let (window, host, field) = try mountedEditor()
    defer { window.isHidden = true }
    var events: [[String: Any]] = []
    host.editorEvent = { events.append($0) }
    host.focusEditor("one")
    host.selectEditor("one", start: 1, end: 3)
    XCTAssertTrue(host.textField(field, shouldChangeCharactersIn: NSRange(location: 1, length: 2), replacementString: "に"))
    XCTAssertEqual(events.first?["range"] as? [String: Int], ["start": 1, "end": 3])
    XCTAssertEqual(events.first?["data"] as? String, "に")
    XCTAssertEqual(events.first?["type"] as? String, "beforeinput")
    field.setMarkedText("に", selectedRange: NSRange(location: 1, length: 0))
    field.setMarkedText("日本", selectedRange: NSRange(location: 2, length: 0))
    let draft = field.text
    for value in ["first", ""] {
      host.apply(["kind": "text", "stepContext": "one", "value": value, "textEventCount": 10])
      XCTAssertEqual(field.text, draft)
    }
    field.unmarkText()
    XCTAssertEqual(field.text, "")
    XCTAssertTrue(events.allSatisfy { $0["stepContext"] as? String == "one" })
    XCTAssertEqual(events.compactMap { $0["type"] as? String }.filter { $0 != "beforeinput" },
                   ["compositionstart", "compositionupdate", "compositionupdate", "compositionend"])
    XCTAssertEqual(events.last?["data"] as? String, "日本")
  }

  @MainActor func testEditorAdoptsScaledBodyAndCustomFontsAndRemeasures() throws {
    let (window, host, field) = try mountedEditor()
    defer { window.isHidden = true }
    XCTAssertTrue(field.adjustsFontForContentSizeCategory)
    XCTAssertEqual(field.font?.pointSize, UIFont.preferredFont(forTextStyle: .body, compatibleWith: window.traitCollection).pointSize)
    let original = try XCTUnwrap(field.font).pointSize
    var measured: CGSize?
    host.measured = { measured = $0 }
    host.apply(["kind": "text", "stepContext": "one", "value": "abc",
                "typography": ["family": "system", "size": 40, "textStyle": "body"]])
    host.layoutIfNeeded()
    XCTAssertGreaterThan(try XCTUnwrap(field.font).pointSize, original)
    XCTAssertGreaterThan(try XCTUnwrap(measured).height, 36)
  }

  @MainActor func testResponderAndHostUseTheSceneIdentifierAndScreenOrigin() throws {
    let (window, host, _) = try mountedEditor()
    defer { window.isHidden = true }
    host.focusEditor("one")
    let scene = try XCTUnwrap(window.windowScene)
    let owner = try XCTUnwrap(UIWindow.keyboardOwner())
    XCTAssertEqual(owner.windowScene?.session.persistentIdentifier, scene.session.persistentIdentifier)
    let metrics = try XCTUnwrap(host.window?.keyboardWindowMetrics)
    XCTAssertEqual(metrics["windowID"] as? String, scene.session.persistentIdentifier)
    let origin = window.convert(window.bounds.origin, to: scene.screen.coordinateSpace)
    XCTAssertEqual(metrics["x"] as? CGFloat, origin.x)
    XCTAssertEqual(metrics["y"] as? CGFloat, origin.y)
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
