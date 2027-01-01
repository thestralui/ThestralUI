import UIKit

@main
struct SystemInputTests {
  @MainActor
  static func main() {
    let host = SystemInputContent()
    let options = [["label":"First","value":"one","testID":"item-one"],
                   ["label":"Second","value":"two","testID":"item-two"]]
    var events: [Any] = []
    func event(line: UInt = #line) -> Any {
      precondition(!events.isEmpty, "Expected a native value event at line \(line)")
      return events.removeLast()
    }
    host.changed = { events.append($0) }
    var choice: [String: Any] = ["options":options, "value":"two", "label":"Seats", "testID":"seat", "direction":"rtl"]

    choice["kind"] = "wheel"
    host.apply(choice)
    let wheel = host.widget as! UIPickerView
    precondition(wheel.numberOfRows(inComponent: 0) == 2 && wheel.selectedRow(inComponent: 0) == 1)
    precondition(wheel.accessibilityLabel == "Seats" && wheel.semanticContentAttribute == .forceRightToLeft)
    wheel.delegate?.pickerView?(wheel, didSelectRow: 0, inComponent: 0)
    precondition(event() as? String == "one")

    precondition(wheel.isAccessibilityElement && wheel.accessibilityTraits.contains(.adjustable))
    precondition(wheel.accessibilityValue == "First")
    wheel.selectRow(0, inComponent: 0, animated: false)
    wheel.accessibilityIncrement()
    precondition(event() as? String == "two" && wheel.accessibilityValue == "Second")
    wheel.accessibilityIncrement()
    precondition(events.isEmpty, "The last option is the upper bound of the wheel")
    wheel.accessibilityDecrement()
    precondition(event() as? String == "one" && wheel.accessibilityValue == "First")
    choice["disabled"] = true
    host.apply(choice)
    wheel.accessibilityDecrement()
    precondition(events.isEmpty && wheel.accessibilityTraits.contains(.notEnabled))
    precondition(!host.isAccessibilityElement && wheel.accessibilityElementsHidden)
    precondition(host.accessibilityElements?.count == 1)
    let value = host.accessibilityElements!.first as! UIAccessibilityElement
    precondition(value.isAccessibilityElement && value.accessibilityLabel == "Seats" && value.accessibilityIdentifier == "seat")
    precondition(value.accessibilityTraits.contains([.adjustable, .notEnabled]))
    value.accessibilityDecrement()
    precondition(events.isEmpty)
    choice["disabled"] = false
    host.apply(choice)
    value.accessibilityDecrement()
    precondition(event() as? String == "one" && value.accessibilityValue == "First, 1 / 2")
    value.accessibilityIncrement()
    precondition(event() as? String == "two" && value.accessibilityValue == "Second, 2 / 2")
    host.bounds = CGRect(x: 0, y: 0, width: 132, height: 172)
    host.layoutSubviews()
    precondition(value.accessibilityFrameInContainerSpace == host.bounds)
    host.bounds = CGRect(x: 0, y: 0, width: 137, height: 132)
    host.layoutSubviews()
    precondition(wheel.frame == host.bounds && value.accessibilityFrameInContainerSpace == wheel.frame)
    precondition(host.hitTest(CGPoint(x: 65, y: 130), with: nil) != nil)
    precondition(host.hitTest(CGPoint(x: 65, y: 140), with: nil) == nil)
    precondition(wheel.selectedRow(inComponent: 0) == 1)
    value.accessibilityDecrement()
    precondition(event() as? String == "one" && value.accessibilityValue == "First, 1 / 2")
    choice["kind"] = "inline"
    host.apply(choice)
    precondition(host.accessibilityElements == nil)
    let inline = host.widget as! UICollectionView
    func cell(_ index: Int) -> UICollectionViewListCell {
      inline.layoutIfNeeded()
      return inline.cellForItem(at: IndexPath(item: index, section: 0)) as! UICollectionViewListCell
    }
    host.frame = CGRect(x: 0, y: 0, width: 224, height: 400)
    host.layoutIfNeeded()
    let second = cell(1)
    precondition(second.accessories.first?.accessoryType == .checkmark && second.accessibilityTraits.contains(.selected))
    precondition(second.accessibilityIdentifier == "item-two")
    inline.delegate?.collectionView?(inline, didSelectItemAt: IndexPath(item: 0, section: 0))
    precondition(event() as? String == "one")

    choice["inlineIndicator"] = "radio"
    host.apply(choice)
    let unselected = cell(0), selected = cell(1)
    precondition(unselected.accessories.first?.accessoryType == .multiselect)
    precondition(selected.accessories.first?.accessoryType == .multiselect)
    precondition(!unselected.isSelected && selected.isSelected)
    precondition(!unselected.accessibilityTraits.contains(.selected) && selected.accessibilityTraits.contains(.selected))
    choice["value"] = "one"
    host.apply(choice)
    precondition(cell(0).isSelected && !cell(1).isSelected)
    precondition(cell(0).accessibilityTraits.contains(.selected) && !cell(1).accessibilityTraits.contains(.selected))
    choice["typography"] = ["family":"system","size":13,"textStyle":"footnote"]
    host.apply(choice)
    let singleLine = cell(0).bounds.height
    precondition(singleLine >= 44, "A compact radio choice must retain a system touch target")
    choice["options"] = [["value":"one","label":String(repeating: "Restaurant reservation ", count: 6)]]
    host.apply(choice)
    precondition(cell(0).bounds.height > singleLine, "A wrapping radio choice must grow to show its text")
    choice["options"] = options
    choice.removeValue(forKey: "typography")
    choice["value"] = "two"
    choice.removeValue(forKey: "inlineIndicator")

    choice["kind"] = "menu"
    host.apply(choice)
    let button = host.widget as! UIButton
    precondition(button.showsMenuAsPrimaryAction)
    let actions = button.menu!.children as! [UIAction]
    precondition(actions.map(\.state) == [.off, .on] && actions[1].accessibilityIdentifier == "item-two")
    button.sendAction(actions[0])
    precondition(event() as? String == "one")

    actions[0].state = .on
    actions[1].state = .off
    host.apply(choice)
    precondition((button.menu!.children as! [UIAction]).map(\.state) == [.off, .on])
    precondition(host.changeEvent("one")["stepContext"] == nil)
    var bound = choice
    bound["stepContext"] = "first"
    host.apply(bound)
    let retained = button.menu!.children[0] as! UIAction
    button.sendAction(retained)
    let queued = host.changeEvent(event())
    bound["stepContext"] = "replacement"
    host.apply(bound)
    button.sendAction(retained)
    precondition(events.isEmpty, "A retained action cannot select the same value in a replacement field")
    precondition(queued["value"] as? String == "one" && queued["stepContext"] as? String == "first")
    button.sendAction(button.menu!.children[0] as! UIAction)
    precondition(host.changeEvent(event())["stepContext"] as? String == "replacement")
    host.apply(choice)

    var wrapped = choice
    wrapped["options"] = [
      ["value": "one", "label": "First", "group": 1],
      ["value": "two", "label": "Second", "group": 1, "groupLabel": "  "]
    ] as [[String: Any]]
    host.apply(wrapped)
    precondition(button.changesSelectionAsPrimaryAction && button.menu!.options.contains(.singleSelection))
    precondition((button.menu!.children as! [UIAction]).map(\.state) == [.off, .on])

    var grouped = choice
    grouped["options"] = [
      ["value": "one", "label": "First", "group": 1.0, "groupLabel": "Recent", "disabled": true],
      ["value": "two", "label": "Second", "group": 2, "groupLabel": "All"],
      ["value": "three", "label": "Third", "group": 2, "groupLabel": "All"]
    ] as [[String: Any]]
    host.frame = CGRect(x: 0, y: 0, width: 160, height: 44)
    host.apply(grouped)
    host.layoutIfNeeded()
    precondition(!button.changesSelectionAsPrimaryAction && !button.menu!.options.contains(.singleSelection))
    let sections = button.menu!.children as! [UIMenu]
    precondition(host.bounds.contains(button.frame))
    precondition(sections.map(\.title) == ["Recent", "All"])
    precondition(sections.allSatisfy { $0.options.contains(.displayInline) })
    let unavailable = sections[0].children[0] as! UIAction
    precondition(unavailable.attributes.contains(.disabled))
    button.sendAction(unavailable)
    precondition(events.isEmpty)
    let available = sections[1].children as! [UIAction]
    precondition(available.map(\.state) == [.on, .off])
    button.sendAction(available[1])
    precondition(event() as? String == "three")
    grouped["value"] = ""
    grouped["placeholder"] = "Choose"
    host.apply(grouped)
    precondition(button.configuration?.title == "Choose" && button.accessibilityLabel == "Seats")
    host.apply(choice)
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
    window.addSubview(host)
    host.frame = CGRect(x: 0, y: 0, width: 78, height: 44)
    var reported = CGSize.zero
    host.measured = { reported = $0 }
    choice["options"] = [["label":"Reservations nearby","value":"two"]]
    host.apply(choice)
    host.layoutIfNeeded()
    precondition(reported.width > host.bounds.width, "A longer selection must grow beyond its previous Yoga width")
    host.frame.size = reported
    host.setNeedsLayout()
    host.layoutIfNeeded()
    let fitted = button.sizeThatFits(CGSize(width: button.bounds.width, height: .greatestFiniteMagnitude))
    precondition(button.bounds.width > 78 && reported.height == ceil(fitted.height))
    precondition(button.changesSelectionAsPrimaryAction)
    choice["options"] = options

    choice["kind"] = "segments"
    host.apply(choice)
    let segments = host.widget as! UISegmentedControl
    host.frame = CGRect(x: 0, y: 0, width: 160, height: 44)
    host.layoutIfNeeded()
    precondition(segments.bounds.width > 0 && segments.frame.minX >= 0 && segments.frame.maxX <= host.bounds.maxX)
    precondition(segments.selectedSegmentIndex == 1 && !segments.apportionsSegmentWidthsByContent)
    choice["fullWidth"] = true
    host.apply(choice)
    precondition(host.widget === segments && !segments.apportionsSegmentWidthsByContent)
    choice.removeValue(forKey: "fullWidth")
    host.apply(choice)
    precondition(!segments.apportionsSegmentWidthsByContent)
    choice["fullWidth"] = false
    host.apply(choice)
    precondition(segments.apportionsSegmentWidthsByContent)
    choice.removeValue(forKey: "fullWidth")
    precondition(segments.actionForSegment(at: 0)?.accessibilityIdentifier == "item-one")
    segments.selectedSegmentIndex = 0
    segments.dispatchValueChanged()
    precondition(event() as? String == "one")
    host.apply(choice)
    precondition(host.widget === segments && segments.selectedSegmentIndex == 1)
    choice["iosSelectionStyle"] = "highContrast"
    host.apply(choice)
    precondition(segments.selectedSegmentTintColor == UIColor.label)
    precondition(segments.titleTextAttributes(for: .selected)?[.foregroundColor] as? UIColor == UIColor.systemBackground)
    precondition(segments.titleTextAttributes(for: .normal)?[.foregroundColor] as? UIColor != UIColor.systemBackground)
    choice.removeValue(forKey: "iosSelectionStyle")
    host.apply(choice)
    precondition(segments.selectedSegmentTintColor == nil)
    precondition(segments.titleTextAttributes(for: .selected)?[.foregroundColor] as? UIColor != UIColor.systemBackground)
    choice["options"] = [options[0]]
    host.apply(choice)
    precondition(segments.numberOfSegments == 1 && segments.selectedSegmentIndex == UISegmentedControl.noSegment)

    let time = 1_795_391_340_000.0
    for (name, mode) in [("time", UIDatePicker.Mode.time), ("date", .date), ("datetime", .dateAndTime)] {
      for (presentation, style) in [("compact", UIDatePickerStyle.compact), ("inline", .inline), ("wheels", .wheels)] {
        host.apply(["kind":"date","mode":name,"presentation":presentation,"value":time,
                    "minimumDate":time - 86_400_000,"maximumDate":time + 86_400_000])
        let picker = host.widget as! UIDatePicker
        precondition(picker.datePickerMode == mode && picker.datePickerStyle == style)
        precondition(picker.minimumDate!.timeIntervalSince1970 == (time - 86_400_000) / 1000)
        precondition(picker.maximumDate!.timeIntervalSince1970 == (time + 86_400_000) / 1000)
        picker.date = Date(timeIntervalSince1970: time / 1000 + 60)
        picker.dispatchValueChanged()
        precondition(event() as? Double == time + 60_000)
      }
    }

    host.apply(["kind":"slider","min":1.0,"max":10.0,"value":3.0])
    let slider = host.widget as! UISlider
    host.frame = CGRect(x: 0, y: 0, width: 160, height: 44)
    host.layoutIfNeeded()
    precondition(slider.bounds.width > 0 && slider.frame.minX >= 0 && slider.frame.maxX <= host.bounds.maxX)
    precondition(slider.value == 3 && slider.minimumValue == 1 && slider.maximumValue == 10 && slider.isContinuous)
    if #available(iOS 26, *) { precondition(slider.sliderStyle == .default) }
    if #available(iOS 26, *), liquidGlassActive {
      host.apply(["kind":"slider","min":1.0,"max":10.0,"value":3.0,"step":1.0])
      precondition(slider.trackConfiguration?.ticks.count == 10 && slider.trackConfiguration?.allowsTickValuesOnly == true)
      host.apply(["kind":"slider","min":1.0,"max":10.0,"value":3.0])
      precondition(slider.trackConfiguration?.ticks.isEmpty == true && slider.trackConfiguration?.allowsTickValuesOnly == false)
    }
    slider.value = 4.5
    slider.dispatchValueChanged()
    precondition(event() as? Double == 4.5)

