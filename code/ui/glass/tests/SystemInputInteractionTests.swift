import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class SystemInputInteractionTests: XCTestCase {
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
