import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class SystemSliderConfigurationTests: XCTestCase {
  @MainActor func testSizingAndTintsResetOnTheExistingSlider() throws {
    let host = SystemInputContent(frame: CGRect(x: 0, y: 0, width: 320, height: 44))
    let base: [String: Any] = ["kind": "slider", "value": 50.0]
    host.apply(base)
    host.layoutIfNeeded()
    let slider = try XCTUnwrap(host.widget as? UISlider)
    let originalTrack = slider.trackRect(forBounds: slider.bounds)
    let originalThumb = slider.thumbImage(for: .normal)
    let minimum = slider.minimumTrackTintColor
    let maximum = slider.maximumTrackTintColor
    host.apply(["kind": "slider", "value": 50.0, "thumbSize": 30.0, "trackHeight": 7.0,
                "sliderThumbTint": 0xff00ff00, "sliderActiveTint": 0xffff0000,
                "sliderTrackTint": 0xff0000ff])
    host.layoutIfNeeded()
    XCTAssertEqual(slider.trackRect(forBounds: slider.bounds).height, 7)
    XCTAssertEqual(slider.thumbImage(for: .normal)?.size, CGSize(width: 30, height: 30))
    XCTAssertEqual(slider.minimumTrackTintColor, UIColor.red)
    XCTAssertEqual(slider.maximumTrackTintColor, UIColor.blue)
    host.apply(base)
    host.layoutIfNeeded()
    XCTAssertTrue(host.widget === slider)
    XCTAssertEqual(slider.trackRect(forBounds: slider.bounds), originalTrack)
    XCTAssertEqual(slider.thumbImage(for: .normal), originalThumb)
    XCTAssertEqual(slider.minimumTrackTintColor, minimum)
    XCTAssertEqual(slider.maximumTrackTintColor, maximum)
  }

  @MainActor func testVoiceOverReadsTheCurrentThumbAndLateMountedCaption() throws {
    final class Caption: UILabel {
      @objc var nativeId = "temperature"
    }
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 100))
    let host = SystemInputContent(frame: window.bounds)
    window.addSubview(host)
    host.apply(["kind": "slider", "value": 5.0, "max": 10.0, "label": "Fallback",
                "thumbs": [["valueText": "Medium", "hint": "Adjust heat", "labelledBy": "temperature"]]])
    let slider = try XCTUnwrap(host.widget as? UISlider)
    XCTAssertEqual(slider.accessibilityLabel, "Fallback")
    let caption = Caption()
    caption.text = "Temperature"
    window.addSubview(caption)
    XCTAssertEqual(slider.accessibilityLabel, "Temperature")
    XCTAssertEqual(slider.accessibilityHint, "Adjust heat")
    XCTAssertEqual(slider.accessibilityValue, "Medium")
    XCTAssertEqual(slider.maximumValue, 10)
    slider.value = 7
    XCTAssertNotEqual(slider.accessibilityValue, "Medium")
    host.apply(["kind": "slider", "value": 7.0, "label": "Volume"])
    XCTAssertEqual(slider.accessibilityLabel, "Volume")
    XCTAssertNil(slider.accessibilityHint)
    XCTAssertNotEqual(slider.accessibilityValue, "Medium")
  }
}