    var drag: [String: Any] = ["kind": "slider", "min": 0.0, "max": 100.0, "value": 40.0,
                               "stepContext": "first", "sliderID": "volume", "sliderEventCount": 0]
    host.apply(drag)
    slider.dispatch(.touchDown)
    slider.value = 75
    slider.dispatchValueChanged()
    let middle = host.changeEvent(event())
    precondition(middle["sliderID"] as? String == "volume" && middle["sliderEventCount"] as? Int == 1)
    precondition(middle["value"] as? Double == 75)
    drag["sliderEventCount"] = 1.0
    host.apply(drag)
    precondition(slider.value == 75, "Even an acknowledged correction must wait for touch-up")
    slider.value = 100
    slider.dispatch(.touchUpOutside)
    let released = host.changeEvent(event())
    precondition(released["value"] as? Double == 100 && released["sliderEventCount"] as? Int == 2)
    host.apply(drag)
    precondition(slider.value == 100, "An earlier commit cannot undo the release")
    drag["sliderEventCount"] = 2
    host.apply(drag)
    precondition(slider.value == 40, "A controlled owner can reject the final edit")
    // Make 40, 60 and 55 exact binary fractions of this continuous track.
    // UISlider stores the position as a Float fraction of its span.
    drag["max"] = 80.0
    host.apply(drag)
    slider.dispatch(.touchDown)
    slider.value = 60
    slider.dispatchValueChanged()
    let moved = event() as? Double
    precondition(moved == 60, "Expected 60, got \(String(describing: moved)) at slider value \(slider.value)")
    drag["sliderEventCount"] = 3
    drag["value"] = 55.0
    host.apply(drag)
    precondition(slider.value == 60)
    slider.dispatch(.touchUpInside)
    precondition(events.isEmpty && slider.value == 55, "Apply the owner's correction without a duplicate edit")

