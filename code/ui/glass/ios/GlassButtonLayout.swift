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

  func setGlassConfiguration(_ base: UIButton.Configuration) {
    configuration = base
    titleLabel?.adjustsFontForContentSizeCategory = true
  }

  func setControlActions(_ descriptors: [[String: String]]?, onAction: @escaping (String) -> Void) {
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
    accessibilityTraits.subtract([.button, .link, .header, .image, .adjustable])
    switch role {
    case "link": accessibilityTraits.insert(.link)
    case "heading", "header": accessibilityTraits.insert(.header)
    case "image", "imagebutton": accessibilityTraits.formUnion([.image, .button])
    case "adjustable": accessibilityTraits.insert(.adjustable)
    default: accessibilityTraits.insert(.button)
    }
  }

  func setControlValue(_ value: [String: Any]?) {
    if let text = value?["text"] as? String {
      accessibilityValue = text
    } else if let lower = (value?["min"] as? NSNumber)?.doubleValue,
              let upper = (value?["max"] as? NSNumber)?.doubleValue,
              let now = (value?["now"] as? NSNumber)?.doubleValue,
              now.isFinite, upper > lower, (upper - lower).isFinite {
      let position = (min(upper, max(lower, now)) - lower) / (upper - lower)
      accessibilityValue = position.formatted(.percent.precision(.fractionLength(0)))
    } else {
      accessibilityValue = nil
    }
  }

  // The outside layout may reserve a larger hit region than the visible UIButton.
  var expandsHitTarget = false

  override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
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
