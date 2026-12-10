import CoreText
import UIKit

@available(iOS 17, *)
private struct UsesSegmentSelectionTint: UITraitDefinition {
  static let defaultValue = false
  static let affectsColorAppearance = true
}

private struct InputOption: Equatable {
  let value: String
  let label: String
  let id: String?

  init?(_ row: [String: Any]) {
    guard let value = row["value"] as? String, let label = row["label"] as? String else { return nil }
    self.value = value
    self.label = label
    id = row["testID"] as? String
  }
}

// UIKit caches its virtual increment and decrement buttons after the first
// inspection. Once disabled, expose only the native stepper and its value.
private final class ValueStepper: UIStepper {
  override var accessibilityElements: [Any]? {
    get { isEnabled ? super.accessibilityElements : [] }
    set { super.accessibilityElements = newValue }
  }
}

// UIColorWell supplies the spoken color and activation. Give its native accessibility
// element the field title even when UIKit installs its default “Color” label.
private final class NamedColorWell: UIColorWell {
  override var accessibilityLabel: String? {
    get { title ?? super.accessibilityLabel }
    set { super.accessibilityLabel = newValue }
  }
}

private final class AccessibleSwitch: UISwitch {
  override func accessibilityActivate() -> Bool {
    guard isEnabled else { return false }
    setOn(!isOn, animated: !UIAccessibility.isReduceMotionEnabled)
    sendActions(for: .valueChanged)
    return true
  }
}

// A single-column wheel has one adjustable value. UIKit's individual row labels
// include offscreen rows, which become separate targets outside the wheel.
private final class ChoiceWheel: UIPickerView {
  override func accessibilityIncrement() { moveSelection(by: 1) }
  override func accessibilityDecrement() { moveSelection(by: -1) }

  private func moveSelection(by offset: Int) {
    guard isUserInteractionEnabled, numberOfComponents == 1 else { return }
    let next = selectedRow(inComponent: 0) + offset
    guard (0..<numberOfRows(inComponent: 0)).contains(next) else { return }
    selectRow(next, inComponent: 0, animated: !UIAccessibility.isReduceMotionEnabled)
    delegate?.pickerView?(self, didSelectRow: next, inComponent: 0)
  }
}

private final class ChoiceWheelValue: UIAccessibilityElement {
  weak var wheel: ChoiceWheel?

  override func accessibilityIncrement() { wheel?.accessibilityIncrement() }
  override func accessibilityDecrement() { wheel?.accessibilityDecrement() }
}

