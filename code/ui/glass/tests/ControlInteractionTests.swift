import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

private final class CaptionView: UILabel {
  @objc var nativeId = "station"
}

final class ControlInteractionTests: XCTestCase {
  @MainActor func testSliderDragAndCancelHaveBalancedEventsInValueSpace() throws {
    let input = SystemInputContent()
    var events: [[String: Any]] = []
    input.slide = { events.append($0) }
    input.apply(["kind": "slider", "min": 10.0, "max": 20.0, "value": 11.0, "slideID": "gain"])
    let slider = try XCTUnwrap(input.widget as? UISlider)
    for end: UIControl.Event in [.touchUpInside, .touchUpOutside, .touchCancel] {
      slider.value = 11
      slider.sendActions(for: .touchDown)
      slider.value = 15
      slider.sendActions(for: .valueChanged)
      slider.sendActions(for: end)
      slider.sendActions(for: .touchCancel)
      XCTAssertEqual(events.compactMap { $0["phase"] as? String }, ["start", "move", "end"])
      XCTAssertEqual(events.compactMap { $0["position"] as? Double }, [11, 15, 15])
      XCTAssertTrue(events.allSatisfy { $0["slideID"] as? String == "gain" })
      events.removeAll()
    }
  }

  @MainActor func testCheckmarkAndSpokenValueDoNotAddSelected() throws {
    let input = SystemInputContent()
    input.apply(["kind": "checkbox", "value": "true", "accessibilityValue": "Cochée"])
    let box = try XCTUnwrap(input.widget as? UIButton)
    XCTAssertNotNil(box.currentImage)
    XCTAssertTrue(box.isSelected)
    XCTAssertFalse(box.accessibilityTraits.contains(.selected))
    XCTAssertEqual(box.accessibilityValue, "Cochée")

    // A reused button can carry an explicit selected trait from its host.
    // Keep its visual selection and unrelated traits when rebinding it.
    box.accessibilityTraits.formUnion([.selected, .updatesFrequently])
    XCTAssertTrue(box.accessibilityTraits.contains(.selected))
    input.apply(["kind": "checkbox", "value": "true", "accessibilityValue": "Checked"])
    XCTAssertTrue(input.widget === box)
    XCTAssertTrue(box.isSelected)
    XCTAssertFalse(box.accessibilityTraits.contains(.selected))
    XCTAssertTrue(box.accessibilityTraits.contains(.updatesFrequently))
    XCTAssertEqual(box.accessibilityValue, "Checked")
  }

  @MainActor func testRadioReadsItsExternalCaptionAndGroupPositionWithoutChangingVisibleText() throws {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 360, height: 480))
    let input = SystemInputContent()
    window.addSubview(input)
    let caption = CaptionView()
    caption.text = "Station"
    window.addSubview(caption)
    input.frame = window.bounds
    input.apply(["kind": "inline", "value": "true", "inlineIndicator": "radio",
                 "labelledBy": "station", "accessibilityLabel": "Fallback",
                 "radioGroupID": "stops", "radioCount": 4, "radioIndex": 1,
                 "options": [["label": "", "value": "true"]]])
    let list = try XCTUnwrap(input.widget as? UICollectionView)
    list.frame = input.bounds
    list.layoutIfNeeded()
    let cell = try XCTUnwrap(list.cellForItem(at: IndexPath(item: 0, section: 0)) as? UICollectionViewListCell)
    XCTAssertEqual((cell.contentConfiguration as? UIListContentConfiguration)?.text, "")
    XCTAssertEqual(cell.accessibilityLabel, "Station")
    XCTAssertEqual(cell.accessibilityValue, "2 / 4")
    caption.removeFromSuperview()
    XCTAssertEqual(cell.accessibilityLabel, "Fallback")
  }
}
