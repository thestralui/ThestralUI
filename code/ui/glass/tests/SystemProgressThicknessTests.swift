import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class SystemProgressThicknessTests: XCTestCase {
  @MainActor func testTrackAndSweepScaleTogetherWithoutResizingTheReaderFrame() {
    let host = SystemProgressContent(frame: CGRect(x: 0, y: 0, width: 144, height: 24))
    host.apply(["value": 0.5])
    host.layoutIfNeeded()
    let original = host.bar.frame
    let reader = host.bar.accessibilityFrameInContainerSpace
    for height in [12.0, 6.0] {
      host.apply(["trackThickness": height, "indeterminate": true])
      host.layoutIfNeeded()
      XCTAssertEqual(host.bar.frame.height, height, accuracy: 0.01)
      XCTAssertEqual(host.segment.frame.height, height, accuracy: 0.01)
      XCTAssertEqual(host.bar.frame.midY, original.midY)
      XCTAssertEqual(host.segment.frame.midY, original.midY)
      XCTAssertEqual(host.bar.accessibilityFrameInContainerSpace, reader)
    }
    host.apply(["value": 0.5])
    host.layoutIfNeeded()
    XCTAssertEqual(host.bar.frame, original)
    XCTAssertEqual(host.segment.transform, .identity)
  }
}