    host.apply(["kind":"stepper","min":200.0,"max":220.0,"step":2.0,"value":208.0])
    let stepper = host.widget as! UIStepper
    precondition(stepper.minimumValue == 200 && stepper.maximumValue == 220 && stepper.value == 208 && stepper.stepValue == 2)
    precondition(host.subviews.allSatisfy { !($0 is UILabel || $0 is UIStackView) } && stepper.superview === host)
    host.apply(["kind":"stepper","min":200.0,"max":220.0,"step":2.0,"value":208.0,"showValue":true])
    let stack = host.subviews.compactMap { $0 as? UIStackView }.first!
    precondition(stack.arrangedSubviews.count == 2 && stack.arrangedSubviews.last === stepper)
    let count = stack.arrangedSubviews.first as? UILabel
    precondition(count?.text == "208" && count?.isAccessibilityElement == false)
    for disabled in [true, false] {
      host.apply(["kind":"stepper","label":"Guests","value":208.0,"min":200.0,"max":220.0,
                  "showValue":true,"disabled":disabled])
      precondition(stepper.isEnabled == !disabled && stepper.accessibilityLabel == "Guests")
      precondition(stepper.accessibilityTraits.contains(.notEnabled) == disabled)
      precondition(disabled ? stepper.alpha < 1 : stepper.alpha == 1,
                   "Disabled stepper glyphs must dim along with the value")
      precondition(count?.textColor == (disabled ? UIColor.secondaryLabel : UIColor.label))
      precondition(count?.text == "208" && stack.arrangedSubviews.count == 2)
    }
    print("Passed disabled and re-enabled UIStepper, dimmed value and accessibility label checks.")
    host.apply(["kind":"stepper","min":200.0,"max":220.0,"value":208.0,"showValue":false])
    precondition(host.subviews.allSatisfy { !($0 is UILabel || $0 is UIStackView) } && stepper.superview === host)
    stepper.value = 210
    if events.isEmpty { stepper.dispatchValueChanged() }
    precondition(event() as? Double == 210)
    host.apply(["kind":"stepper","min":5.0,"max":5.0,"value":5.0])
    precondition(!stepper.isEnabled && stepper.accessibilityValue == "5")

