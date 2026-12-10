import UIKit

/// UIKit keeps scroll content beneath the navigation bar. Give assistive input
/// the exposed part of the button when the bar intercepts its usual activation point.
final class GlassControlButton: UIButton {
  private var restingConfiguration: UIButton.Configuration?
  private var highlightedTint: UIColor?
  private var symbolInk: UIColor?
  var authoredConfiguration: UIButton.Configuration? { restingConfiguration ?? configuration }

  func setGlassConfiguration(_ base: UIButton.Configuration, highlightedTint: UIColor?, symbolInk: UIColor? = nil) {
    self.highlightedTint = highlightedTint
    self.symbolInk = symbolInk
    restingConfiguration = highlightedTint != nil || symbolInk != nil ? base : nil
    configuration = configurationForContact(base)
    titleLabel?.adjustsFontForContentSizeCategory = true
  }

  private func configurationForContact(_ base: UIButton.Configuration) -> UIButton.Configuration {
    var resolved = base
    // Glass can recolor a template symbol after its image color transformer runs.
    // Keep the native symbol and substitute its authored ink only while enabled.
    if isEnabled, let symbolInk, let image = base.image {
      resolved.image = image.withTintColor(symbolInk.resolvedColor(with: traitCollection), renderingMode: .alwaysOriginal)
    }
    if isEnabled, isHighlighted, let highlightedTint {
      resolved.baseBackgroundColor = highlightedTint
      resolved.background.backgroundColor = highlightedTint
      resolved.background.backgroundColorTransformer = UIConfigurationColorTransformer { _ in highlightedTint }
    }
    return resolved
  }

  override var isHighlighted: Bool {
    didSet {
      if oldValue != isHighlighted, let restingConfiguration {
        configuration = configurationForContact(restingConfiguration)
      }
    }
  }

