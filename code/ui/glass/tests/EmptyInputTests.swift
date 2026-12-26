import UIKit

@main
struct EmptyInputTests {
  @MainActor static func main() {
    let host = SystemInputContent()
    let options = [["value": "one", "label": "First"], ["value": "two", "label": "Second"]]
    var events: [Any] = []
    host.changed = { events.append($0) }
    var failures = 0
    func verify(_ value: Bool, _ message: String) {
      if !value { failures += 1; print("FAIL", message) }
    }
    func change(_ control: UIControl) {
      for target in control.allTargets {
        for action in control.actions(forTarget: target, forControlEvent: .valueChanged) ?? [] {
          _ = (target.base as? NSObject)?.perform(NSSelectorFromString(action), with: control)
        }
      }
    }
    for kind in ["menu", "segments", "wheel", "inline"] {
      func configure(_ choices: [[String: String]]) {
        host.apply(["kind": kind, "value": "two", "options": choices, "label": "Category"])
      }
      configure(options)
      let widget = host.widget!
      verify(widget.isUserInteractionEnabled, "\(kind) should accept populated input")
      configure([])
      verify(!widget.isUserInteractionEnabled, "empty \(kind) must be unavailable")
      if let control = widget as? UIControl {
        verify(!control.isEnabled, "empty \(kind) must be a disabled UIKit control")
      }
      if let button = widget as? UIButton {
        verify(button.menu == nil && !button.changesSelectionAsPrimaryAction,
          "an empty picker must clear its menu and automatic selection")
        configure([options[0]])
        verify(button.isEnabled && button.menu?.children.count == 1 && !button.changesSelectionAsPrimaryAction,
          "a picker with a missing value must allow choices without selecting the first one")
        verify(button.configuration?.title == "Category" && button.accessibilityValue == nil,
          "a missing value must leave the picker label in place")
      }
      if let wheel = widget as? UIPickerView {
        let value = host.accessibilityElements!.first as! UIAccessibilityElement
        verify(value.accessibilityTraits.contains(.notEnabled), "empty VoiceOver wheel announced as enabled")
        value.accessibilityIncrement()
        verify(events.isEmpty && wheel.numberOfRows(inComponent: 0) == 0, "empty wheel emitted a selection")
      }
      configure(options)
      verify(widget.isUserInteractionEnabled, "\(kind) did not recover after data loaded")
      if let button = widget as? UIButton {
        let actions = button.menu?.children.compactMap { $0 as? UIAction }
        verify(button.changesSelectionAsPrimaryAction && actions?.map(\.state) == [.off, .on],
          "a restored menu must resume automatic selection at the controlled value")
      }
      if let control = widget as? UIControl { verify(control.isEnabled, "\(kind) stayed disabled after loading") }
      if let value = host.accessibilityElements?.first as? UIAccessibilityElement, kind == "wheel" {
        verify(!value.accessibilityTraits.contains(.notEnabled), "loaded wheel still announces disabled")
        value.accessibilityDecrement()
        verify(events.last as? String == "one", "loaded wheel cannot change its selection")
        events.removeAll()
      }
    }
    let periods: [[String: Any]] = [
      ["value": "early", "label": "Dawn", "disabled": true],
      ["value": "am", "label": "Morning"],
      ["value": "noon", "label": "Midday", "disabled": true],
      ["value": "pm", "label": "Afternoon", "disabled": true],
      ["value": "eve", "label": "Evening"],
      ["value": "late", "label": "Night", "disabled": true]
    ]
    for customFont in [false, true] {
      var config: [String: Any] = ["kind": "wheel", "options": periods, "value": "am"]
      if customFont { config["typography"] = ["family": "system", "size": 17, "textStyle": "body"] }
      host.apply(config)
      let wheel = host.widget as! UIPickerView
      let value = host.accessibilityElements!.first as! UIAccessibilityElement
      value.accessibilityIncrement()
      verify(events as? [String] == ["eve"] && wheel.selectedRow(inComponent: 0) == 4 &&
        value.accessibilityValue == "Evening, \(5.formatted()) / \(6.formatted())",
        "VoiceOver increment must skip unavailable times and announce the new position")
      config["value"] = "eve"
      host.apply(config)
      events.removeAll()
      value.accessibilityIncrement()
      verify(events.isEmpty && wheel.selectedRow(inComponent: 0) == 4,
        "VoiceOver must stop at the last available time")
      value.accessibilityDecrement()
      verify(events as? [String] == ["am"] && wheel.selectedRow(inComponent: 0) == 1 &&
        value.accessibilityValue == "Morning, \(2.formatted()) / \(6.formatted())",
        "VoiceOver decrement must skip unavailable times and announce the new position")
      config["value"] = "am"
      host.apply(config)
      events.removeAll()
      value.accessibilityDecrement()
      verify(events.isEmpty && wheel.selectedRow(inComponent: 0) == 1,
        "VoiceOver must stop at the first available time")
    }
    host.apply(["kind": "stepper", "min": 0.0, "max": 100.0, "value": 99.0])
    let stepper = host.widget as! UIStepper
    host.apply(["kind": "stepper", "min": 150.0, "max": 150.0, "value": 150.0,
                "label": "Guests", "testID": "guests"])
    change(stepper)
    verify(!stepper.isEnabled && stepper.value == 150 && events.isEmpty, "fixed-range stepper retained or sent its previous value")
    verify(stepper.accessibilityLabel == "Guests" && stepper.accessibilityValue == 150.formatted() &&
      stepper.accessibilityIdentifier == "guests" && stepper.isAccessibilityElement &&
      stepper.accessibilityTraits.contains(.notEnabled) && !stepper.wraps && stepper.alpha == 1,
      "unavailable stepper must expose its named value once, without adjustable child actions")
    events.removeAll()
    host.apply(["kind": "stepper", "min": -8.0, "max": -8.0, "value": -8.0])
    verify(stepper.value == -8, "fixed value below the previous range was lost")
    host.apply(["kind": "stepper", "min": -8.0, "max": 8.0, "value": 2.0])
    verify(stepper.isEnabled && !stepper.wraps && stepper.alpha == 1,
      "enabled stepper lost its native actions after a fixed range")
    stepper.value = 3
    change(stepper)
    verify(stepper.isEnabled && events.last as? Double == 3, "stepper failed to resume")
    events.removeAll()
    host.apply(["kind": "slider", "min": 2.0, "max": 2.0, "value": 2.0])
    let slider = host.widget as! UISlider
    change(slider)
    verify(!slider.isEnabled && events.isEmpty, "fixed-range slider accepted an edit")
    verify(slider.accessibilityValue == 2.formatted(), "fixed slider must announce its only value")
    let tiny = 1e-12
    for kind in ["stepper", "slider"] {
      host.apply(["kind": kind, "min": tiny, "max": tiny, "value": tiny])
      let spoken = host.widget?.accessibilityValue
      let expected = tiny.formatted(.number.notation(.scientific).precision(.significantDigits(1...17)))
      verify(spoken == expected, "fixed \(kind) rounded its only nonzero value to zero")
    }
    let restoredSlider = host.widget as! UISlider
    host.apply(["kind": "slider", "min": 0.0, "max": 100.0, "value": 25.0])
    let stock = UISlider()
    stock.value = 0.25
    verify(restoredSlider.accessibilityValue == stock.accessibilityValue,
      "adjustable slider failed to resume native percentage announcements")
    events.removeAll()
    host.apply(["kind": "toggle", "value": true])
    change(stepper)
    verify(events.isEmpty, "a removed stepper sent a value to a different control")
    host.apply(["kind": "wheel", "options": options, "value": "one"])
    let removedWheel = host.widget as! UIPickerView
    host.apply(["kind": "inline", "options": options, "value": "one"])
    let removedList = host.widget as! UICollectionView
    host.apply(["kind": "segments", "options": options, "value": "one"])
    removedWheel.delegate?.pickerView?(removedWheel, didSelectRow: 1, inComponent: 0)
    removedList.delegate?.collectionView?(removedList, didSelectItemAt: IndexPath(item: 1, section: 0))
    verify(events.isEmpty, "a detached picker changed the replacement selection")
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
    let amount = SystemInputContent(frame: CGRect(x: 0, y: 0, width: 160, height: 44))
    window.addSubview(amount)
    var reported = amount.bounds.size
    amount.measured = { reported = $0 }
    for category in [UIContentSizeCategory.large, .accessibilityExtraExtraExtraLarge, .large] {
      window.traitOverrides.preferredContentSizeCategory = category
      window.updateTraitsIfNeeded()
      amount.apply(["kind": "stepper", "showValue": true, "min": 0.0, "max": 9_999_999.0,
                    "value": 1_234_567.0, "step": 1.0])
      for width: CGFloat in [160, 370, 160] {
        amount.frame.size.width = width
        amount.layoutIfNeeded()
        amount.frame.size.height = reported.height
        amount.layoutIfNeeded()
        let stepper = amount.widget as! UIStepper
        let stack = stepper.superview as! UIStackView
        let label = stack.arrangedSubviews[0] as! UILabel
        let number = label.convert(label.bounds, to: amount)
        let buttons = stepper.convert(stepper.bounds, to: amount)
        let slot = amount.bounds.insetBy(dx: -0.5, dy: -0.5)
        verify(slot.contains(number) && slot.contains(buttons) && !buttons.intersects(number),
          "The stepper value and buttons must fit their \(width) pt card at \(category.rawValue)")
        verify(label.text == stepper.accessibilityValue && stepper.value == 1_234_567 &&
          (label.intrinsicContentSize.width <= number.width + 0.5 || label.adjustsFontSizeToFitWidth ||
           label.numberOfLines != 1), "Fitting the stepper must preserve its complete number")
      }
    }
    print("Empty choices, recovery, fixed ranges and detached-control event failures", failures)
    if failures > 0 { exit(EXIT_FAILURE) }
  }
}