    host.bounds = CGRect(x: 0, y: 0, width: 100, height: 44)
    host.apply(["kind":"toggle","value":true,"disabled":true])
    host.layoutIfNeeded()
    let toggle = host.widget as! UISwitch
    precondition(toggle.isOn && !toggle.isEnabled && toggle.onImage == nil && toggle.offImage == nil)
    precondition(host.hitTest(CGPoint(x: 2, y: 2), with: nil) !== toggle)
    toggle.dispatchValueChanged()
    precondition(events.isEmpty)
    host.apply(["kind":"toggle","value":true,"disabled":false,"label":"Alerts","testID":"alerts"])
    precondition(toggle.accessibilityLabel == "Alerts" && toggle.accessibilityIdentifier == "alerts")
    host.apply(["kind":"toggle","value":true,"label":"Alerts","accessibilityHint":"Notify before departure"])
    precondition(toggle.accessibilityLabel == "Alerts" && toggle.accessibilityHint == "Notify before departure")
    host.apply(["kind":"toggle","value":true,"label":"Alerts","accessibilityHint":"Alert at boarding"])
    precondition(toggle.accessibilityHint == "Alert at boarding")
    host.apply(["kind":"toggle","value":true,"label":"Alerts","testID":"alerts"])
    precondition(toggle.accessibilityHint == nil && toggle.isOn && events.isEmpty)
    precondition(host.hitTest(CGPoint(x: 2, y: 2), with: nil) === toggle)
    precondition(host.hitTest(CGPoint(x: -2, y: 2), with: nil) == nil)
    var activated: [Bool] = []
    toggle.addAction(UIAction { [weak toggle] _ in
      if let toggle { activated.append(toggle.isOn) }
    }, for: .valueChanged)
    precondition(toggle.accessibilityActivate() && !toggle.isOn && activated == [false])
    precondition(toggle.accessibilityActivate() && toggle.isOn && activated == [false, true])
    toggle.isEnabled = false
    precondition(!toggle.accessibilityActivate() && toggle.isOn && activated == [false, true])
    toggle.isEnabled = true
    toggle.isOn = false
    toggle.dispatchValueChanged()
    precondition(event() as? Bool == false)