  override var isEnabled: Bool {
    didSet {
      if oldValue != isEnabled, let restingConfiguration {
        configuration = configurationForContact(restingConfiguration)
      }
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

  var compactHeight: CGFloat?
  var compactWidth: CGFloat?
  var minimumTitleInset: CGFloat?
  var compactLeadingInset: CGFloat?
  var compactTrailingInset: CGFloat?
  var contentSizeCategory: UIContentSizeCategory?
  private var usesCompactLayout: Bool {
    compactHeight.map { $0.isFinite && $0 > 0 } == true &&
      !(contentSizeCategory ?? traitCollection.preferredContentSizeCategory).isAccessibilityCategory
  }

  func applyCompactInsets(to configuration: inout UIButton.Configuration) {
    guard configuration.hasGlassTitle else { return }
    var insets = configuration.contentInsets
    let minimum = minimumTitleInset ?? min(insets.leading, insets.trailing)
    if usesCompactLayout {
      insets.top = .zero
      insets.bottom = .zero
    }
    insets.leading = max(minimum, compactLeadingInset ?? (usesCompactLayout ? minimum : insets.leading))
    insets.trailing = max(minimum, compactTrailingInset ?? (usesCompactLayout ? minimum : insets.trailing))
    configuration.contentInsets = insets
  }

  func compactFrame(in host: CGRect, circle: Bool = false) -> CGRect {
    guard usesCompactLayout, let compactHeight, let configuration else { return host }
    if !configuration.hasGlassTitle {
      guard configuration.image != nil else { return host }
      let side = min(compactHeight, host.width, host.height)
      let width = circle ? side : compactWidth.flatMap { $0.isFinite && $0 > 0 ? min(host.width, $0) : nil } ?? side
      return CGRect(x: host.midX - width / 2, y: host.midY - side / 2, width: width, height: side)
    }
    let insets = configuration.contentInsets
    let symbolWidth = configuration.image.map { image in
      (image.applyingSymbolConfiguration(configuration.preferredSymbolConfigurationForImage ?? .unspecified)?.size.width ?? image.size.width) + configuration.imagePadding
    } ?? 0
    let stacked = configuration.imagePlacement == .top || configuration.imagePlacement == .bottom
    let available = max(PlatformLayout.minimumFittingDimension, host.width - insets.leading - insets.trailing - (stacked ? 0 : symbolWidth))
    let textHeight = titleLabel?.sizeThatFits(CGSize(width: available, height: .greatestFiniteMagnitude)).height ?? .zero
    let imageHeight = configuration.image?.size.height ?? .zero
    let contentHeight = stacked ? textHeight + imageHeight + configuration.imagePadding : max(textHeight, imageHeight)
    let height = min(host.height, max(compactHeight, ceil(contentHeight + insets.top + insets.bottom)))
    return CGRect(x: host.minX, y: host.midY - height / 2, width: host.width, height: height)
  }

  override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
    if usesCompactLayout, let host = superview {
      return host.bounds.contains(convert(point, to: host))
    }
    return super.point(inside: point, with: event)
  }

  override var accessibilityFrame: CGRect {
    get {
      let original: CGRect
      if usesCompactLayout, let host = superview {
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

  mutating func setGlassTitle(_ text: String?, leadingSymbol: String?, dotted: Bool, font: UIFont, ink: UIColor) {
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
      attachment.image = symbol.withTintColor(ink, renderingMode: .alwaysOriginal)
      attachment.bounds = CGRect(x: 0, y: (font.capHeight - symbol.size.height) / 2, width: symbol.size.width, height: symbol.size.height)
      let prefix = NSMutableAttributedString(attachment: attachment)
      prefix.append(NSAttributedString(string: "\u{00A0}", attributes: [.font: font]))
      label.insert(prefix, at: 0)
    }
    attributedTitle = AttributedString(label)
  }
}

extension UIButton {
  func glassSymbolConfiguration(
    for image: UIImage, preferredPointSize: CGFloat?, iconOnly: Bool,
    traits: UITraitCollection, titleFont: UIFont? = nil, disclosure: Bool = false
  ) -> UIImage.SymbolConfiguration {
    let body = UIFont.preferredFont(forTextStyle: .body, compatibleWith: traits)
    let points = preferredPointSize.flatMap { $0.isFinite && $0 > 0 ? $0 : nil } ?? body.pointSize
    if !iconOnly, let titleFont {
      let requested = preferredPointSize.flatMap { $0.isFinite && $0 > 0 ? $0 : nil } ?? titleFont.pointSize
      let points = disclosure ? min(requested, titleFont.pointSize) : requested
      let role = UIImage.SymbolConfiguration(font: titleFont.withSize(points))
      if disclosure, let glyph = image.applyingSymbolConfiguration(role) {
        let extent = max(glyph.size.width, glyph.size.height)
        // The vertical span of a sideways disclosure sits inside the lowercase ink.
        let limit = glyph.size.height > glyph.size.width
          ? titleFont.xHeight * PlatformLayout.directionalDisclosureXHeight
          : titleFont.xHeight
        if extent > limit {
          return UIImage.SymbolConfiguration(font: titleFont.withSize(points * limit / extent))
        }
      }
      return role
    }
    let preferred = UIImage.SymbolConfiguration(pointSize: points)
    guard iconOnly, bounds.width > 0, bounds.height > 0,
          let glyph = image.applyingSymbolConfiguration(preferred), glyph.size.width > 0, glyph.size.height > 0 else {
      return preferred
    }
    let margins = directionalLayoutMargins
    let width = max(PlatformLayout.minimumFittingDimension, bounds.width - margins.leading - margins.trailing)
    let height = max(PlatformLayout.minimumFittingDimension, bounds.height - margins.top - margins.bottom)
    let scale = min(1, width / glyph.size.width, height / glyph.size.height)
    return scale == 1 ? preferred : UIImage.SymbolConfiguration(pointSize: points * scale)
  }

  func glassContentSize(availableWidth: CGFloat, circle: Bool,
                        preferredWidthInLayout: CGFloat? = nil) -> CGSize {
    if let configuration, configuration.image != nil, !configuration.hasGlassTitle {
      // The symbol fits the host. Feeding its fitted dimensions back to Yoga would
      // make each glyph choose its own touch target as Dynamic Type changes.
      return CGSize(width: PlatformLayout.minimumHitTarget, height: PlatformLayout.minimumHitTarget)
    }
    let ideal = sizeThatFits(UIView.layoutFittingExpandedSize)
    let width = max(PlatformLayout.minimumHitTarget, ceil(ideal.width))
    if circle {
      let side = max(PlatformLayout.minimumHitTarget, ceil(ideal.height))
      return CGSize(width: side, height: side)
    }
    // Yoga can constrain a localized title to less than its preferred width.
    // Keep its ideal width for future layouts, and measure its height at the allocated width.
    // A new title first proposes its preferred width to Yoga. Wrapping it at the
    // previous title’s width can briefly make a single-line button hundreds of points tall.
    let widthApplied = preferredWidthInLayout == nil || preferredWidthInLayout == width
    let constrained = widthApplied && availableWidth > 0 && availableWidth < width
    let fitted = constrained ? sizeThatFits(CGSize(width: availableWidth, height: .greatestFiniteMagnitude)) : ideal
    return CGSize(width: width, height: max(PlatformLayout.minimumHitTarget, ceil(fitted.height)))
  }
}
