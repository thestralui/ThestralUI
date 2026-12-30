import Burnt
import UIKit
import XCTest

final class BurntDismissalTests: XCTestCase {
  @MainActor func testTallTopToastFinishesAtTheIndicatorsFixedExitPosition() {
    let bounds = CGRect(x: 0, y: 0, width: 844, height: 390)
    var events: [String] = []
    let drag = BurntToastDrag(id: "tall") { events.append($0) }
    let toast = CGRect(x: 240, y: 17, width: 364, height: 70)
    drag.finish(frame: toast, bounds: bounds)
    drag.finish(frame: toast.offsetBy(dx: 0, dy: -24), bounds: bounds)
    drag.finish(frame: toast, bounds: bounds)
    XCTAssertTrue(events.isEmpty)
    // SPIndicator prepares a top exit at -(safeAreaInsets.top + 50).
    // With no top inset, the last 20 points still intersect the window.
    let exiting = CGRect(x: toast.minX, y: -50, width: toast.width, height: toast.height)
    drag.finish(frame: exiting, bounds: bounds)
    drag.finish(frame: exiting, bounds: bounds)
    XCTAssertEqual(events, ["tall"])
  }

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
