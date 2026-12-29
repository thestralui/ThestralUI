import UIKit

/// UIKit keeps scroll content beneath the navigation bar. Give assistive input
/// the exposed part of the button when the bar intercepts its usual activation point.
final class GlassControlButton: UIButton {
  var menuDidClose: ((UIContextMenuInteractionAnimating?) -> Void)?

  override func contextMenuInteraction(_ interaction: UIContextMenuInteraction,
                                       willEndFor configuration: UIContextMenuConfiguration,
                                       animator: UIContextMenuInteractionAnimating?) {
    super.contextMenuInteraction(interaction, willEndFor: configuration, animator: animator)
    menuDidClose?(animator)
  }

  var controlAccessible = true { didSet { isAccessibilityElement = controlAccessible } }
  var controlFocusable = true
  override var canBecomeFocused: Bool { controlFocusable && super.canBecomeFocused }
  private var controlRole: String?
  private var adjustments = Set<String>()
  private var onAdjustment: ((String) -> Void)?
  private var spokenValue: String?
  var controlStatus: [String] = [] { didSet { updateValue() } }

  private func updateValue() {
    let words = ([spokenValue].compactMap { $0 } + controlStatus).filter { !$0.isEmpty }
    accessibilityValue = words.isEmpty ? nil : words.joined(separator: ", ")
  }

  override func accessibilityIncrement() { adjust("increment") }
  override func accessibilityDecrement() { adjust("decrement") }
  private func adjust(_ name: String) {
    guard isEnabled, controlRole == "adjustable", adjustments.contains(name) else { return }
    onAdjustment?(name)
  }

  var delayPressIn = 0.0
  var delayPressOut = 0.0
  var retention: [String: Double]?
  private var scheduledHighlight: DispatchWorkItem?
  private var idle: UIButton.Configuration?
  private var highlightTint: UIColor?

  func setGlassConfiguration(_ base: UIButton.Configuration, highlight: UIColor? = nil, contrastOnPress: Bool = false) {
    idle = highlight == nil ? nil : base
    highlightTint = highlight
    if contrastOnPress && highlight == nil {
      // Replacing a glass configuration during a press changes the animated
      // frame UIKit uses to anchor a menu. Keep the same face and vary only its ink.
      let pressed = pressedConfiguration(base, tint: nil)
      var face = base
      face.titleTextAttributesTransformer = .init { [weak self] attributes in
        let style = self?.isHighlighted == true ? pressed : base
        return style.titleTextAttributesTransformer?(attributes) ?? attributes
      }
      face.imageColorTransformer = .init { [weak self] color in
        let style = self?.isHighlighted == true ? pressed : base
        return style.imageColorTransformer?(color) ?? color
      }
      configuration = face
    } else {
      configuration = isHighlighted && highlight != nil ? pressedConfiguration(base, tint: highlight) : base
    }
    titleLabel?.adjustsFontForContentSizeCategory = true
  }

  override var isHighlighted: Bool {
    get { super.isHighlighted }
    set {
      scheduledHighlight?.cancel()
      scheduledHighlight = nil
      guard newValue != super.isHighlighted else { return }
      let delay = newValue ? delayPressIn : delayPressOut
      guard delay > 0, delay.isFinite, window != nil else { applyHighlight(newValue); return }
      let work = DispatchWorkItem { [weak self] in self?.applyHighlight(newValue) }
      scheduledHighlight = work
      DispatchQueue.main.asyncAfter(deadline: .now() + delay / 1000, execute: work)
    }
  }

  private func applyHighlight(_ pressed: Bool) {
    super.isHighlighted = pressed
    if let idle { configuration = pressed ? pressedConfiguration(idle, tint: highlightTint) : idle }
  }

  private func cancelHighlight() {
    scheduledHighlight?.cancel()
    scheduledHighlight = nil
    if super.isHighlighted { applyHighlight(false) }
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil { cancelHighlight() }
  }

  override var isEnabled: Bool {
    didSet {
      if !isEnabled { cancelHighlight() }
      if oldValue != isEnabled { setControlRole(controlRole) }
    }
  }

  func faceSize(in bounds: CGSize, natural: CGSize, compactWidth: CGFloat?, compactHeight: CGFloat?,
                intrinsicHeight: Bool, circle: Bool) -> CGSize {
    func valid(_ value: CGFloat?) -> CGFloat? {
      guard let value, value.isFinite, value > 0 else { return nil }
      return value
    }
    let width = min(bounds.width, valid(compactWidth) ?? bounds.width)
    let height = min(bounds.height, valid(compactHeight) ?? (intrinsicHeight ? natural.height : bounds.height))
    let side = min(width, height)
    return circle ? CGSize(width: side, height: side) : CGSize(width: width, height: height)
  }

  func setControlActions(_ descriptors: [[String: String]]?, onAction: @escaping (String) -> Void) {
    adjustments = Set((descriptors ?? []).compactMap { $0["name"] }.filter { $0 == "increment" || $0 == "decrement" })
    onAdjustment = adjustments.isEmpty ? nil : onAction
    setControlRole(controlRole)
    accessibilityCustomActions = descriptors?.compactMap { descriptor in
      guard let name = descriptor["name"], !name.isEmpty else { return nil }
      return UIAccessibilityCustomAction(name: descriptor["label"] ?? name) { [weak self] _ in
        guard self?.isEnabled == true else { return false }
        onAction(name)
        return true
      }
    }
  }

