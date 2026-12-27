import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

private final class ShiftedRadioKey: UIKey {
  override var characters: String { "A" }
  override var charactersIgnoringModifiers: String { "a" }
  override var modifierFlags: UIKeyModifierFlags { [.shift] }
  override var keyCode: UIKeyboardHIDUsage { .keyboardA }
}

private final class RadioPress: UIPress {
  var testKey: UIKey?
  override var key: UIKey? { testKey }
}

private final class SwitchTouch: UITouch {
  var point = CGPoint.zero
  override func location(in view: UIView?) -> CGPoint { point }
}

final class SystemInputInteractionTests: XCTestCase {
  @MainActor func testSwitchTracksBothEdgesOfItsHostTarget() throws {
    let input = SystemInputContent(frame: CGRect(x: 0, y: 0, width: 64, height: 44))
    input.apply(["kind": "toggle", "value": false])
    input.layoutIfNeeded()
    let toggle = try XCTUnwrap(input.widget as? UISwitch)
    let tap = try XCTUnwrap(toggle.gestureRecognizers?.first {
      $0 is UITapGestureRecognizer && $0.delegate === toggle
    })
    let touch = SwitchTouch()
    for y in [CGFloat(0), 43] {
      let point = CGPoint(x: input.bounds.midX, y: y)
      XCTAssertTrue(toggle.point(inside: input.convert(point, to: toggle), with: nil))
      touch.point = input.convert(point, to: toggle)
      XCTAssertEqual(tap.delegate?.gestureRecognizer?(tap, shouldReceive: touch), true)
    }
    touch.point = CGPoint(x: toggle.bounds.midX, y: toggle.bounds.midY)
    XCTAssertEqual(tap.delegate?.gestureRecognizer?(tap, shouldReceive: touch), false)
    toggle.isEnabled = false
    touch.point = CGPoint(x: toggle.bounds.midX, y: -1)
    XCTAssertEqual(tap.delegate?.gestureRecognizer?(tap, shouldReceive: touch), false)
    toggle.isEnabled = true
    let outside = CGPoint(x: input.bounds.midX, y: -1)
    XCTAssertFalse(toggle.point(inside: input.convert(outside, to: toggle), with: nil))
  }

  @MainActor func testRadioCellBubblesAShiftedHardwarePressExactlyOnce() throws {
    for indicator in ["radio", "checkmark"] {
      let input = SystemInputContent()
      input.frame = CGRect(x: 0, y: 0, width: 320, height: 100)
      input.apply(["kind": "inline", "inlineIndicator": indicator, "value": "true",
                   "radioKeyEvents": indicator == "checkmark",
                   "options": [["label": "Zone", "value": "true"]]])
      input.layoutIfNeeded()
      let list = try XCTUnwrap(input.widget as? UICollectionView)
      let cell = try XCTUnwrap(list.cellForItem(at: IndexPath(item: 0, section: 0)))
      let press = RadioPress()
      press.testKey = ShiftedRadioKey()
      var events: [[String: Any]] = []
      input.keyDown = { events.append($0) }
      cell.pressesBegan([press], with: nil)
      XCTAssertEqual(events.count, 1)
      let event = try XCTUnwrap(events.first)
      XCTAssertEqual(event["key"] as? String, "A")
      XCTAssertEqual(event["code"] as? String, "KeyA")
      XCTAssertEqual(event["shiftKey"] as? Bool, true)
    }
  }

  @MainActor func testTwoCheckboxTapsAdvanceBeforeRenderAndLateEchoCannotRewind() throws {
    let input = SystemInputContent()
    var events: [[String: Any]] = []
    input.changed = { [weak input] value in
      if let input { events.append(input.changeEvent(value)) }
    }
    var config: [String: Any] = ["kind": "checkbox", "value": "mixed", "checkboxID": "draft",
                                 "stepContext": "first", "checkboxEventCount": 0]
    input.apply(config)
    let button = try XCTUnwrap(input.widget as? UIButton)
    button.sendActions(for: .primaryActionTriggered)
    button.sendActions(for: .primaryActionTriggered)
    config["value"] = "true"
    config["checkboxEventCount"] = 1
    config["stepContext"] = "later"
    input.apply(config)
    button.sendActions(for: .primaryActionTriggered)
    XCTAssertEqual(events.compactMap { $0["value"] as? Bool }, [true, false, true])
    XCTAssertEqual(events.compactMap { $0["previousValue"] as? String }, ["mixed", "true", "false"])
    XCTAssertEqual(events.compactMap { $0["checkboxEventCount"] as? Int }, [1, 2, 3])
    XCTAssertTrue(events.allSatisfy { $0["stepContext"] as? String == "first" })
    config["value"] = "false"
    config["checkboxEventCount"] = 3
    input.apply(config)
    button.sendActions(for: .primaryActionTriggered)
    XCTAssertEqual(events.last?["value"] as? Bool, true)
    XCTAssertEqual(events.last?["stepContext"] as? String, "later")
    XCTAssertEqual(events.last?["checkboxEventCount"] as? Int, 4)
  }

  @MainActor func testInlineRadioAndCheckmarkReturnToInheritedTintAfterClear() throws {
    let input = SystemInputContent()
    input.tintColor = .systemGreen
    input.frame = CGRect(x: 0, y: 0, width: 320, height: 100)
    for indicator in ["radio", "checkmark"] {
      var config: [String: Any] = ["kind": "inline", "inlineIndicator": indicator,
                                   "options": [["label": "Choice", "value": "a"]],
                                   "value": "a", "accentColor": 0xffff0000]
      input.apply(config)
      let list = try XCTUnwrap(input.widget as? UICollectionView)
      input.layoutIfNeeded()
      let cell = try XCTUnwrap(list.cellForItem(at: IndexPath(item: 0, section: 0)))
      XCTAssertEqual(cell.tintColor, UIColor.red)
      config["accentColor"] = nil
      input.apply(config)
      XCTAssertEqual(cell.tintColor, UIColor.systemGreen)
    }
  }

  @MainActor func testOnlyEnabledRadioReceivesHardwareKeysAndTheirModifiers() throws {
    let input = SystemInputContent()
    var config: [String: Any] = ["kind": "inline", "inlineIndicator": "radio",
                                 "options": [["label": "Choice", "value": "true"]]]
    var keys: [[String: Any]] = []
    input.keyDown = { keys.append($0) }
    input.apply(config)
    input.radioKeyDown(UIKeyCommand.inputRightArrow, modifiers: [.shift, .control])
    input.radioKeyDown("\r", modifiers: [])
    config["disabled"] = true
    input.apply(config)
    input.radioKeyDown("\r", modifiers: [])
    XCTAssertEqual(keys.compactMap { $0["key"] as? String }, ["ArrowRight", "Enter"])
    let first = try XCTUnwrap(keys.first)
    XCTAssertEqual(first["code"] as? String, "ArrowRight")
    XCTAssertEqual(first["shiftKey"] as? Bool, true)
    XCTAssertEqual(first["ctrlKey"] as? Bool, true)
    XCTAssertEqual(first["altKey"] as? Bool, false)
    XCTAssertEqual(first["metaKey"] as? Bool, false)
  }
}
