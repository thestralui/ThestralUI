import Burnt
import UIKit
import XCTest

final class BurntDismissalTests: XCTestCase {
  @MainActor func testOnlyAnOffscreenDragFinishesTheMatchingPresentationOnce() {
    let bounds = CGRect(x: 0, y: 0, width: 390, height: 844)
    var events: [String] = []
    let first = BurntToastDrag(id: "first") { events.append($0) }
    let second = BurntToastDrag(id: "second") { events.append($0) }
    let visible = CGRect(x: 20, y: 20, width: 350, height: 48)
    first.finish(frame: visible, bounds: bounds)
    second.finish(frame: visible.offsetBy(dx: 0, dy: -24), bounds: bounds)
    XCTAssertTrue(events.isEmpty)
    first.finish(frame: visible.offsetBy(dx: 0, dy: -100), bounds: bounds)
    first.finish(frame: visible.offsetBy(dx: 0, dy: -100), bounds: bounds)
    XCTAssertEqual(events, ["first"])
    second.finish(frame: visible.offsetBy(dx: 0, dy: 900), bounds: bounds)
    XCTAssertEqual(events, ["first", "second"])
  }
}