  func setControlRole(_ role: String?) {
    controlRole = role
    accessibilityTraits.subtract([.button, .link, .header, .image, .adjustable])
    switch role {
    case "link": accessibilityTraits.insert(.link)
    case "heading", "header": accessibilityTraits.insert(.header)
    case "image", "imagebutton": accessibilityTraits.formUnion([.image, .button])
    case "adjustable" where !adjustments.isEmpty && isEnabled: accessibilityTraits.insert(.adjustable)
    default: accessibilityTraits.insert(.button)
    }
  }

  func setControlValue(_ value: [String: Any]?) {
    defer { updateValue() }
    if let text = value?["text"] as? String {
      spokenValue = text
    } else if let lower = (value?["min"] as? NSNumber)?.doubleValue,
              let upper = (value?["max"] as? NSNumber)?.doubleValue,
              let now = (value?["now"] as? NSNumber)?.doubleValue,
              now.isFinite, upper > lower, (upper - lower).isFinite {
      let position = (min(upper, max(lower, now)) - lower) / (upper - lower)
      spokenValue = position.formatted(.percent.precision(.fractionLength(0)))
    } else {
      spokenValue = nil
    }
  }

  // The outside layout may reserve a larger hit region than the visible UIButton.
  var expandsHitTarget = false

  func retainsContact(at point: CGPoint) -> Bool {
    let region = expandsHitTarget ? superview.map { convert($0.bounds, from: $0) } ?? bounds : bounds
    func edge(_ name: String) -> CGFloat { -CGFloat(max(0, retention?[name] ?? 0)) }
    return region.inset(by: UIEdgeInsets(top: edge("top"), left: edge("left"),
                                        bottom: edge("bottom"), right: edge("right"))).contains(point)
  }

  override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
    if isTracking, retention != nil { return retainsContact(at: point) }
    if expandsHitTarget, let host = superview {
      return host.bounds.contains(convert(point, to: host))
    }
    return super.point(inside: point, with: event)
  }

  override var accessibilityFrame: CGRect {
    get {
      let original: CGRect
      if expandsHitTarget, let host = superview {
        original = UIAccessibility.convertToScreenCoordinates(host.bounds, in: host)
      } else {
        original = super.accessibilityFrame
      }
      guard let window, !bounds.isEmpty else { return original }
      let center = convert(CGPoint(x: bounds.midX, y: bounds.midY), to: window)
      var hit = window.hitTest(center, with: nil)
      while let view = hit {
        if view === self { return original }
        if let bar = view as? UINavigationBar {
          let frame = original.isEmpty ? UIAccessibility.convertToScreenCoordinates(bounds, in: self) : original
          let cover = UIAccessibility.convertToScreenCoordinates(bar.bounds, in: bar)
          guard cover.minX <= frame.minX, cover.maxX >= frame.maxX,
                cover.minY <= frame.minY, cover.maxY > frame.minY, cover.maxY < frame.maxY
          else { return original }
          return CGRect(x: frame.minX, y: cover.maxY, width: frame.width, height: frame.maxY - cover.maxY)
        }
        hit = view.superview
      }
      return original
    }
    set { super.accessibilityFrame = newValue }
  }
}

extension UIButton.Configuration {
  var hasGlassTitle: Bool {
    attributedTitle.map { !$0.characters.isEmpty } ?? (title?.isEmpty == false)
  }

  mutating func setGlassTitle(_ text: String?, leadingSymbol: String?, dotted: Bool, font: UIFont) {
    guard let text, leadingSymbol != nil || dotted else {
      title = text
      return
    }
    let label = NSMutableAttributedString(string: text, attributes: [.font: font])
    if dotted {
      let line: NSUnderlineStyle = [.single, .patternDot]
      label.addAttribute(.underlineStyle, value: line.rawValue, range: NSRange(location: 0, length: label.length))
    }
    if let leadingSymbol,
       let symbol = UIImage(systemName: leadingSymbol, withConfiguration: UIImage.SymbolConfiguration(font: font)) {
      let attachment = NSTextAttachment()
      attachment.image = symbol.withRenderingMode(.alwaysTemplate)
      attachment.bounds = CGRect(x: 0, y: (font.capHeight - symbol.size.height) / 2, width: symbol.size.width, height: symbol.size.height)
      let prefix = NSMutableAttributedString(attachment: attachment)
      prefix.append(NSAttributedString(string: "\u{00A0}", attributes: [.font: font]))
      label.insert(prefix, at: 0)
    }
    attributedTitle = AttributedString(label)
  }
}

extension UIButton {
  func glassContentSize(availableWidth: CGFloat, circle: Bool,
                        preferredWidthInLayout: CGFloat? = nil) -> CGSize {
    let ideal = sizeThatFits(UIView.layoutFittingExpandedSize)
    // UIKit already aligns these values to the display pixel grid. Rounding
    // to whole points would enlarge controls on Retina displays.
    let width = ideal.width
    if circle {
      let side = max(width, ideal.height)
      return CGSize(width: side, height: side)
    }
    // Yoga can constrain a localized title to less than its preferred width.
    // Keep its ideal width for future layouts, and measure its height at the allocated width.
    // A new title first proposes its preferred width to Yoga. Wrapping it at the
    // previous title’s width can briefly make a single-line button hundreds of points tall.
    let widthApplied = preferredWidthInLayout == nil || preferredWidthInLayout == width
    let constrained = widthApplied && availableWidth > 0 && availableWidth < width
    let fitted = constrained ? sizeThatFits(CGSize(width: availableWidth, height: .greatestFiniteMagnitude)) : ideal
    return CGSize(width: width, height: fitted.height)
  }
}
