import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class SheetEntryAnimationTests: XCTestCase {
  func testHandoffSurvivesDeferredPresentationAndIsConsumedOnce() {
    var entry = SheetEntryAnimation()
    entry.update(open: true, skipNextAnimation: true)
    entry.update(open: true, skipNextAnimation: false)
    XCTAssertFalse(entry.consumeAnimated())
    // Repeated props and a declined dismissal are still the same opening.
    entry.update(open: true, skipNextAnimation: true)
    XCTAssertTrue(entry.consumeAnimated())
    entry.update(open: false, skipNextAnimation: false)
    entry.update(open: true, skipNextAnimation: false)
    XCTAssertTrue(entry.consumeAnimated())
  }

  func testCancelledHandoffDoesNotSuppressANormalOpening() {
    var entry = SheetEntryAnimation()
    entry.update(open: true, skipNextAnimation: true)
    entry.update(open: false, skipNextAnimation: false)
    entry.update(open: true, skipNextAnimation: false)
    XCTAssertTrue(entry.consumeAnimated())
    entry.update(open: false, skipNextAnimation: false)
    entry.update(open: true, skipNextAnimation: true)
    XCTAssertFalse(entry.consumeAnimated())
  }
}
