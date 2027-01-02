import UIKit

// React Native processColor packs static colors as ARGB on both platforms.
func inputColor(_ value: Any?) -> UIColor? {
  guard let color = (value as? NSNumber)?.uint32Value else { return nil }
  return UIColor(red: CGFloat((color >> 16) & 255) / 255,
                 green: CGFloat((color >> 8) & 255) / 255,
                 blue: CGFloat(color & 255) / 255,
                 alpha: CGFloat(color >> 24) / 255)
}

@available(iOS 17, *)
private struct UsesSegmentSelectionTint: UITraitDefinition {
  static let defaultValue = false
  static let affectsColorAppearance = true
}

private struct InputOption: Equatable {
  let value: String
  let label: String
  let shortLabel: String?
  let id: String?
  let disabled: Bool
  let group: Int?
  let groupLabel: String?

  init?(_ row: [String: Any]) {
    guard let value = row["value"] as? String, let label = row["label"] as? String else { return nil }
    self.value = value
    self.label = label
    shortLabel = row["shortLabel"] as? String
    id = row["testID"] as? String
    disabled = row["disabled"] as? Bool == true
    // Select.Group also wraps ordinary, unsectioned pop-ups. Only a title
    // warrants a submenu and giving up UIKit's automatic single selection.
    let title = (row["groupLabel"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines)
    group = title?.isEmpty == false ? (row["group"] as? NSNumber)?.intValue : nil
    groupLabel = group == nil ? nil : title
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

private final class SystemTextEditor: UITextField {
  var search = false {
    didSet {
      guard search != oldValue else { return }
      if search {
        let icon = UIImageView(image: UIImage(systemName: "magnifyingglass"))
        icon.tintColor = .secondaryLabel
        icon.contentMode = .center
        leftView = icon
        accessibilityTraits.insert(.searchField)
      } else {
        leftView = nil
        layer.cornerRadius = .zero
        accessibilityTraits.remove(.searchField)
      }
      leftViewMode = search ? .always : .never
      clearButtonMode = search ? .whileEditing : .never
      backgroundColor = search ? .secondarySystemFill : nil
      setNeedsLayout()
    }
  }

  override func leftViewRect(forBounds bounds: CGRect) -> CGRect {
    var rect = super.leftViewRect(forBounds: bounds)
    if search { rect.size.width += 2 * PlatformLayout.titleHorizontalInset }
    return rect
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    if search { layer.cornerRadius = bounds.height / 2 }
  }

  var selectOnFocus = false
  var pendingValue: String?
  var markedChanged: ((SystemTextEditor) -> Void)?
  var composition: (text: String, range: NSRange)?
  private(set) var updatingMarkedText = false

  override func setMarkedText(_ markedText: String?, selectedRange: NSRange) {
    updatingMarkedText = true
    super.setMarkedText(markedText, selectedRange: selectedRange)
    updatingMarkedText = false
    markedChanged?(self)
  }

  override func unmarkText() {
    super.unmarkText()
    markedChanged?(self)
  }

  func reconcile(_ value: String) {
    pendingValue = nil
    guard text != value else { return }
    if markedTextRange != nil { pendingValue = value }
    else { text = value }
  }

  static func keyboard(_ name: String?) -> UIKeyboardType {
    switch name {
    case "ascii-capable": return .asciiCapable
    case "numbers-and-punctuation": return .numbersAndPunctuation
    case "name-phone-pad": return .namePhonePad
    case "twitter": return .twitter
    case "web-search": return .webSearch
    case "ascii-capable-number-pad": return .asciiCapableNumberPad
    case "decimal-pad", "numeric": return .decimalPad
    case "number-pad": return .numberPad
    case "email-address": return .emailAddress
    case "phone-pad": return .phonePad
    case "url": return .URL
    default: return .default
    }
  }

  var readOnly = false {
    didSet {
      guard readOnly != oldValue else { return }
      inputView = readOnly ? UIView(frame: .zero) : nil
      if isFirstResponder { reloadInputViews() }
    }
  }

  override func canPerformAction(_ action: Selector, withSender sender: Any?) -> Bool {
    if readOnly, ![#selector(copy(_:)), #selector(select(_:)), #selector(selectAll(_:))].contains(action) {
      return false
    }
    return super.canPerformAction(action, withSender: sender)
  }
}

private final class AccessibleSwitch: UISwitch, UIGestureRecognizerDelegate {
  // UIKit tracks the thumb on the switch's visible face. A hit routed to the
  // switch itself from the surrounding padding never reaches that recognizer.
  func enablePaddingTaps() {
    let tap = UITapGestureRecognizer(target: self, action: #selector(toggleValue))
    tap.delegate = self
    addGestureRecognizer(tap)
  }

  func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
    isEnabled && !bounds.contains(touch.location(in: self))
  }

  // The host reserves a full tap target around UIKit's compact switch.
  // Tracking must accept the same points as the host's hit test.
  override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
    guard let host = superview, isEnabled else { return super.point(inside: point, with: event) }
    return host.bounds.contains(convert(point, to: host))
  }

  override func accessibilityActivate() -> Bool {
    guard isEnabled else { return false }
    toggleValue()
    return true
  }

  @objc private func toggleValue() {
    guard isEnabled else { return }
    setOn(!isOn, animated: !UIAccessibility.isReduceMotionEnabled)
    sendActions(for: .valueChanged)
  }
}

// A single-column wheel has one adjustable value. UIKit's individual row labels
// include offscreen rows, which become separate targets outside the wheel.
private final class ChoiceWheel: UIPickerView, UIPickerViewDelegate {
  // Implement only the title delegate by default. Supplying a row view or
  // rowHeightForComponent overrides both the system wheel font and spacing.
  weak var owner: SystemInputContent?

  func pickerView(_ pickerView: UIPickerView, titleForRow row: Int, forComponent component: Int) -> String? {
    owner?.pickerView(pickerView, titleForRow: row, forComponent: component)
  }

  func pickerView(_ pickerView: UIPickerView, didSelectRow row: Int, inComponent component: Int) {
    owner?.pickerView(pickerView, didSelectRow: row, inComponent: component)
  }

  override func accessibilityIncrement() { owner?.adjustWheel(self, by: 1) }
  override func accessibilityDecrement() { owner?.adjustWheel(self, by: -1) }
}

private final class ChoiceWheelValue: UIAccessibilityElement {
  weak var wheel: ChoiceWheel?

  override func accessibilityIncrement() { wheel?.accessibilityIncrement() }
  override func accessibilityDecrement() { wheel?.accessibilityDecrement() }
}

private final class ChoiceCell: UICollectionViewListCell {
  var keyDown: ((String, UIKeyModifierFlags) -> Void)?
  var fittedSize: CGSize?

  // The list supplies the width. Let UIKit fit the multiline label and accessory
  // once at that width, so a fractional estimate cannot invalidate its own row
  // repeatedly during the same visible-cell update.
  override func preferredLayoutAttributesFitting(_ attributes: UICollectionViewLayoutAttributes) -> UICollectionViewLayoutAttributes {
    let width = attributes.size.width
    if let fittedSize, fittedSize.width == width {
      let result = attributes.copy() as! UICollectionViewLayoutAttributes
      result.size = fittedSize
      return result
    }
    let result = super.preferredLayoutAttributesFitting(attributes)
    let scale = max(1, traitCollection.displayScale)
    let height = ceil(result.size.height * scale) / scale
    result.size = CGSize(width: width, height: max(PlatformLayout.minimumHitTarget, height))
    if width > 0 { fittedSize = result.size }
    return result
  }

  override func pressesBegan(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    // Observe before UICollectionView consumes navigation and activation.
    for press in presses {
      if let key = press.key { keyDown?(inputKeyCharacters(key), key.modifierFlags) }
    }
    super.pressesBegan(presses, with: event)
  }

  var caption: (() -> String?)?
  override var accessibilityLabel: String? {
    get { caption?() ?? super.accessibilityLabel }
    set { super.accessibilityLabel = newValue }
  }
}

private final class InputSlider: UISlider {
  var caption: (() -> String?)?
  var reading: (position: Float, text: String)?
  private var diameter: CGFloat?
  private var thumbColor: UIColor?
  private var thickness: CGFloat?

  override var accessibilityLabel: String? {
    get { caption?() ?? super.accessibilityLabel }
    set { super.accessibilityLabel = newValue }
  }

  override var accessibilityValue: String? {
    get {
      if let reading, reading.position == value { return reading.text }
      return super.accessibilityValue
    }
    set { super.accessibilityValue = newValue }
  }

  override func trackRect(forBounds bounds: CGRect) -> CGRect {
    let rect = super.trackRect(forBounds: bounds)
    guard let thickness else { return rect }
    return CGRect(x: rect.minX, y: rect.midY - thickness / 2, width: rect.width, height: thickness)
  }

  func applyAppearance(_ config: [String: Any]) {
    func dimension(_ key: String) -> CGFloat? {
      guard let n = config[key] as? NSNumber, n.doubleValue.isFinite, n.doubleValue > 0 else { return nil }
      return CGFloat(n.doubleValue)
    }
    let height = dimension("trackHeight")
    if thickness != height {
      thickness = height
      setNeedsLayout()
    }
    let minimum = inputColor(config["sliderActiveTint"])
    let maximum = inputColor(config["sliderTrackTint"])
    if minimumTrackTintColor != minimum { minimumTrackTintColor = minimum }
    if maximumTrackTintColor != maximum { maximumTrackTintColor = maximum }
    let size = dimension("thumbSize")
    let color = inputColor(config["sliderThumbTint"])
    guard size != diameter || color != thumbColor else { return }
    diameter = size
    thumbColor = color
    // UIKit clears custom images when assigning thumbTintColor, so apply
    // only one of the two on a given binding.
    if let size {
      let rect = CGRect(x: 0, y: 0, width: size, height: size)
      let image = UIGraphicsImageRenderer(size: rect.size).image { _ in
        (color ?? .white).setFill()
        UIBezierPath(ovalIn: rect).fill()
      }
      setThumbImage(image, for: .normal)
    } else {
      setThumbImage(nil, for: .normal)
      thumbTintColor = color
    }
  }
}

/// Contains the system widget. UIKit owns tracking, accessibility, and any picker it presents.
final class SystemInputContent: UIView, UIPickerViewDataSource, UIPickerViewDelegate,
  UICollectionViewDataSource, UICollectionViewDelegate, UITextFieldDelegate {
  var keyDown: (([String: Any]) -> Void)?

  func radioKeyDown(_ input: String, modifiers: UIKeyModifierFlags) {
    guard radioKeyEvents, widget?.isUserInteractionEnabled == true,
          let event = inputHardwareKey(input, modifiers: modifiers) else { return }
    keyDown?(event)
  }

  var slide: (([String: Any]) -> Void)?
  private var slideID: String?
  private var radioLabelID: String?
  private var radioLabel: String?
  private var radioPosition: String?
  var changed: ((Any) -> Void)?
  var focusChanged: ((String, Bool) -> Void)?
  var selectionChanged: ((String, Int, Int) -> Void)?
  var editorEvent: (([String: Any]) -> Void)?
  var measured: ((CGSize) -> Void)?
  private(set) var widget: UIView?
  private var endCategoryObservation: (() -> Void)?
  private var stepperValue: UILabel?
  private var stepperStack: UIStackView?
  private var compactDateHeight: NSLayoutConstraint?
  private var normalizedSliderRange: ClosedRange<Double>?
  private var sliderID: String?
  private var sliderEventCount = 0
  private var sliderTouchValue: Float?
  private var pendingSliderValue: Float?
  private var wheelValue: ChoiceWheelValue?
  private var typography: ControlTypography?
  private var kind = ""
  private var options: [InputOption] = []
  private var selected: String?
  private var stepContext: String?
  private var textEventCount = 0
  private var checkboxID: String?
  private var checkboxEventCount = 0
  private var checkboxProposal = "false"
  private var checkboxPrevious = "false"
  private var radioIndicators = false
  private var radioKeyEvents = false
  private enum FocusRequest { case automatic, explicit }
  private var focusOnMount: FocusRequest?
  private var applying = false
  private var lastSize = CGSize.zero

  func apply(_ config: [String: Any]) {
    guard let newKind = config["kind"] as? String else { return }
    applying = true
    defer { applying = false }
    let nextOptions = (config["options"] as? [[String: Any]] ?? []).compactMap(InputOption.init)
    let binding = config["stepContext"] as? String
    // Never carry a composing range or first responder over to a different record.
    let rebuilt = newKind != kind || (newKind == "text" && stepContext != binding)
    let choicesChanged = rebuilt || options != nextOptions
    let oldSelection = selected
    let nextRadio = config["inlineIndicator"] as? String == "radio"
    let nextLabelID = config["labelledBy"] as? String
    let nextLabel = config["accessibilityLabel"] as? String
    let radioIndex = config["radioIndex"] as? Int
    let radioCount = config["radioCount"] as? Int
    let nextPosition: String?
    if let index = radioIndex, let count = radioCount, index >= 0, index < count, count > 1 {
      nextPosition = "\((index + 1).formatted()) / \(count.formatted())"
    } else { nextPosition = nil }
    let indicatorChanged = radioIndicators != nextRadio || nextLabelID != radioLabelID ||
      nextLabel != radioLabel || nextPosition != radioPosition
    radioLabelID = nextLabelID
    radioLabel = nextLabel
    radioPosition = nextPosition
    let nextSlideID = config["slideID"] as? String
    if slideID != nextSlideID { sliderTouchValue = nil }
    slideID = nextSlideID
    radioIndicators = nextRadio
    radioKeyEvents = nextRadio || config["radioKeyEvents"] as? Bool == true
    let nextTypography = ControlTypography(config["typography"] as? [String: Any])
    let typeChanged = typography != nextTypography
    typography = nextTypography
    kind = newKind
    options = nextOptions
    selected = config["value"] as? String
    let owner = config["checkboxID"] as? String
    let acknowledged = (config["checkboxEventCount"] as? NSNumber)?.intValue ?? 0
    if owner == nil || owner != checkboxID || acknowledged >= checkboxEventCount {
      // A commit for the first tap can arrive after another activation.
      // Keep the proposal and its binding together until JS catches up.
      checkboxID = owner
      checkboxEventCount = acknowledged
      checkboxProposal = selected ?? "false"
      stepContext = binding
    }
    if rebuilt {
      textEventCount = 0
      (widget as? UITextField)?.delegate = nil
      sliderID = nil
      sliderTouchValue = nil
      pendingSliderValue = nil
      stepperStack?.removeFromSuperview()
      stepperStack = nil
      stepperValue?.removeFromSuperview()
      stepperValue = nil
      widget?.removeFromSuperview()
      focusOnMount = nil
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
      compactDateHeight = nil
      if let widget {
        addSubview(widget)
        // UIKit measures controls by their alignment rectangles, which can
        // differ from their drawing frames by several pixels on either design.
        switch widget {
        case is UISwitch:
          centerControl(widget)
        case is UISlider:
          centerControl(widget, matchWidth: true)
        case is UIDatePicker:
          centerControl(widget, matchWidth: true)
          compactDateHeight = widget.heightAnchor.constraint(equalTo: heightAnchor)
        case is UISegmentedControl, is UIColorWell:
          centerControl(widget, matchWidth: true, matchHeight: true)
        default: break
        }
      }
    }
    guard let widget else { return }
    let hasChoices: Bool
    switch widget {
    case is UIPickerView, is UICollectionView, is UIButton, is UISegmentedControl:
      hasChoices = kind == "checkbox" || options.contains(where: { !$0.disabled })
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
    semanticContentAttribute = semantic
    widget.semanticContentAttribute = semanticContentAttribute
    let scheme = config["scheme"] as? String
    overrideUserInterfaceStyle = scheme == "dark" ? .dark : scheme == "light" ? .light : .unspecified
    let index = options.firstIndex { $0.value == selected }
    switch widget {
    case let field as SystemTextEditor:
      let search = config["type"] as? String == "search"
      let border: UITextField.BorderStyle = search || config["inlineLabel"] as? Bool == true ? .none : .roundedRect
      if field.borderStyle != border { field.borderStyle = border }
      field.search = search
      let acknowledged = (config["textEventCount"] as? NSNumber)?.intValue ?? textEventCount
      if acknowledged >= textEventCount { field.reconcile(selected ?? "") }
      field.selectOnFocus = config["selectTextOnFocus"] as? Bool == true
      field.placeholder = config["placeholder"] as? String
      let secure = config["secureTextEntry"] as? Bool == true
      if field.isSecureTextEntry != secure { field.isSecureTextEntry = secure }
      if !enabled {
        focusOnMount = nil
        if field.isFirstResponder { field.resignFirstResponder() }
      }
      field.readOnly = config["readOnly"] as? Bool == true
      let keyboard = SystemTextEditor.keyboard(config["keyboardType"] as? String)
      let keyboardChanged = field.keyboardType != keyboard
      if keyboardChanged { field.keyboardType = keyboard }
      switch config["textContentType"] as? String {
      case "password": field.textContentType = .password
      case "newPassword": field.textContentType = .newPassword
      case "username": field.textContentType = .username
      case "emailAddress": field.textContentType = .emailAddress
      case "telephoneNumber": field.textContentType = .telephoneNumber
      case "oneTimeCode": field.textContentType = .oneTimeCode
      case "URL": field.textContentType = .URL
      case let name?: field.textContentType = UITextContentType(rawValue: name)
      case nil: field.textContentType = nil
      }
      field.tintColor = config["caretHidden"] as? Bool == true ? .clear : nil
      field.autocorrectionType = config["autoCorrect"] as? Bool == false ? .no : .default
      field.spellCheckingType = (config["spellCheck"] as? Bool).map { $0 ? .yes : .no } ?? .default
      switch config["returnKeyType"] as? String {
      case "default": field.returnKeyType = .default
      case "search": field.returnKeyType = .search
      case "go": field.returnKeyType = .go
      case "send": field.returnKeyType = .send
      case "next": field.returnKeyType = .next
      default: field.returnKeyType = search ? .search : .done
      }
      if keyboardChanged && field.isFirstResponder { field.reloadInputViews() }
      if focusOnMount == .automatic && config["autoFocus"] as? Bool != true {
        focusOnMount = nil
      }
      if rebuilt && enabled && config["autoFocus"] as? Bool == true {
        focusOnMount = .automatic
        focusFieldIfNeeded()
      }
    case let wheel as ChoiceWheel:
      if rebuilt || typeChanged { wheel.delegate = typography == nil ? wheel : self }
      if choicesChanged || typeChanged { wheel.reloadAllComponents() }
      if let index, wheel.selectedRow(inComponent: 0) != index { wheel.selectRow(index, inComponent: 0, animated: false) }
      wheel.accessibilityValue = index.map { options[$0].label }
      if enabled { wheel.accessibilityTraits.remove(.notEnabled) } else { wheel.accessibilityTraits.insert(.notEnabled) }
      wheelValue?.accessibilityIdentifier = wheel.accessibilityIdentifier
      wheelValue?.accessibilityLabel = label
      wheelValue?.accessibilityValue = index.map(spokenChoice)
      wheelValue?.accessibilityTraits = wheel.accessibilityTraits
    case let list as UICollectionView:
      // Both the checkmark and multiselect accessories inherit this tint.
      list.tintColor = inputColor(config["accentColor"])
      if choicesChanged || typeChanged || indicatorChanged || wasEnabled != enabled || oldSelection != selected {
        list.reloadData()
      }
      updateListSelection(list, index: index)
    case let progress as UIProgressView:
      progress.progress = Float(min(1, max(0, config["value"] as? Double ?? 0)))
    case let button as UIButton where kind == "checkbox":
      let mixed = selected == "mixed"
      let checked = selected == "true"
      let symbol = mixed ? "minus.square" : checked ? "checkmark.square.fill" : "square"
      button.setImage(UIImage(systemName: symbol), for: .normal)
      // The symbol carries the visual state. Selecting a system button also
      // paints a solid backdrop and repeats the value in VoiceOver.
      button.accessibilityValue = config["accessibilityValue"] as? String ?? selected
    case let button as UIButton:
      // Reconcile UIKit's optimistic selection even if JS declined the edit.
      do {
        // UIKit requires a default item when automatic selection is enabled.
        // A controlled value can disappear while the choices are reloading.
        // Automatic selection only understands the immediate actions of a
        // pop-up. Keep the checked action in a section tied to the owner value.
        let grouped = options.contains { $0.group != nil }
        // Automatic selection copies the full menu title onto the button.
        button.changesSelectionAsPrimaryAction = index.map { options[$0].shortLabel == nil } == true && !grouped
        button.menu = choiceMenu(for: button, grouped: grouped)
      }
      let current = index.map { options[$0] }
      button.configuration?.title = current?.shortLabel ?? current?.label ?? config["placeholder"] as? String ?? label
      button.accessibilityValue = current?.label
    case let segments as UISegmentedControl:
      let selectionTint: UIColor? = config["iosSelectionStyle"] as? String == "highContrast" ? .label : nil
      if segments.selectedSegmentTintColor != selectionTint {
        segments.selectedSegmentTintColor = selectionTint
        applyTypography()
      }
      // The stock bar shares width equally unless the caller explicitly requests fitting.
      segments.apportionsSegmentWidthsByContent = config["fullWidth"] as? Bool == false
      if choicesChanged {
        segments.removeAllSegments()
        for (i, option) in options.enumerated() {
          let action = UIAction(title: option.label) { _ in }
          action.accessibilityIdentifier = option.id
          segments.insertSegment(action: action, at: i, animated: false)
          segments.setEnabled(!option.disabled, forSegmentAt: i)
        }
      }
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
      compactDateHeight?.isActive = style == .compact
      let start = date(config["minimumDate"]), end = date(config["maximumDate"])
      if picker.minimumDate != start { picker.minimumDate = start }
      if picker.maximumDate != end { picker.maximumDate = end }
      if let date = date(config["value"]), picker.date != date { picker.setDate(date, animated: false) }
    case let slider as InputSlider:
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
      stepper.isEnabled = enabled
      // UIStepper disables interaction but keeps both glyphs at full contrast.
      stepper.alpha = enabled ? 1 : 0.5
      stepper.isAccessibilityElement = !enabled
      if enabled { stepper.accessibilityTraits.remove(.notEnabled) }
      else { stepper.accessibilityTraits.insert(.notEnabled) }
      stepper.accessibilityValue = Self.numberText(value)
      if config["showValue"] as? Bool == true {
        let label = stepperValue ?? UILabel()
        if stepperValue == nil {
          label.isAccessibilityElement = false
          label.adjustsFontForContentSizeCategory = true
          let stack = UIStackView(arrangedSubviews: [label, stepper])
          stack.alignment = .center
          stack.spacing = PlatformLayout.accessoryGap
          addSubview(stack)
          centerControl(stack)
          // Even after stacking, a localized number can exceed the card at large text sizes.
          label.widthAnchor.constraint(lessThanOrEqualTo: widthAnchor).isActive = true
          label.adjustsFontSizeToFitWidth = true
          stepperStack = stack
          stepperValue = label
        }
        label.text = stepper.accessibilityValue
        label.textColor = stepper.isEnabled ? .label : .secondaryLabel
        label.font = stepperValueFont
      } else if let stack = stepperStack {
        stack.removeArrangedSubview(stepper)
        stepper.removeFromSuperview()
        stack.removeFromSuperview()
        stepperStack = nil
        stepperValue = nil
        stepper.translatesAutoresizingMaskIntoConstraints = true
        addSubview(stepper)
      }
    case let toggle as UISwitch:
      toggle.accessibilityHint = config["accessibilityHint"] as? String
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
    focusFieldIfNeeded()
  }

  private func choiceMenu(for button: UIButton, grouped: Bool) -> UIMenu? {
    guard !options.isEmpty else { return nil }
    // UIKit can retain a presented menu after React has rebound this view.
    let binding = stepContext
    func action(_ option: InputOption) -> UIAction {
      let item = UIAction(title: option.label, attributes: option.disabled ? [.disabled] : [],
                          state: option.value == selected ? .on : .off) { [weak self, weak button] _ in
        guard let self, let button, self.widget === button, self.stepContext == binding,
              self.options.contains(where: { $0.value == option.value && !$0.disabled }) else { return }
        self.emit(option.value)
      }
      item.accessibilityIdentifier = option.id
      return item
    }
    var children: [UIMenuElement] = []
    var index = options.startIndex
    while index < options.endIndex {
      let option = options[index]
      guard let group = option.group else {
        children.append(action(option))
        index += 1
        continue
      }
      let start = index
      while index < options.count, options[index].group == group { index += 1 }
      children.append(UIMenu(title: option.groupLabel ?? "", options: .displayInline,
                             children: options[start..<index].map(action)))
    }
    return UIMenu(options: grouped ? [] : .singleSelection, children: children)
  }

  private func focusFieldIfNeeded() {
    guard focusOnMount != nil, window != nil, let field = widget as? UITextField else { return }
    DispatchQueue.main.async { [weak self, weak field] in
      guard let self, self.focusOnMount != nil, let field, self.widget === field, field.window != nil else { return }
      self.focusOnMount = nil
      if field.isEnabled { field.becomeFirstResponder() }
    }
  }

  func focusEditor(_ binding: String) {
    guard binding == stepContext, let field = widget as? UITextField, field.isEnabled else { return }
    focusOnMount = field.window == nil ? .explicit : nil
    if focusOnMount == nil { field.becomeFirstResponder() }
  }

  func blurEditor(_ binding: String) {
    guard binding == stepContext, let field = widget as? UITextField else { return }
    focusOnMount = nil
    field.resignFirstResponder()
  }

  func selectEditor(_ binding: String, start: Int, end: Int) {
    guard binding == stepContext, let field = widget as? UITextField, field.isEnabled,
          field.markedTextRange == nil else { return }
    let origin = field.beginningOfDocument
    let length = field.offset(from: origin, to: field.endOfDocument)
    guard let lower = field.position(from: origin, offset: min(length, max(0, min(start, end)))),
          let upper = field.position(from: origin, offset: min(length, max(0, max(start, end)))) else { return }
    field.selectedTextRange = field.textRange(from: lower, to: upper)
    textFieldDidChangeSelection(field)
  }

  func textFieldDidBeginEditing(_ textField: UITextField) {
    guard widget === textField, let stepContext else { return }
    if let field = textField as? SystemTextEditor, field.selectOnFocus, field.markedTextRange == nil {
      field.selectAll(nil)
    }
    focusChanged?(stepContext, true)
    textFieldDidChangeSelection(textField)
  }

  func textFieldDidEndEditing(_ textField: UITextField) {
    guard widget === textField, let stepContext else { return }
    if let field = textField as? SystemTextEditor { updateComposition(field) }
    focusChanged?(stepContext, false)
  }

  func textFieldDidChangeSelection(_ textField: UITextField) {
    guard widget === textField, !applying, let stepContext,
          let range = textField.selectedTextRange else { return }
    let origin = textField.beginningOfDocument
    selectionChanged?(stepContext, textField.offset(from: origin, to: range.start),
                      textField.offset(from: origin, to: range.end))
  }

  func textField(_ textField: UITextField, shouldChangeCharactersIn range: NSRange, replacementString string: String) -> Bool {
    guard textField === widget, textField.isEnabled, (textField as? SystemTextEditor)?.readOnly != true else { return false }
    editEvent("beforeinput", range: range, data: string)
    return true
  }

  private func editEvent(_ type: String, range: NSRange, data: String) {
    guard let stepContext, !applying else { return }
    editorEvent?(["type": type, "stepContext": stepContext, "data": data,
                  "range": ["start": range.location, "end": NSMaxRange(range)]])
  }

  private func updateComposition(_ field: SystemTextEditor) {
    guard widget === field, !field.updatingMarkedText, !applying else { return }
    let previous = field.composition
    if let marked = field.markedTextRange {
      let range = NSRange(location: field.offset(from: field.beginningOfDocument, to: marked.start),
                          length: field.offset(from: marked.start, to: marked.end))
      let data = field.text(in: marked) ?? ""
      guard previous?.text != data || previous?.range != range else { return }
      field.composition = (data, range)
      if previous == nil { editEvent("compositionstart", range: range, data: data) }
      editEvent("compositionupdate", range: range, data: data)
    } else {
      if let previous {
        field.composition = nil
        editEvent("compositionend", range: previous.range, data: previous.text)
      }
      if let pending = field.pendingValue { field.reconcile(pending) }
    }
  }

  func textFieldShouldReturn(_ textField: UITextField) -> Bool {
    textField.resignFirstResponder()
    return true
  }

  private func refreshTypography() {
    applyTypography()
    if let list = widget as? UICollectionView {
      list.reloadData()
      updateListSelection(list, index: options.firstIndex { $0.value == selected })
    }
    (widget as? UIPickerView)?.reloadAllComponents()
    setNeedsLayout()
  }

  private var stepperValueFont: UIFont {
    let traits = controlTypographyTraits()
    if let typography { return typography.font(for: traits) }
    let size = UIFont.preferredFont(forTextStyle: .subheadline, compatibleWith: traits).pointSize
    return .monospacedDigitSystemFont(ofSize: size, weight: .medium)
  }

  private func applyTypography() {
    stepperValue?.font = stepperValueFont
    if let field = widget as? UITextField {
      let traits = controlTypographyTraits()
      field.font = typography?.buttonFont(for: traits) ?? UIFont.preferredFont(forTextStyle: .body, compatibleWith: traits)
      field.adjustsFontForContentSizeCategory = true
      field.invalidateIntrinsicContentSize()
    } else if let button = widget as? UIButton {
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
      wheel.owner = self
      return wheel
    case "inline":
      let layout = UICollectionViewCompositionalLayout.list(using: .init(appearance: .plain))
      let list = UICollectionView(frame: .zero, collectionViewLayout: layout)
      list.contentInsetAdjustmentBehavior = .never
      list.isScrollEnabled = false
      list.dataSource = self
      list.delegate = self
      list.register(ChoiceCell.self, forCellWithReuseIdentifier: "choice")
      return list
    case "progress": return UIProgressView(progressViewStyle: .default)
    case "checkbox":
      let button = UIButton(type: .system)
      button.addTarget(self, action: #selector(didChange(_:)), for: .primaryActionTriggered)
      return button
    case "menu":
      let button = UIButton(configuration: .gray())
      button.configuration?.titleLineBreakMode = .byWordWrapping
      button.titleLabel?.numberOfLines = 0
      button.showsMenuAsPrimaryAction = true
      return button
    case "text":
      let field = SystemTextEditor()
      field.markedChanged = { [weak self] field in self?.updateComposition(field) }
      field.delegate = self
      field.addTarget(self, action: #selector(didChange(_:)), for: .editingChanged)
      return field
    case "segments": control = UISegmentedControl(items: [])
    case "date": control = UIDatePicker()
    case "slider":
      control = InputSlider()
      control.addTarget(self, action: #selector(sliderBegan(_:)), for: .touchDown)
      control.addTarget(self, action: #selector(sliderEnded(_:)), for: [.touchUpInside, .touchUpOutside, .touchCancel])
    case "stepper": control = UIStepper()
    case "toggle":
      let toggle = AccessibleSwitch()
      toggle.enablePaddingTaps()
      control = toggle
    case "color":
      let well = NamedColorWell()
      well.supportsAlpha = false
      control = well
    default: return nil
    }
    control.addTarget(self, action: #selector(didChange(_:)), for: .valueChanged)
    return control
  }

  func changeEvent(_ value: Any) -> [String: Any] {
    var event = ["value": value]
    if let stepContext { event["stepContext"] = stepContext }
    if kind == "text" { event["textEventCount"] = textEventCount }
    if kind == "checkbox" {
      event["previousValue"] = checkboxPrevious
      event["checkboxEventCount"] = checkboxEventCount
      event["checkboxID"] = checkboxID
    }
    if let sliderID {
      event["sliderID"] = sliderID
      event["sliderEventCount"] = sliderEventCount
    }
    return event
  }

  private func emit(_ value: Any) {
    if !applying, widget?.isUserInteractionEnabled == true { changed?(value) }
  }

  @objc private func didChange(_ sender: UIControl) {
    guard sender === widget else { return }
    switch sender {
    case is UIButton where kind == "checkbox":
      guard !applying, sender.isEnabled, sender.isUserInteractionEnabled else { return }
      checkboxPrevious = checkboxProposal
      checkboxProposal = checkboxPrevious == "true" ? "false" : "true"
      checkboxEventCount += 1
      emit(checkboxProposal == "true")
    case let field as SystemTextEditor:
      guard !applying, field.isEnabled, !field.readOnly else { return }
      textEventCount += 1
      emit(field.text ?? "")
      updateComposition(field)
    case let segments as UISegmentedControl where options.indices.contains(segments.selectedSegmentIndex):
      emit(options[segments.selectedSegmentIndex].value)
    case let date as UIDatePicker: emit(date.date.timeIntervalSince1970 * 1000)
    case let slider as UISlider:
      guard !applying, slider.isUserInteractionEnabled else { return }
      if sliderTouchValue != nil {
        sliderTouchValue = slider.value
        reportSlide("move", slider)
      }
      pendingSliderValue = nil
      if sliderID != nil { sliderEventCount += 1 }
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

  private func reportSlide(_ phase: String, _ slider: UISlider) {
    guard let slideID, slider.isEnabled else { return }
    let fraction = Double(slider.value)
    let position = normalizedSliderRange.map {
      $0.lowerBound * (1 - fraction) + $0.upperBound * fraction
    } ?? fraction
    slide?(["phase": phase, "position": position, "slideID": slideID])
  }

  @objc private func sliderBegan(_ slider: UISlider) {
    guard slider === widget else { return }
    sliderTouchValue = slider.value
    reportSlide("start", slider)
  }

  @objc private func sliderEnded(_ slider: UISlider) {
    guard slider === widget else { return }
    let last = sliderTouchValue
    if last != nil { reportSlide("end", slider) }
    sliderTouchValue = nil
    if let last, last != slider.value {
      // A release can move the thumb without a final valueChanged action.
      didChange(slider)
    } else if pendingSliderValue != nil {
      // A controlled owner may already have rejected or rounded this sample.
      // UIKit can still be tracking while it dispatches the touch-up action.
      if !slider.isTracking { applySliderValue(slider); return }
      DispatchQueue.main.async { [weak self, weak slider] in
        if let self, let slider, slider === self.widget { self.applySliderValue(slider) }
      }
    }
  }

  private func applySliderValue(_ slider: UISlider) {
    guard !slider.isTracking, sliderTouchValue == nil, let value = pendingSliderValue else { return }
    pendingSliderValue = nil
    if slider.value != value { slider.setValue(value, animated: false) }
  }

  private func configureSlider(_ slider: InputSlider, config: [String: Any]) {
    slider.applyAppearance(config)
    let thumb = (config["thumbs"] as? [[String: Any]])?.first
    let captionID = thumb?["labelledBy"] as? String
    slider.caption = { [weak self] in self?.inputCaption(captionID) }
    slider.accessibilityHint = thumb?["hint"] as? String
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
    #if compiler(>=6.2)
    if #available(iOS 26, *), liquidGlassActive {
      var track: UISlider.TrackConfiguration?
      if !unitTrack, let step, step.isFinite, step > 0 {
        let intervals = (upper - lower) / step
        // A partial final interval would make UIKit snap to values outside the JS domain.
        if intervals >= 1, intervals <= 100, abs(intervals.rounded() - intervals) < 1e-9 {
          track = .init(allowsTickValuesOnly: true, numberOfTicks: Int(intervals.rounded()) + 1)
        }
      }
      // iOS 26.2 keeps snapping to the minimum after a non-nil track is
      // cleared with nil. An empty, continuous system track resets it.
      if track == nil, slider.trackConfiguration != nil {
        track = .init(allowsTickValuesOnly: false, numberOfTicks: 0)
      }
      if slider.trackConfiguration != track { slider.trackConfiguration = track }
    }
    #endif
    // A commit for an earlier position can arrive even after touch-up.
    let owner = config["sliderID"] as? String
    let acknowledged = (config["sliderEventCount"] as? NSNumber)?.intValue
    if owner != sliderID {
      sliderID = owner
      sliderEventCount = acknowledged ?? 0
      pendingSliderValue = nil
    }
    if acknowledged == nil || acknowledged == sliderEventCount {
      pendingSliderValue = value
      applySliderValue(slider)
    }
    // A custom phrase describes the bound position only. Preserve UIKit's
    // live percentage while dragging ahead of the owner's next render.
    slider.reading = (thumb?["valueText"] as? String).flatMap { $0.isEmpty ? nil : (value, $0) }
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

  fileprivate func adjustWheel(_ wheel: UIPickerView, by offset: Int) {
    guard wheel === widget, wheel.isUserInteractionEnabled, wheel.numberOfComponents == 1 else { return }
    // A disabled row would snap back and trap the adjustable element on one side.
    var next = wheel.selectedRow(inComponent: 0) + offset
    while options.indices.contains(next), options[next].disabled { next += offset }
    guard options.indices.contains(next) else { return }
    wheel.selectRow(next, inComponent: 0, animated: !UIAccessibility.isReduceMotionEnabled)
    pickerView(wheel, didSelectRow: next, inComponent: 0)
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
    if options[row].disabled {
      if let index = options.firstIndex(where: { $0.value == selected }) {
        pickerView.selectRow(index, inComponent: component, animated: !UIAccessibility.isReduceMotionEnabled)
      }
      return
    }
    pickerView.accessibilityValue = options[row].label
    wheelValue?.accessibilityValue = spokenChoice(row)
    emit(options[row].value)
  }

  private func spokenChoice(_ row: Int) -> String {
    let position = (row + 1).formatted()
    return "\(options[row].label), \(position) / \(options.count.formatted())"
  }

  func collectionView(_ collectionView: UICollectionView, numberOfItemsInSection section: Int) -> Int { options.count }

  func collectionView(_ collectionView: UICollectionView, cellForItemAt path: IndexPath) -> UICollectionViewCell {
    let cell = collectionView.dequeueReusableCell(withReuseIdentifier: "choice", for: path) as! ChoiceCell
    // Choices and Dynamic Type changes both reload the list.
    cell.fittedSize = nil
    let option = options[path.item]
    var content = cell.defaultContentConfiguration()
    if let typography {
      content.attributedText = NSAttributedString(string: option.label, attributes: typography.attributes(for: controlTypographyTraits()))
      content.textProperties.adjustsFontForContentSizeCategory = false
    } else {
      content.text = option.label
    }
    content.textProperties.numberOfLines = 0
    if !collectionView.isUserInteractionEnabled || option.disabled { content.textProperties.color = .tertiaryLabel }
    cell.contentConfiguration = content
    cell.accessibilityIdentifier = option.id
    cell.keyDown = nil
    cell.caption = nil
    cell.accessibilityLabel = option.label
    cell.accessibilityValue = nil
    if !option.disabled {
      cell.keyDown = { [weak self, weak collectionView] input, modifiers in
        guard let self, self.widget === collectionView else { return }
        self.radioKeyDown(input, modifiers: modifiers)
      }
    }
    if radioIndicators {
      cell.caption = { [weak self] in self?.inputCaption(self?.radioLabelID) ?? self?.radioLabel }
      cell.accessibilityValue = radioPosition
    }
    let chosen = option.value == selected
    cell.accessories = radioIndicators ? [.multiselect(displayed: .always)] : chosen ? [.checkmark()] : []
    cell.accessibilityTraits = chosen ? [.button, .selected] : [.button]
    if !collectionView.isUserInteractionEnabled || option.disabled { cell.accessibilityTraits.insert(.notEnabled) }
    return cell
  }

  // Fabric keeps nativeId separate from the test identifier. Resolve the
  // caption against this window, including labels mounted after the control.
  private func inputCaption(_ id: String?) -> String? {
    guard let id, let window else { return nil }
    func lookup(_ view: UIView) -> String? {
      if view !== widget, view.responds(to: NSSelectorFromString("nativeId")),
          view.value(forKey: "nativeId") as? String == id {
        return view.accessibilityLabel ?? (view as? UILabel)?.text
      }
      for child in view.subviews {
        if let label = lookup(child) { return label }
      }
      return nil
    }
    return lookup(window)
  }

  private func updateListSelection(_ list: UICollectionView, index: Int?) {
    let choice = radioIndicators ? index.map { IndexPath(item: $0, section: 0) } : nil
    for path in list.indexPathsForSelectedItems ?? [] where path != choice {
      list.deselectItem(at: path, animated: false)
    }
    if let choice { list.selectItem(at: choice, animated: false, scrollPosition: []) }
  }

  func collectionView(_ collectionView: UICollectionView, shouldSelectItemAt path: IndexPath) -> Bool {
    collectionView === widget && options.indices.contains(path.item) && !options[path.item].disabled
  }

  func collectionView(_ collectionView: UICollectionView, didSelectItemAt path: IndexPath) {
    guard self.collectionView(collectionView, shouldSelectItemAt: path) else { return }
    // Keep the controlled value selected until the owner accepts a change.
    updateListSelection(collectionView, index: options.firstIndex { $0.value == selected })
    emit(options[path.item].value)
  }

  private func centerControl(_ control: UIView, matchWidth: Bool = false, matchHeight: Bool = false) {
    control.translatesAutoresizingMaskIntoConstraints = false
    var constraints = [
      control.centerXAnchor.constraint(equalTo: centerXAnchor),
      control.centerYAnchor.constraint(equalTo: centerYAnchor),
    ]
    if matchWidth { constraints.append(control.widthAnchor.constraint(equalTo: widthAnchor)) }
    if matchHeight { constraints.append(control.heightAnchor.constraint(equalTo: heightAnchor)) }
    NSLayoutConstraint.activate(constraints)
  }

  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    let hit = super.hitTest(point, with: event)
    if hit === self, let toggle = widget as? UISwitch, toggle.isEnabled { return toggle }
    if hit === self, kind == "checkbox", let button = widget as? UIButton, button.isEnabled {
      return button
    }
    return hit
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let widget, bounds.width > 0 else { return }
    let proposed = CGSize(width: bounds.width, height: CGFloat.greatestFiniteMagnitude)
    var size = widget.sizeThatFits(proposed)
    switch widget {
    case let list as UICollectionView:
      list.frame = bounds
      list.layoutIfNeeded()
      size = list.collectionViewLayout.collectionViewContentSize
    case is UITextField:
      widget.frame = bounds
    case let picker as UIDatePicker where picker.datePickerStyle == .inline:
      size = picker.systemLayoutSizeFitting(CGSize(width: bounds.width, height: .zero),
                                            withHorizontalFittingPriority: .required,
                                            verticalFittingPriority: .fittingSizeLevel)
    case is UIDatePicker, is UISlider, is UIColorWell:
      break
    case let toggle as UISwitch:
      size = toggle.intrinsicContentSize
    case let segments as UISegmentedControl:
      // UIKit owns truncation, selection geometry and the expanded accessibility menu.
      size.height = segments.intrinsicContentSize.height
    case is UIStepper where stepperStack != nil:
      guard let stack = stepperStack, let label = stepperValue else { break }
      let number = label.intrinsicContentSize
      let total = size.width + stack.spacing + number.width
      let axis: NSLayoutConstraint.Axis = total <= bounds.width ? .horizontal : .vertical
      if stack.axis != axis { stack.axis = axis }
      let height = axis == .horizontal ? max(number.height, size.height)
        : number.height + stack.spacing + size.height
      size = CGSize(width: total, height: height)
    case is UIProgressView:
      widget.frame = CGRect(x: .zero, y: bounds.midY - size.height / 2, width: bounds.width, height: size.height)
    case is UIPickerView:
      let height = min(bounds.height, size.height)
      widget.frame = CGRect(x: 0, y: (bounds.height - height) / 2, width: bounds.width, height: height)
      wheelValue?.accessibilityFrameInContainerSpace = widget.frame.intersection(bounds)
    case let button as UIButton where kind == "checkbox":
      // Stretching the system button also stretches its selected background.
      // Reserve the full tap target in the host and center the native image.
      button.frame = centeredControlFrame(size)
      size.width = max(size.width, PlatformLayout.minimumHitTarget)
      size.height = max(size.height, PlatformLayout.minimumHitTarget)
    case let button as UIButton:
      // Ask for the title's ideal width independently of the last Yoga measurement.
      // A longer selection can grow, while an authored width may still wrap it.
      size = button.sizeThatFits(CGSize(width: CGFloat.greatestFiniteMagnitude, height: CGFloat.greatestFiniteMagnitude))
      let width = min(bounds.width, size.width)
      size.height = button.sizeThatFits(CGSize(width: width, height: proposed.height)).height
      let height = bounds.height
      button.frame = CGRect(x: bounds.midX - width / 2, y: bounds.midY - height / 2, width: width, height: height)
    default:
      let width = min(size.width, bounds.width)
      widget.frame = CGRect(x: bounds.midX - width / 2, y: bounds.midY - size.height / 2,
                            width: width, height: size.height)
    }
    let intrinsicHeight = widget is UITextField || widget is UISegmentedControl || widget is UIButton || widget is UIPickerView || widget is UICollectionView || widget is UIColorWell || widget is UIProgressView
    let minimum = intrinsicHeight ? PlatformLayout.minimumFittingDimension : PlatformLayout.minimumHitTarget
    let reported = CGSize(width: max(minimum, ceil(size.width)), height: max(minimum, ceil(size.height)))
    if reported != lastSize, window != nil {
      lastSize = reported
      measured?(reported)
    }
  }
}