    host.apply(["kind":"color", "value":"#8b2177", "label":"Accent"])
    let well = host.widget as! UIColorWell
    precondition(well.title == "Accent" && !well.supportsAlpha)
    well.accessibilityLabel = "Color"
    precondition(well.accessibilityLabel == "Accent")
    host.apply(["kind":"color", "value":"#8b2177", "label":"List color"])
    precondition(host.widget === well && well.accessibilityLabel == "List color")
    well.dispatchValueChanged()
    precondition(event() as? String == "#8b2177")
    well.selectedColor = .white
    well.dispatchValueChanged()
    precondition(event() as? String == "#ffffff")
    precondition(host.subviews.count == 1 && events.isEmpty)

    host.apply(["kind":"text", "value":"Hello", "placeholder":"Title", "label":"Reminder", "autoCorrect":false])
    let field = host.widget as! UITextField
    precondition(field.borderStyle == .roundedRect && field.text == "Hello" && field.placeholder == "Title")
    precondition(field.autocorrectionType == .no && field.accessibilityLabel == "Reminder")
    field.text = "Edited"
    for target in field.allTargets {
      for action in field.actions(forTarget: target, forControlEvent: .editingChanged) ?? [] {
        _ = (target.base as? NSObject)?.perform(NSSelectorFromString(action), with: field)
      }
    }
    precondition(event() as? String == "Edited")

