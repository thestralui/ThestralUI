import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class SystemProgressThicknessTests: XCTestCase {
  @MainActor func testTrackAndSweepScaleTogetherWithoutResizingTheReaderFrame() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 160))
    let host = SystemProgressContent(frame: CGRect(x: 8, y: 12, width: 144, height: 24))
    window.addSubview(host)
    host.apply(["value": 0.5])
    host.layoutIfNeeded()
    let original = host.bar.frame
    let reader = UIAccessibility.convertToScreenCoordinates(host.bounds, in: host)
    XCTAssertEqual(host.bar.accessibilityFrame, reader)
    for height in [12.0, 6.0] {
      host.apply(["trackThickness": height, "indeterminate": true])
      host.layoutIfNeeded()
      XCTAssertEqual(host.bar.frame.height, height, accuracy: 0.01)
      XCTAssertEqual(host.segment.frame.height, height, accuracy: 0.01)
      XCTAssertEqual(host.bar.frame.midY, original.midY)
      XCTAssertEqual(host.segment.frame.midY, original.midY)
      XCTAssertEqual(host.bar.accessibilityFrame, reader)
    }
    host.apply(["value": 0.5])
    host.layoutIfNeeded()
    XCTAssertEqual(host.bar.frame, original)
    XCTAssertEqual(host.segment.transform, .identity)
  }
}
