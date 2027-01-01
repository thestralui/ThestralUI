import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class GlassActionBridgeTests: XCTestCase {
  @MainActor func testLabelIdentifierFollowsTheCaptionAcrossFabricUpdates() throws {
    let host = SystemLabelView(appContext: nil)
    host.accessibilityIdentifier = "status"
    host.configure(["text": "Saved", "label": "Trip saved"])
    let caption = try XCTUnwrap(host.subviews.first as? UILabel)
    XCTAssertNil(host.accessibilityIdentifier)
    XCTAssertEqual(caption.accessibilityIdentifier, "status")
    XCTAssertEqual(caption.text, "Saved")
    XCTAssertEqual(caption.accessibilityLabel, "Trip saved")

    host.accessibilityIdentifier = "result"
    host.configure(["text": "Updated"])
    XCTAssertEqual(caption.accessibilityIdentifier, "result")
    XCTAssertEqual(caption.text, "Updated")
    host.accessibilityIdentifier = nil
    XCTAssertNil(caption.accessibilityIdentifier)
  }

  @MainActor func testSelectTriggerSurvivesFabricRoleAndStateWritesInTheButtonsRotor() {
    let trigger = SelectTriggerView(appContext: nil)
    trigger.isAccessibilityElement = true
    trigger.accessibilityLabel = "City"
    trigger.accessibilityValue = "Berlin"
    for traits: UIAccessibilityTraits in [[], .notEnabled, .selected, []] {
      trigger.accessibilityTraits = traits
      XCTAssertEqual(trigger.accessibilityTraits, traits.union(.button))
      XCTAssertTrue(trigger.isAccessibilityElement)
      XCTAssertEqual(trigger.accessibilityLabel, "City")
      XCTAssertEqual(trigger.accessibilityValue, "Berlin")
    }
  }

  @MainActor func testMaterialMasksOnlyTheEffectAndRefitsPhysicalCorners() throws {
    let host = SystemMaterialView(appContext: nil)
    let badge = UIView(frame: CGRect(x: -5, y: -5, width: 10, height: 10))
    host.addSubview(badge)
    host.bounds = CGRect(x: 0, y: 0, width: 80, height: 40)
    host.materialCorners = [20, 0, 10, 0]
    host.layoutIfNeeded()
    let mask = try XCTUnwrap(host.material.layer.mask as? CAShapeLayer)
    let path = try XCTUnwrap(mask.path)
    XCTAssertFalse(path.contains(CGPoint(x: 1, y: 1)))
    XCTAssertTrue(path.contains(CGPoint(x: 79, y: 1)))
    XCTAssertFalse(path.contains(CGPoint(x: 79, y: 39)))
    XCTAssertTrue(path.contains(CGPoint(x: 1, y: 39)))
    XCTAssertNil(host.layer.mask)
    XCTAssertFalse(host.clipsToBounds)
    XCTAssertTrue(host.subviews.last === badge)
    host.bounds.size.height = 8
    host.setNeedsLayout()
    host.layoutIfNeeded()
    XCTAssertEqual(mask.frame, host.material.bounds)
    host.materialCorners = [0, 0, 0, 0]
    host.layoutIfNeeded()
    XCTAssertNil(host.material.layer.mask)
  }

  @MainActor func testCompactAndCircularFacesUseTheEntireRowForHitTesting() {
    let host = GlassButtonView(appContext: nil)
    host.bounds = CGRect(x: 0, y: 0, width: 100, height: 60)
    host.compactHeight = 26
    host.compactWidth = 70
    host.applyConfiguration()
    host.layoutIfNeeded()
    XCTAssertEqual(host.button.frame, CGRect(x: 15, y: 17, width: 70, height: 26))
    XCTAssertTrue(host.hitTest(CGPoint(x: 2, y: 2), with: nil) === host.button)
    host.compactWidth = nil
    host.compactHeight = nil
    host.shape = "circle"
    host.bounds.size = CGSize(width: 44, height: 78)
    host.applyConfiguration()
    host.layoutIfNeeded()
    XCTAssertEqual(host.button.frame, CGRect(x: 0, y: 17, width: 44, height: 44))
    XCTAssertTrue(host.hitTest(CGPoint(x: 8, y: 76), with: nil) === host.button)
  }

  @MainActor func testIconOnlyButtonsUseTheirNameOrARealSymbolWithoutAVariant() {
    let host = GlassButtonView(appContext: nil)
    host.button.accessibilityLabel = "Read"
    host.symbol = "no.such.system.symbol"
    host.applyConfiguration()
    XCTAssertEqual(host.button.configuration?.title, "Read")
    let unnamed = GlassButtonView(appContext: nil)
    unnamed.symbol = host.symbol
    unnamed.applyConfiguration()
    XCTAssertNotNil(unnamed.button.configuration?.image)
  }

  @MainActor func testMenuTriggerKeepsItsConfigurationWhileHighlighting() throws {
    let button = GlassControlButton(type: .system)
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 200, height: 80))
    window.overrideUserInterfaceStyle = .light
    window.addSubview(button)
    window.isHidden = false
    defer { window.isHidden = true }
    if #available(iOS 17.0, *) { button.updateTraitsIfNeeded() }
    XCTAssertEqual(button.traitCollection.userInterfaceStyle, .light)
    var base = button.glassConfiguration(prominent: false, filled: false, filterChip: false,
                                         tint: nil, foreground: .white)
    base.title = "Trip options"
    base.image = UIImage(systemName: "plus")
    let font = UIFont.preferredFont(forTextStyle: .headline)
    base.titleTextAttributesTransformer = .init { attributes in
      var result = attributes
      result.uiKit.font = font
      result.uiKit.foregroundColor = .white
      return result
    }
    button.setGlassConfiguration(base, contrastOnPress: true)
    let installed = try XCTUnwrap(button.configuration)
    let size = button.intrinsicContentSize
    button.isHighlighted = true
    XCTAssertEqual(installed.titleTextAttributesTransformer?(AttributeContainer()).uiKit.foregroundColor, .black)
    XCTAssertEqual(installed.titleTextAttributesTransformer?(AttributeContainer()).uiKit.font, font)
    XCTAssertEqual(installed.imageColorTransformer?(.white), .black)
    XCTAssertEqual(button.intrinsicContentSize, size)
    button.isHighlighted = false
    XCTAssertEqual(installed.titleTextAttributesTransformer?(AttributeContainer()).uiKit.foregroundColor, .white)
    XCTAssertEqual(installed.imageColorTransformer?(.white), .white)
    XCTAssertEqual(button.intrinsicContentSize, size)
  }

  @MainActor func testHighlightKeepsLegibleInkAndRestoresBothColors() throws {
    let host = GlassButtonView(appContext: nil)
    host.title = "Open"
    host.symbol = "plus"
    host.overrideUserInterfaceStyle = .light
    host.foreground = .white
    host.highlightedTint = .white
    host.applyConfiguration()
    let button = host.button
    let idle = try XCTUnwrap(button.configuration)
    button.isHighlighted = true
    let pressed = try XCTUnwrap(button.configuration)
    XCTAssertEqual(pressed.background.backgroundColor, .white)
    XCTAssertEqual(pressed.baseForegroundColor, .black)
    XCTAssertEqual(pressed.titleTextAttributesTransformer?(AttributeContainer()).uiKit.foregroundColor, .black)
    XCTAssertEqual(pressed.imageColorTransformer?(.white), .black)
    button.isHighlighted = false
    XCTAssertEqual(button.configuration?.baseBackgroundColor, idle.baseBackgroundColor)
    XCTAssertEqual(button.configuration?.baseForegroundColor, idle.baseForegroundColor)
    host.foreground = .blue
    host.applyConfiguration()
    button.isHighlighted = true
    XCTAssertEqual(button.configuration?.baseForegroundColor, .blue)
  }

  @MainActor func testPressDelayAndOffsetDoNotExpandTheInitialHitAndDetachCancelsWork() async throws {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 200, height: 80))
    let button = GlassControlButton(type: .system)
    button.frame = CGRect(x: 20, y: 10, width: 50, height: 40)
    window.addSubview(button)
    button.retention = ["left": 8, "right": 2]
    XCTAssertFalse(button.point(inside: CGPoint(x: -4, y: 20), with: nil))
    XCTAssertTrue(button.retainsContact(at: CGPoint(x: -4, y: 20)))
    XCTAssertFalse(button.retainsContact(at: CGPoint(x: 54, y: 20)))
    button.delayPressIn = 20
    button.delayPressOut = 20
    button.isHighlighted = true
    XCTAssertFalse(button.isHighlighted)
    try await Task.sleep(nanoseconds: 60_000_000)
    XCTAssertTrue(button.isHighlighted)
    button.isHighlighted = false
    XCTAssertTrue(button.isHighlighted)
    try await Task.sleep(nanoseconds: 60_000_000)
    XCTAssertFalse(button.isHighlighted)
    button.isHighlighted = true
    button.removeFromSuperview()
    try await Task.sleep(nanoseconds: 60_000_000)
    XCTAssertFalse(button.isHighlighted)
  }

  @MainActor func testVoiceOverFocusTargetsOnlyTheAttachedAccessibleButton() {
    let host = GlassButtonView(appContext: nil)
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 200, height: 100))
    host.button.controlAccessible = true
    XCTAssertNil(host.voiceOverTarget)
    window.addSubview(host)
    XCTAssertTrue(host.voiceOverTarget === host.button)
    host.button.controlAccessible = false
    XCTAssertNil(host.voiceOverTarget)
    host.button.controlAccessible = true
    host.removeFromSuperview()
    XCTAssertNil(host.voiceOverTarget)
  }

  @MainActor func testAccessibleChildTracksFocusStateAndOnlySupportedAdjustments() {
    let button = GlassControlButton(type: .system)
    button.controlFocusable = false
    button.controlAccessible = false
    XCTAssertFalse(button.canBecomeFocused)
    XCTAssertFalse(button.isAccessibilityElement)
    button.controlFocusable = true
    button.controlAccessible = true
    XCTAssertTrue(button.isAccessibilityElement)
    button.setControlValue(["text": "Two"])
    button.controlStatus = ["Partially checked", "Loading"]
    XCTAssertEqual(button.accessibilityValue, "Two, Partially checked, Loading")
    button.controlStatus = []
    XCTAssertEqual(button.accessibilityValue, "Two")
    var events: [String] = []
    button.setControlRole("adjustable")
    XCTAssertFalse(button.accessibilityTraits.contains(.adjustable))
    button.setControlActions([["name": "increment"], ["name": "decrement"]]) { events.append($0) }
    XCTAssertTrue(button.accessibilityTraits.contains(.adjustable))
    button.accessibilityIncrement()
    button.accessibilityDecrement()
    button.isEnabled = false
    button.accessibilityIncrement()
    XCTAssertFalse(button.accessibilityTraits.contains(.adjustable))
    button.isEnabled = true
    button.setControlActions(nil) { _ in XCTFail("Stale action") }
    button.accessibilityDecrement()
    XCTAssertEqual(events, ["increment", "decrement"])
    XCTAssertFalse(button.accessibilityTraits.contains(.adjustable))
  }
}