    host.apply(["kind":"text", "value":"Edited", "placeholder":"Title", "label":"Reminder", "inlineLabel":true])
    precondition(host.widget === field && field.borderStyle == .none)
    precondition(field.text == "Edited" && field.placeholder == "Title" && field.accessibilityLabel == "Reminder")
    host.apply(["kind":"text", "type":"search", "value":"Edited", "label":"Find trips"])
    precondition(host.widget === field && field.text == "Edited")
    precondition(field.borderStyle == .none && field.leftViewMode == .always)
    let magnifier = field.leftView as! UIImageView
    precondition(magnifier.image != nil)
    let searchBounds = CGRect(x: 0, y: 0, width: 300, height: 44)
    let icon = field.leftViewRect(forBounds: searchBounds)
    precondition(icon.width >= magnifier.intrinsicContentSize.width + 2 * PlatformLayout.titleHorizontalInset,
                 "The magnifier needs space from both the curved edge and the text")
    precondition(field.accessibilityTraits.contains(.searchField) && field.returnKeyType == .search)
    precondition(field.backgroundColor != nil && field.clearButtonMode == .whileEditing)
    host.apply(["kind":"text", "value":"Read only", "readOnly":true, "keyboardType":"decimal-pad", "textContentType":"password"])
    precondition(host.widget === field && field.borderStyle == .roundedRect)
    precondition(field.leftView == nil && field.clearButtonMode == .never)
    precondition(!field.accessibilityTraits.contains(.searchField) && field.returnKeyType == .done)
    precondition(field.keyboardType == .decimalPad && field.textContentType == .password && field.isEnabled)
    precondition(field.delegate?.textField?(field, shouldChangeCharactersIn: NSRange(location: 0, length: 0), replacementString: "9") == false)
    host.apply(["kind":"progress", "value":0.75])
    precondition((host.widget as? UIProgressView)?.progress == 0.75)
    host.bounds = CGRect(x: 0, y: 0, width: 44, height: 44)
    let referenceHost = UIView(frame: host.frame)
    let referenceCheck = UIButton(type: .system)
    window.addSubview(referenceHost)
    let scale = referenceHost.traitCollection.displayScale
    func pixelOrigin(_ frame: CGRect) -> CGPoint {
      CGPoint(x: (frame.minX * scale).rounded(), y: (frame.minY * scale).rounded())
    }
    referenceHost.addSubview(referenceCheck)
    referenceCheck.translatesAutoresizingMaskIntoConstraints = false
    NSLayoutConstraint.activate([
      referenceCheck.centerXAnchor.constraint(equalTo: referenceHost.centerXAnchor),
      referenceCheck.centerYAnchor.constraint(equalTo: referenceHost.centerYAnchor),
    ])
    for (value, symbol) in [("mixed", "minus.square"), ("false", "square"), ("true", "checkmark.square.fill")] {
      host.apply(["kind":"checkbox", "value":value, "label":"Mark"])
      let checkbox = host.widget as! UIButton
      host.layoutIfNeeded()
      precondition(checkbox.buttonType == .system && !checkbox.isSelected,
                   "The SF Symbol alone represents the checkbox state, without UIKit's selection fill")
      precondition(!checkbox.accessibilityTraits.contains(.selected))
      precondition(checkbox.image(for: .normal) == UIImage(systemName: symbol))
      precondition(checkbox.accessibilityLabel == "Mark" && checkbox.accessibilityValue == value)
      precondition(checkbox.bounds.size == checkbox.sizeThatFits(host.bounds.size))
      referenceCheck.setImage(UIImage(systemName: symbol), for: .normal)
      referenceHost.layoutIfNeeded()
      precondition(scale > 0 && checkbox.frame.size == referenceCheck.frame.size &&
                   pixelOrigin(checkbox.frame) == pixelOrigin(referenceCheck.frame),
                   "Checkbox \(checkbox.frame) differs from UIKit \(referenceCheck.frame)")
      precondition(host.hitTest(CGPoint(x: 1, y: 1), with: nil) === checkbox)
      precondition(host.hitTest(CGPoint(x: -1, y: 1), with: nil) == nil)
      for target in checkbox.allTargets {
        for action in checkbox.actions(forTarget: target, forControlEvent: .primaryActionTriggered) ?? [] {
          _ = (target.base as? NSObject)?.perform(NSSelectorFromString(action), with: checkbox)
        }
      }
      precondition(event() as? Bool == (value != "true"))
    }
    referenceHost.removeFromSuperview()
    host.apply(["kind":"checkbox", "value":"true", "disabled":true])
    precondition(host.hitTest(CGPoint(x: 1, y: 1), with: nil) !== host.widget)
    let limited: [[String: Any]] = [["label":"One","value":"one"], ["label":"Two","value":"two","disabled":true]]
    for kind in ["menu", "inline", "segments"] {
      host.apply(["kind":kind, "value":"one", "options":limited])
      switch host.widget {
      case let button as UIButton:
        precondition((button.menu!.children.last as! UIAction).attributes.contains(.disabled))
      case let list as UICollectionView:
        precondition(list.delegate?.collectionView?(list, shouldSelectItemAt: IndexPath(item: 1, section: 0)) == false)
      case let segments as UISegmentedControl: precondition(!segments.isEnabledForSegment(at: 1))
      default: preconditionFailure("Missing native choice")
      }
    }
    let pager = makeCarouselPageControl()
    precondition(pager.allowsContinuousInteraction && pager.hidesForSinglePage && pager.backgroundStyle == .prominent && pager.currentPageIndicatorTintColor == .label)
    configureCarouselPageControl(pager, compact: true)
    precondition(pager.backgroundStyle == .minimal && pager.allowsContinuousInteraction && pager.pageIndicatorTintColor == nil && pager.currentPageIndicatorTintColor == nil)
    configureCarouselPageControl(pager, compact: nil)
    precondition(pager.backgroundStyle == .prominent && pager.pageIndicatorTintColor == nil)
    configureCarouselPageControl(pager, compact: false)
    precondition(pager.backgroundStyle == .prominent && pager.pageIndicatorTintColor == nil)
    checkAccent()
    if #available(iOS 26, *) { checkCalendarTint() }
    print("Passed wheel, menu, inline choices, nine date configurations, segments, range, stepper, switch, color and page control checks.")
  }

  @MainActor
  private static func checkAccent() {
    let first = UIWindow(frame: CGRect(x: 0, y: 0, width: 400, height: 800))
    let second = UIWindow(frame: first.frame)
    first.tintColor = .orange
    second.tintColor = .systemTeal
    let scope = SystemWindowTintScope()
    let nested = SystemWindowTintScope()
    scope.apply(nil, in: first)
    precondition(first.tintColor == .orange)
    let overlay = UIViewController()
    let action = UIButton(type: .system)
    overlay.view.addSubview(action)
    first.addSubview(overlay.view)
    let host = SystemInputContent()
    first.addSubview(host)
    host.apply(["kind":"toggle","value":true])
    let toggle = host.widget as! UISwitch
    precondition(toggle.onTintColor == nil && host.tintColor == .orange)
    scope.apply(.purple, in: first)
    precondition(action.tintColor == .purple && second.tintColor == .systemTeal)
    host.tintColor = .magenta
    precondition(toggle.onTintColor == nil && host.tintColor == .magenta && action.tintColor == .purple)
    host.apply(["kind":"slider","value":0.5])
    let slider = host.widget as! UISlider
    precondition(slider.tintColor == .magenta && slider.minimumTrackTintColor == nil && slider.thumbTintColor == nil)
    host.tintColor = nil
    precondition(host.tintColor == .purple && slider.minimumTrackTintColor == nil)
    for scheme in ["light", "dark"] {
      host.apply(["kind":"date","presentation":"inline","scheme":scheme,"value":0])
      let date = host.widget as! UIDatePicker
      precondition(date.tintColor == .purple)
      precondition(host.overrideUserInterfaceStyle == (scheme == "dark" ? .dark : .light))
    }
    host.tintColor = .red
    host.apply(["kind":"color","value":"#84a2c0"])
    let well = host.widget as! UIColorWell
    let selection = well.selectedColor
    host.tintColor = .blue
    precondition(selection != nil && well.selectedColor == selection)
    nested.apply(.green, in: first)
    scope.apply(.blue, in: first)
    precondition(first.tintColor == .green)
    nested.apply(nil, in: nil)
    precondition(first.tintColor == .blue)
    scope.apply(.red, in: second)
    precondition(first.tintColor == .orange && second.tintColor == .red)
    second.tintColor = .yellow
    scope.apply(nil, in: nil)
    precondition(second.tintColor == .yellow)
    print("Passed local and window accent inheritance, switching, nested windows, external restoration and color selection.")
  }

  @available(iOS 26, *)
  @MainActor
  private static func checkCalendarTint() {
    let dark = UITraitCollection(userInterfaceStyle: .dark)
    let light = UITraitCollection(userInterfaceStyle: .light)
    let high = UITraitCollection(traitsFrom: [dark, UITraitCollection(accessibilityContrast: .high)])
    let ink = UIColor(red: 107/255, green: 81/255, blue: 1, alpha: 1)
    let mint = UIColor(red: 170/255, green: 250/255, blue: 225/255, alpha: 1)
    let window = UIWindow()
    window.tintColor = .orange
    let host = SystemInputContent()
    window.addSubview(host)
    host.apply(["kind":"date","presentation":"compact","scheme":"dark"])
    let picker = host.widget as! UIDatePicker
    precondition(picker.tintColor == .orange)
    host.tintColor = ink
    for style in ["inline", "compact"] {
      host.apply(["kind":"date","mode":"datetime","presentation":style,"scheme":"dark","direction":"rtl"])
      precondition(host.widget === picker && picker.semanticContentAttribute == .forceRightToLeft)
      precondition(rgb(picker.tintColor, dark) == [107,81,255] && rgb(picker.tintColor, high) == [107,81,255])
      precondition(rgb(host.tintColor, dark) == [107,81,255] && window.tintColor == .orange)
      host.apply(["kind":"date","mode":"date","presentation":style,"scheme":"light","direction":"ltr"])
      precondition(picker.semanticContentAttribute == .forceLeftToRight && rgb(picker.tintColor, light) == [107,81,255])
    }
    host.tintColor = mint
    precondition(rgb(picker.tintColor, dark) == [170,250,225])
    host.tintColor = .red
    precondition(rgb(picker.tintColor, dark) == [255,0,0] && rgb(picker.tintColor, light) == [255,0,0])
    host.apply(["kind":"date","mode":"time","presentation":"inline","scheme":"dark"])
    precondition(rgb(picker.tintColor, dark) == [255,0,0])
    host.apply(["kind":"date","mode":"date","presentation":"wheels","scheme":"dark"])
    precondition(rgb(picker.tintColor, dark) == [255,0,0])
    host.apply(["kind":"date","mode":"date","presentation":"compact","scheme":"dark"])
    host.tintColor = nil
    precondition(picker.tintColor == .orange)
    window.tintColor = mint
    precondition(picker.tintColor == mint)
    print("Passed unmodified calendar tint for inline and compact, both appearances and contrast traits, RTL, time, wheels and restored inheritance.")
  }

  private static func rgb(_ color: UIColor, _ traits: UITraitCollection) -> [Int] {
    var red: CGFloat = 0, green: CGFloat = 0, blue: CGFloat = 0, alpha: CGFloat = 0
    precondition(color.resolvedColor(with: traits).getRed(&red, green: &green, blue: &blue, alpha: &alpha))
    return [red, green, blue].map { Int(($0 * 255).rounded()) }
  }
}


private extension UIControl {
  // The standalone simulator executable has no UIApplication responder chain.
  // Dispatch the actual target/action registered for this UIControl event.
  func dispatchValueChanged() {
    dispatch(.valueChanged)
  }

  func dispatch(_ event: UIControl.Event) {
    for target in allTargets {
      guard let receiver = target.base as? NSObject else { continue }
      for name in actions(forTarget: receiver, forControlEvent: event) ?? [] {
        receiver.perform(NSSelectorFromString(name), with: self)
      }
    }
  }
}
