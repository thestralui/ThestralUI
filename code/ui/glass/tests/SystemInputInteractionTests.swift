import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class SystemInputInteractionTests: XCTestCase {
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