/// Contains the system widget. UIKit owns tracking, accessibility, and any picker it presents.
final class SystemInputContent: UIView, UIPickerViewDataSource, UIPickerViewDelegate,
  UITableViewDataSource, UITableViewDelegate {
  var changed: ((Any) -> Void)?
  var measured: ((CGSize) -> Void)?
  private(set) var widget: UIView?
  private var endCategoryObservation: (() -> Void)?
  private var segmentScroller: UIScrollView?
  private var equalSegments = false
  private var segmentViewportWidth: CGFloat?
  private var segmentEdges: [CGFloat] = []
  private var segmentInkHeight: CGFloat = .zero
  private var stepperValue: UILabel?
  private var normalizedSliderRange: ClosedRange<Double>?
  private var wheelValue: ChoiceWheelValue?
  private var revealSelection = false
  private var typography: ControlTypography?
  private var kind = ""
  private var options: [InputOption] = []
  private var selected: String?
  private var radioIndicators = false
  private var applying = false
  private var lastSize = CGSize.zero
  private var calendarAccent: UIColor?
  var controlAccent: UIColor? {
    didSet {
      tintColor = controlAccent
      (widget as? UISwitch)?.onTintColor = controlAccent
      (widget as? UISlider)?.minimumTrackTintColor = controlAccent
      calendarAccent = controlAccent.map(Self.calendarTint)
      if let picker = widget as? UIDatePicker { updateCalendarTint(picker) }
    }
  }

  func apply(_ config: [String: Any]) {
    guard let newKind = config["kind"] as? String else { return }
    applying = true
    defer { applying = false }
    let nextOptions = (config["options"] as? [[String: Any]] ?? []).compactMap(InputOption.init)
    let rebuilt = newKind != kind
    let choicesChanged = rebuilt || options != nextOptions
    let oldSelection = selected
    let nextRadio = config["inlineIndicator"] as? String == "radio"
    let indicatorChanged = radioIndicators != nextRadio
    radioIndicators = nextRadio
    let nextTypography = ControlTypography(config["typography"] as? [String: Any])
    let typeChanged = typography != nextTypography
    typography = nextTypography
    kind = newKind
    options = nextOptions
    selected = config["value"] as? String
    if rebuilt {
      stepperValue?.removeFromSuperview()
      stepperValue = nil
      widget?.removeFromSuperview()
      segmentScroller?.removeFromSuperview()
      segmentScroller = nil
      widget = makeWidget()
      if let wheel = widget as? ChoiceWheel {
        let value = ChoiceWheelValue(accessibilityContainer: self)
        value.wheel = wheel
        value.isAccessibilityElement = true
        wheelValue = value
        accessibilityElements = [value]
      } else {
        wheelValue = nil
        accessibilityElements = nil
      }
      if let widget {
        if widget is UISegmentedControl {
          let scroller = UIScrollView()
          scroller.showsHorizontalScrollIndicator = false
          scroller.addSubview(widget)
          addSubview(scroller)
          segmentScroller = scroller
        } else {
          addSubview(widget)
        }
        (widget as? UISwitch)?.onTintColor = controlAccent
        (widget as? UISlider)?.minimumTrackTintColor = controlAccent
      }
    }
    guard let widget else { return }
    let hasChoices: Bool
    switch widget {
    case is UIPickerView, is UITableView, is UIButton, is UISegmentedControl:
      hasChoices = !options.isEmpty
    case is UISlider, is UIStepper:
      hasChoices = (config["max"] as? Double ?? 100) > (config["min"] as? Double ?? 0)
    default: hasChoices = true
    }
    let enabled = config["disabled"] as? Bool != true && hasChoices
    let wasEnabled = widget.isUserInteractionEnabled
    widget.isUserInteractionEnabled = enabled
    if !(widget is UIStepper) { (widget as? UIControl)?.isEnabled = enabled }
    let label = config["label"] as? String
    widget.accessibilityLabel = label
    widget.accessibilityIdentifier = config["testID"] as? String
    let direction = config["direction"] as? String
    let semantic: UISemanticContentAttribute = direction == "rtl" ? .forceRightToLeft : direction == "ltr" ? .forceLeftToRight : .unspecified
    if semanticContentAttribute != semantic { revealSelection = true }
    semanticContentAttribute = semantic
    widget.semanticContentAttribute = semanticContentAttribute
    let scheme = config["scheme"] as? String
    overrideUserInterfaceStyle = scheme == "dark" ? .dark : scheme == "light" ? .light : .unspecified
    let index = options.firstIndex { $0.value == selected }
    switch widget {
    case let wheel as UIPickerView:
      if choicesChanged || typeChanged { wheel.reloadAllComponents() }
      if let index, wheel.selectedRow(inComponent: 0) != index { wheel.selectRow(index, inComponent: 0, animated: false) }
      wheel.accessibilityValue = index.map { options[$0].label }
      wheel.alpha = enabled ? 1 : 0.5
      if enabled { wheel.accessibilityTraits.remove(.notEnabled) } else { wheel.accessibilityTraits.insert(.notEnabled) }
      wheelValue?.accessibilityIdentifier = wheel.accessibilityIdentifier
      wheelValue?.accessibilityLabel = label
      wheelValue?.accessibilityValue = wheel.accessibilityValue
      wheelValue?.accessibilityTraits = wheel.accessibilityTraits
    case let table as UITableView:
      if choicesChanged || typeChanged || indicatorChanged || wasEnabled != enabled {
        table.reloadData()
      } else if oldSelection != selected {
        for row in table.indexPathsForVisibleRows ?? [] {
          if let cell = table.cellForRow(at: row) { setSelection(cell, row: row.row) }
        }
      }
    case let button as UIButton:
      if choicesChanged || oldSelection != selected {
        button.menu = UIMenu(options: .singleSelection, children: options.map { option in
          let action = UIAction(title: option.label, state: option.value == selected ? .on : .off) { [weak self, weak button] _ in
            guard let self, let button, self.widget === button,
                  self.options.contains(where: { $0.value == option.value }) else { return }
            self.emit(option.value)
          }
          action.accessibilityIdentifier = option.id
          return action
        })
      }
      let current = index.map { options[$0].label }
      button.configuration?.title = current ?? label
      button.accessibilityValue = current
    case let segments as UISegmentedControl:
      let selectionTint: UIColor? = config["iosSelectionStyle"] as? String == "highContrast" ? .label : nil
      if segments.selectedSegmentTintColor != selectionTint {
        segments.selectedSegmentTintColor = selectionTint
        applyTypography()
      }
      let wantsEqual = config["fullWidth"] as? Bool == true
      if wantsEqual != equalSegments || choicesChanged || typeChanged {
        equalSegments = wantsEqual
        segments.apportionsSegmentWidthsByContent = !wantsEqual
        segmentViewportWidth = nil
      }
      if choicesChanged {
        segments.removeAllSegments()
        for (i, option) in options.enumerated() {
          let action = UIAction(title: option.label) { _ in }
          action.accessibilityIdentifier = option.id
          segments.insertSegment(action: action, at: i, animated: false)
        }
      }
      if choicesChanged || typeChanged || oldSelection != selected { revealSelection = true }
      segments.selectedSegmentIndex = index ?? UISegmentedControl.noSegment
    case let picker as UIDatePicker:
      let mode: UIDatePicker.Mode
      switch config["mode"] as? String {
      case "time": mode = .time
      case "datetime": mode = .dateAndTime
      default: mode = .date
      }
      let style: UIDatePickerStyle
      switch config["presentation"] as? String {
      case "inline": style = .inline
      case "wheels": style = .wheels
      default: style = .compact
      }
      if picker.datePickerMode != mode { picker.datePickerMode = mode }
      if picker.preferredDatePickerStyle != style { picker.preferredDatePickerStyle = style }
      updateCalendarTint(picker)
      let start = date(config["minimumDate"]), end = date(config["maximumDate"])
      if picker.minimumDate != start { picker.minimumDate = start }
      if picker.maximumDate != end { picker.maximumDate = end }
      if let date = date(config["value"]), picker.date != date { picker.setDate(date, animated: false) }
    case let slider as UISlider:
      configureSlider(slider, config: config)
    case let stepper as UIStepper:
      let low = config["min"] as? Double ?? 0
      let high = config["max"] as? Double ?? 100
      let value = config["value"] as? Double ?? low
      if high > low {
        // UIKit requires a strictly ordered range at each individual assignment.
        if low >= stepper.maximumValue { stepper.maximumValue = high }
        stepper.minimumValue = low
        stepper.maximumValue = high
        stepper.stepValue = config["step"] as? Double ?? 1
      } else {
        // UIKit needs distinct limits even for a read-only value. Expand its
        // prior range just enough to hold the value displayed to the user.
        if value < stepper.minimumValue { stepper.minimumValue = value }
        if value > stepper.maximumValue { stepper.maximumValue = value }
      }
      if stepper.value != value { stepper.value = value }
      // At a read-only endpoint UIKit otherwise brightens just one glyph.
      // Both directions share the same disabled appearance and cannot fire.
      stepper.wraps = !enabled
      stepper.alpha = enabled ? 1 : UIColor.tertiaryLabel.resolvedColor(with: traitCollection).cgColor.alpha
      stepper.isEnabled = enabled
      stepper.accessibilityValue = Self.numberText(value)
      if config["showValue"] as? Bool != false {
        let label = stepperValue ?? UILabel()
        if stepperValue == nil {
          label.isAccessibilityElement = false
          addSubview(label)
          stepperValue = label
        }
        label.text = stepper.accessibilityValue
        label.textColor = stepper.isEnabled ? .label : .secondaryLabel
        label.font = typography?.font(for: controlTypographyTraits()) ?? .preferredFont(forTextStyle: .body)
      } else {
        stepperValue?.removeFromSuperview()
        stepperValue = nil
      }
    case let toggle as UISwitch:
      let value = config["value"] as? Bool == true
      if value != toggle.isOn { toggle.setOn(value, animated: false) }
    case let well as UIColorWell:
      well.title = label
      if let color = selected.flatMap(Self.color), well.selectedColor != color { well.selectedColor = color }
    default: break
    }
    if rebuilt || typeChanged { applyTypography() }
    setNeedsLayout()
  }

  override func traitCollectionDidChange(_ previousTraitCollection: UITraitCollection?) {
    super.traitCollectionDidChange(previousTraitCollection)
    if traitCollection.preferredContentSizeCategory != previousTraitCollection?.preferredContentSizeCategory {
      refreshTypography()
    }
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    endCategoryObservation?()
    endCategoryObservation = observeWindowTypography { [weak self] in self?.refreshTypography() }
    refreshTypography()
  }

  private func refreshTypography() {
    applyTypography()
    segmentViewportWidth = nil
    revealSelection = true
    (widget as? UITableView)?.reloadData()
    (widget as? UIPickerView)?.reloadAllComponents()
    setNeedsLayout()
  }

  private func applyTypography() {
    stepperValue?.font = typography?.font(for: controlTypographyTraits()) ?? .preferredFont(forTextStyle: .body)
    if let button = widget as? UIButton {
      button.configuration?.titleTextAttributesTransformer = typography.map { token in
        UIConfigurationTextAttributesTransformer { [weak button] original in
          var attributes = original
          if let button { token.apply(to: &attributes, using: token.font(for: button.controlTypographyTraits())) }
          return attributes
        }
      }
    } else if let segments = widget as? UISegmentedControl {
      let attributes = typography?.attributes(for: controlTypographyTraits())
      for state: UIControl.State in [.normal, .selected, .disabled, .highlighted, [.selected, .highlighted]] {
        var appearance = attributes
        if state.contains(.selected), segments.selectedSegmentTintColor == UIColor.label {
          appearance = attributes ?? [:]
          if #available(iOS 17, *), controlTypographyTraits().preferredContentSizeCategory.isAccessibilityCategory {
            // The expanded accessibility chooser copies the title, but draws
            // its own native selection plate outside the control's hierarchy.
            segments.traitOverrides[UsesSegmentSelectionTint.self] = true
            appearance?[.foregroundColor] = UIColor { traits in
              let color: UIColor = traits[UsesSegmentSelectionTint.self] ? .systemBackground : .label
              return color.resolvedColor(with: traits)
            }
          } else {
            appearance?[.foregroundColor] = UIColor.systemBackground
          }
        }
        segments.setTitleTextAttributes(appearance, for: state)
      }
    }
  }

  private func makeWidget() -> UIView? {
    let control: UIControl
    switch kind {
    case "wheel":
      let wheel = ChoiceWheel()
      // This view handles the physical wheel. Its parent exposes its one adjustable
      // value, without UIKit's second, oversized virtual accessibility column.
      wheel.accessibilityElementsHidden = true
      wheel.isAccessibilityElement = true
      wheel.accessibilityTraits = .adjustable
      wheel.dataSource = self
      wheel.delegate = self
      return wheel
    case "inline":
      let table = UITableView(frame: .zero, style: .plain)
      table.rowHeight = UITableView.automaticDimension
      table.estimatedRowHeight = PlatformLayout.listRowEstimate
      table.contentInsetAdjustmentBehavior = .never
      table.isScrollEnabled = false
      table.dataSource = self
      table.delegate = self
      table.register(UITableViewCell.self, forCellReuseIdentifier: "choice")
      return table
    case "menu":
      let button = UIButton(type: .system)
      var config: UIButton.Configuration = .gray()
      #if compiler(>=6.2)
      if #available(iOS 26.0, *) { config = .glass() }
      #endif
      config.image = UIImage(systemName: "chevron.up.chevron.down")
      config.imagePlacement = .trailing
      config.imagePadding = PlatformLayout.accessoryGap
      config.titleLineBreakMode = .byWordWrapping
      button.configuration = config
      button.titleLabel?.numberOfLines = 0
      button.showsMenuAsPrimaryAction = true
      return button
    case "segments": control = UISegmentedControl(items: [])
    case "date": control = UIDatePicker()
    case "slider": control = UISlider()
    case "stepper": control = ValueStepper()
    case "toggle": control = AccessibleSwitch()
    case "color":
      let well = NamedColorWell()
      well.supportsAlpha = false
      control = well
    default: return nil
    }
    control.addTarget(self, action: #selector(didChange(_:)), for: .valueChanged)
    return control
  }

  private func emit(_ value: Any) {
    if !applying, widget?.isUserInteractionEnabled == true { changed?(value) }
  }

  @objc private func didChange(_ sender: UIControl) {
    guard sender === widget else { return }
    switch sender {
    case let segments as UISegmentedControl where options.indices.contains(segments.selectedSegmentIndex):
      emit(options[segments.selectedSegmentIndex].value)
    case let date as UIDatePicker: emit(date.date.timeIntervalSince1970 * 1000)
    case let slider as UISlider:
      let fraction = Double(slider.value)
      guard let range = normalizedSliderRange else { emit(fraction); return }
      if fraction == 0 { emit(range.lowerBound); return }
      if fraction == 1 { emit(range.upperBound); return }
      // Opposite-sign endpoints can overflow on subtraction even though
      // their weighted average is finite.
      let span = range.upperBound - range.lowerBound
      emit(span.isFinite ? range.lowerBound + span * fraction
        : range.lowerBound * (1 - fraction) + range.upperBound * fraction)
    case let stepper as UIStepper: emit(stepper.value)
    case let toggle as UISwitch: emit(toggle.isOn)
    case let well as UIColorWell:
      if let color = well.selectedColor.flatMap(Self.hex) { emit(color) }
    default: break
    }
  }

  private func configureSlider(_ slider: UISlider, config: [String: Any]) {
    let lower = config["min"] as? Double ?? 0
    let upper = config["max"] as? Double ?? 100
    let current = config["value"] as? Double ?? lower
    guard lower.isFinite, upper.isFinite, current.isFinite, upper >= lower else { return }
    let start = Float(lower), end = Float(upper)
    let span = end - start
    let spacing = Double(max(abs(start), abs(end)).ulp)
    // UIKit stores its track in Float. A large offset can erase an entire
    // range or several authored steps before a finger moves on that track.
    let step = config["step"] as? Double
    let unitTrack = !span.isFinite || !start.isFinite || !end.isFinite ||
      (upper > lower && (start == end || spacing > (step ?? Double(span) * Double(Float.ulpOfOne.squareRoot()))))
    normalizedSliderRange = unitTrack ? lower...upper : nil
    let minimum: Float = unitTrack ? 0 : start
    let maximum: Float = unitTrack ? (lower == upper ? 0 : 1) : end
    if slider.minimumValue != minimum { slider.minimumValue = minimum }
    if slider.maximumValue != maximum { slider.maximumValue = maximum }
    let value: Float
    if !unitTrack { value = Float(current) }
    else if current <= lower { value = minimum }
    else if current >= upper { value = maximum }
    else {
      let distance = upper - lower
      value = Float(distance.isFinite ? (current - lower) / distance
        : (current / 2 - lower / 2) / (upper / 2 - lower / 2))
    }
    if slider.value != value { slider.setValue(value, animated: false) }
    // A zero-length track has a value but no percentage.
    slider.accessibilityValue = lower == upper ? Self.numberText(lower) : nil
  }

  private static func numberText(_ value: Double) -> String {
    let format = FloatingPointFormatStyle<Double>.number.precision(.significantDigits(1...17))
    // Use the ordinary decimal display range of the JavaScript number owner.
    // Outside it, scientific notation also avoids a long series of spoken zeros.
    let magnitude = abs(value)
    return value.formatted(magnitude != 0 && (magnitude < 1e-6 || magnitude >= 1e21)
      ? format.notation(.scientific) : format)
  }

  private func date(_ milliseconds: Any?) -> Date? {
    guard let value = milliseconds as? Double, value.isFinite else { return nil }
    return Date(timeIntervalSince1970: value / 1000)
  }

  private func updateCalendarTint(_ picker: UIDatePicker) {
    let displaysCalendar = picker.datePickerMode != .time && picker.preferredDatePickerStyle != .wheels
    picker.tintColor = displaysCalendar ? calendarAccent : nil
  }

  private static func calendarTint(_ accent: UIColor) -> UIColor {
    guard #available(iOS 26, *) else { return accent }
    return UIColor { traits in
      let color = accent.resolvedColor(with: traits)
      guard traits.userInterfaceStyle == .dark else { return color }
      var red: CGFloat = 0, green: CGFloat = 0, blue: CGFloat = 0, alpha: CGFloat = 0
      guard color.getRed(&red, green: &green, blue: &blue, alpha: &alpha), alpha == 1 else { return color }
      // On a dark calendar the date uses tint for its numeral, while Today uses
      // tint for its solid fill. UIKit supplies dark Today ink above 80% sRGB luma.
      let luma = 0.2126 * red + 0.7152 * green + 0.0722 * blue
      guard luma < 0.8 else { return color }
      let towardWhite = (0.801 - luma) / (1 - luma)
      return UIColor(red: red + (1 - red) * towardWhite,
                     green: green + (1 - green) * towardWhite,
                     blue: blue + (1 - blue) * towardWhite, alpha: alpha)
    }
  }

  private static func color(_ text: String) -> UIColor? {
    guard text.count == 7, text.first == "#", let rgb = UInt32(text.dropFirst(), radix: 16) else { return nil }
    return UIColor(red: CGFloat(rgb >> 16) / 255, green: CGFloat((rgb >> 8) & 255) / 255,
                   blue: CGFloat(rgb & 255) / 255, alpha: 1)
  }

  private static func hex(_ color: UIColor) -> String? {
    guard let space = CGColorSpace(name: CGColorSpace.sRGB),
          let value = color.cgColor.converted(to: space, intent: .relativeColorimetric, options: nil),
          let rgba = value.components, rgba.count >= 3 else { return nil }
    let bytes = rgba.prefix(3).map { Int((min(1, max(0, $0)) * 255).rounded()) }
    return String(format: "#%02x%02x%02x", bytes[0], bytes[1], bytes[2])
  }

  func numberOfComponents(in pickerView: UIPickerView) -> Int { 1 }
  func pickerView(_ pickerView: UIPickerView, numberOfRowsInComponent component: Int) -> Int { options.count }
  func pickerView(_ pickerView: UIPickerView, titleForRow row: Int, forComponent component: Int) -> String? {
    options.indices.contains(row) ? options[row].label : nil
  }

  func pickerView(_ pickerView: UIPickerView, viewForRow row: Int, forComponent component: Int, reusing view: UIView?) -> UIView {
    let label = view as? UILabel ?? UILabel()
    let title = options.indices.contains(row) ? options[row].label : nil
    if let typography, let title {
      // UIPickerView replaces the font in attributedTitleForRow. Its public row-view
      // delegate lets the system wheel keep tracking while the label uses the app's font.
      label.attributedText = NSAttributedString(string: title, attributes: typography.attributes(for: controlTypographyTraits()))
    } else {
      label.text = title
    }
    label.textAlignment = .center
    label.isAccessibilityElement = false
    return label
  }

  func pickerView(_ pickerView: UIPickerView, rowHeightForComponent component: Int) -> CGFloat {
    guard let typography else { return PlatformLayout.minimumHitTarget }
    let font = typography.font(for: controlTypographyTraits())
    return max(PlatformLayout.minimumHitTarget, ceil(max(font.lineHeight, typography.lineHeight * font.pointSize / typography.size)))
  }
  func pickerView(_ pickerView: UIPickerView, didSelectRow row: Int, inComponent component: Int) {
    guard pickerView === widget, options.indices.contains(row), pickerView.isUserInteractionEnabled else { return }
    pickerView.accessibilityValue = options[row].label
    wheelValue?.accessibilityValue = options[row].label
    emit(options[row].value)
  }

  func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { options.count }
  func tableView(_ tableView: UITableView, heightForRowAt path: IndexPath) -> CGFloat {
    guard radioIndicators, let typography, typography.style == .footnote,
          options.indices.contains(path.row) else { return UITableView.automaticDimension }
    let traits = controlTypographyTraits()
    let font = typography.font(for: traits)
    let textWidth = (options[path.row].label as NSString).size(withAttributes: typography.attributes(for: traits)).width
    // The system accessory and its spacing occupy a trailing touch target.
    let available = tableView.bounds.width - tableView.layoutMargins.left - tableView.layoutMargins.right - PlatformLayout.minimumHitTarget
    guard !traits.preferredContentSizeCategory.isAccessibilityCategory,
          font.lineHeight <= PlatformLayout.compactRowLineHeight, textWidth <= available,
          !options[path.row].label.contains("\n") else { return UITableView.automaticDimension }
    return PlatformLayout.minimumHitTarget
  }

  func tableView(_ tableView: UITableView, cellForRowAt path: IndexPath) -> UITableViewCell {
    let cell = tableView.dequeueReusableCell(withIdentifier: "choice", for: path)
    let option = options[path.row]
    var content = cell.defaultContentConfiguration()
    if let typography {
      content.attributedText = NSAttributedString(string: option.label, attributes: typography.attributes(for: controlTypographyTraits()))
      content.textProperties.adjustsFontForContentSizeCategory = false
    } else {
      content.text = option.label
    }
    content.textProperties.numberOfLines = 0
    content.textProperties.color = tableView.isUserInteractionEnabled ? .label : .tertiaryLabel
    cell.contentConfiguration = content
    cell.accessibilityIdentifier = option.id
    cell.accessibilityLabel = option.label
    setSelection(cell, row: path.row)
    return cell
  }

  private func setSelection(_ cell: UITableViewCell, row: Int) {
    let isSelected = options[row].value == selected
    if radioIndicators {
      let image = UIImage(systemName: isSelected ? "largecircle.fill.circle" : "circle",
                          withConfiguration: UIImage.SymbolConfiguration(pointSize: PlatformLayout.listAccessorySymbol, weight: .regular))
      let indicator = cell.accessoryView as? UIImageView ?? UIImageView()
      indicator.image = image
      indicator.sizeToFit()
      indicator.isAccessibilityElement = false
      indicator.tintColor = isSelected ? nil : .secondaryLabel
      cell.accessoryType = .none
      cell.accessoryView = indicator
    } else {
      cell.accessoryView = nil
      cell.accessoryType = isSelected ? .checkmark : .none
    }
    cell.accessibilityTraits = isSelected ? [.button, .selected] : [.button]
    if widget?.isUserInteractionEnabled == false { cell.accessibilityTraits.insert(.notEnabled) }
  }

  func tableView(_ tableView: UITableView, didSelectRowAt path: IndexPath) {
    guard tableView === widget else { return }
    tableView.deselectRow(at: path, animated: true)
    if options.indices.contains(path.row) { emit(options[path.row].value) }
  }

  private struct SegmentInk {
    let width: CGFloat
    let height: CGFloat
    let offset: CGFloat
  }

  // A fallback font can paint below the nominal font's descent. Center its
  // actual glyphs and leave enough room for the native selection's curved ends.
  private func segmentInk(_ segments: UISegmentedControl) -> [SegmentInk?] {
    guard controlTypographyTraits().preferredContentSizeCategory.isAccessibilityCategory,
          let attributes = segments.titleTextAttributes(for: .normal),
          let font = attributes[.font] as? UIFont else { return [] }
    return options.map { option in
      let line = CTLineCreateWithAttributedString(NSAttributedString(string: option.label, attributes: attributes))
      let bounds = CTLineGetBoundsWithOptions(line, .useGlyphPathBounds)
      guard !bounds.isEmpty, bounds.minY < font.descender || bounds.maxY > font.ascender else { return nil }
      let center = CGFloat(CTLineGetTypographicBounds(line, nil, nil, nil)) / 2
      return SegmentInk(width: 2 * max(center - bounds.minX, bounds.maxX - center),
        height: bounds.height, offset: bounds.midY - (font.ascender + font.descender) / 2)
    }
  }

  private func sizeOverflowingSegments(_ segments: UISegmentedControl, to width: CGFloat, ink: [SegmentInk?]) {
    let attributes = segments.titleTextAttributes(for: .normal)
    let nativeMeasure = attributes?[.font] == nil ? UISegmentedControl(items: [""]) : nil
    let minimums = options.map { option in
      if let nativeMeasure {
        nativeMeasure.setTitle(option.label, forSegmentAt: 0)
        return max(PlatformLayout.minimumHitTarget, nativeMeasure.intrinsicContentSize.width)
      }
      let text = (option.label as NSString).size(withAttributes: attributes).width
      return max(PlatformLayout.minimumHitTarget, ceil(text) + PlatformLayout.accessoryGap)
    }
    let spare = max(0, width - minimums.reduce(0, +))
    let overhangs = ink.compactMap { $0 }.count
    let extra = spare / CGFloat(overhangs > 0 ? overhangs : minimums.count)
    var start: CGFloat = .zero
    for (index, minimum) in minimums.enumerated() {
      segmentEdges.append(start)
      let segmentWidth = minimum + (overhangs == 0 || ink[index] != nil ? extra : 0)
      segments.setWidth(segmentWidth, forSegmentAt: index)
      start += segmentWidth
    }
    segmentEdges.append(start)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let widget, bounds.width > 0 else { return }
    let proposed = CGSize(width: bounds.width, height: CGFloat.greatestFiniteMagnitude)
    var size = widget.sizeThatFits(proposed)
    switch widget {
    case let table as UITableView:
      table.frame = bounds
      table.layoutIfNeeded()
      size = table.contentSize
    case let picker as UIDatePicker where picker.datePickerStyle == .inline:
      widget.frame = bounds
      size = picker.systemLayoutSizeFitting(CGSize(width: bounds.width, height: .zero),
                                            withHorizontalFittingPriority: .required,
                                            verticalFittingPriority: .fittingSizeLevel)
    case let segments as UISegmentedControl:
      guard let scroller = segmentScroller else { break }
      scroller.frame = bounds
      if segmentViewportWidth != bounds.width {
        segmentEdges.removeAll(keepingCapacity: true)
        if segments.numberOfSegments > 0 && segments.widthForSegment(at: 0) > 0 {
          for index in 0..<segments.numberOfSegments { segments.setWidth(0, forSegmentAt: index) }
        }
        if equalSegments {
          // Prefer equal segments. UIKit can often fit every title at its full
          // size by giving the longer translations more of the available width.
          segments.apportionsSegmentWidthsByContent = false
          if segments.intrinsicContentSize.width > bounds.width {
            segments.apportionsSegmentWidthsByContent = true
          }
        }
        let ink = segmentInk(segments)
        if !options.isEmpty && segments.intrinsicContentSize.width > bounds.width {
          // Reserve each complete title and its hit area. Keep those widths when
          // scrolling so selection and rotation reveal the actual segment.
          sizeOverflowingSegments(segments, to: bounds.width, ink: ink)
        }
        segmentInkHeight = .zero
        for index in options.indices {
          let shape = ink.isEmpty ? nil : ink[index]
          let offset = CGSize(width: .zero, height: shape?.offset ?? .zero)
          if segments.contentOffsetForSegment(at: index) != offset { segments.setContentOffset(offset, forSegmentAt: index) }
          guard let shape else { continue }
          let explicitWidth = segments.widthForSegment(at: index)
          let width = explicitWidth > 0 ? explicitWidth : bounds.width / CGFloat(options.count)
          // The plate is inset from the segment. For an ink corner distance d
          // from the circular end, the minimum diameter is d + halfHeight²/d.
          let inset = PlatformLayout.segmentSelectionClearance
          let halfHeight = shape.height / 2
          let distance = max(inset, min(halfHeight, (width - shape.width) / 2 - inset))
          let diameter = distance + halfHeight * halfHeight / distance
          let clearance = min(shape.height * 2, diameter)
          segmentInkHeight = max(segmentInkHeight, ceil(clearance + 2 * inset))
        }
        segmentViewportWidth = bounds.width
        revealSelection = true
      }
      let width = max(bounds.width, segmentEdges.last ?? segments.intrinsicContentSize.width)
      let height = typography.map { max(size.height, ceil($0.font(for: controlTypographyTraits()).lineHeight) + PlatformLayout.accessoryGap) } ?? size.height
      segments.frame = CGRect(x: 0, y: 0, width: width, height: max(bounds.height, height, segmentInkHeight))
      scroller.contentSize = segments.frame.size
      if revealSelection {
        let index = segments.selectedSegmentIndex
        let center = segmentEdges.indices.contains(index)
          ? segmentEdges[index] + min(bounds.width, segments.widthForSegment(at: index)) / 2
          : bounds.midX
        let rtl = segments.effectiveUserInterfaceLayoutDirection == .rightToLeft
        let x = min(width - bounds.width, max(0, (rtl ? width - center : center) - bounds.midX))
        scroller.setContentOffset(CGPoint(x: x, y: 0), animated: false)
        revealSelection = false
      }
      size.height = max(height, segmentInkHeight)
    case let stepper as UIStepper where stepperValue != nil:
      guard let label = stepperValue else { break }
      let number = label.intrinsicContentSize
      let gap = PlatformLayout.accessoryGap
      let total = size.width + gap + number.width
      if total <= bounds.width {
        let left = bounds.midX - total / 2
        let rtl = effectiveUserInterfaceLayoutDirection == .rightToLeft
        label.frame = CGRect(x: rtl ? left + size.width + gap : left, y: bounds.midY - number.height / 2, width: number.width, height: number.height)
        stepper.frame = CGRect(x: rtl ? left : left + number.width + gap, y: bounds.midY - size.height / 2, width: size.width, height: size.height)
        size = CGSize(width: total, height: max(size.height, number.height))
      } else {
        let height = number.height + gap + size.height
        let top = max(0, bounds.midY - height / 2)
        label.frame = CGRect(x: 0, y: top, width: bounds.width, height: number.height)
        label.textAlignment = .center
        stepper.frame = CGRect(x: max(0, bounds.midX - size.width / 2), y: top + number.height + gap, width: min(size.width, bounds.width), height: size.height)
        size = CGSize(width: total, height: height)
      }
    case is UISlider:
      widget.frame = bounds
    case is UIPickerView:
      let height = min(bounds.height, size.height)
      widget.frame = CGRect(x: 0, y: (bounds.height - height) / 2, width: bounds.width, height: height)
      wheelValue?.accessibilityFrameInContainerSpace = widget.frame.intersection(bounds)
    case let button as UIButton:
      // Ask for the title's ideal width independently of the last Yoga measurement.
      // A longer selection can grow, while an authored width may still wrap it.
      size = button.sizeThatFits(CGSize(width: CGFloat.greatestFiniteMagnitude, height: CGFloat.greatestFiniteMagnitude))
      let width = min(bounds.width, size.width)
      size.height = button.sizeThatFits(CGSize(width: width, height: proposed.height)).height
      let height = min(bounds.height, max(PlatformLayout.minimumHitTarget, size.height))
      button.frame = CGRect(x: bounds.midX - width / 2, y: bounds.midY - height / 2, width: width, height: height)
    case is UIColorWell:
      let side = min(bounds.height, bounds.width, PlatformLayout.minimumHitTarget)
      widget.frame = CGRect(x: bounds.midX - side / 2, y: bounds.midY - side / 2, width: side, height: side)
    default:
      let width = min(size.width, bounds.width)
      widget.frame = CGRect(x: bounds.midX - width / 2, y: bounds.midY - size.height / 2,
                            width: width, height: size.height)
    }
    let reported = CGSize(width: max(PlatformLayout.minimumHitTarget, ceil(size.width)), height: max(PlatformLayout.minimumHitTarget, ceil(size.height)))
    if reported != lastSize, window != nil {
      lastSize = reported
      measured?(reported)
    }
  }
}
