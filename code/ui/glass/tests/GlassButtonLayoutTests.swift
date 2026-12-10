import UIKit

@main
struct GlassButtonLayoutTests {
  @MainActor
  static func main() {
    var choice = UIButton.Configuration.filled()
    let footnote = UIFont.preferredFont(forTextStyle: .footnote)
    choice.setGlassTitle("Filters", leadingSymbol: "slider.horizontal.3", dotted: false, font: footnote, ink: .label)
    let filtersTitle = NSAttributedString(choice.attributedTitle!)
    precondition(choice.hasGlassTitle && filtersTitle.string.hasSuffix("Filters"))
    precondition(filtersTitle.attribute(.attachment, at: 0, effectiveRange: nil) is NSTextAttachment)
    choice.setGlassTitle("Relevant cinemas", leadingSymbol: nil, dotted: true, font: footnote, ink: .label)
    let sortTitle = NSAttributedString(choice.attributedTitle!)
    let dotted: NSUnderlineStyle = [.single, .patternDot]
    precondition(sortTitle.string == "Relevant cinemas" && sortTitle.attribute(.underlineStyle, at: 0, effectiveRange: nil) as? Int == dotted.rawValue)
    let window = UIWindow()
    window.traitOverrides.preferredContentSizeCategory = .large
    let button = UIButton(type: .system)
    window.addSubview(button)
    button.center = CGPoint(x: 180, y: 240)
    button.updateTraitsIfNeeded()
    var config: UIButton.Configuration = .glass()
    config.title = "Discover the restaurants around you"
    config.image = UIImage(systemName: "arrow.right")
    config.titleLineBreakMode = .byWordWrapping
    button.configuration = config
    button.titleLabel?.numberOfLines = 0

    let wide = button.glassContentSize(availableWidth: 390, circle: false)
    let narrow = button.glassContentSize(availableWidth: 160, circle: false)
    precondition(narrow.width == wide.width)
    precondition(narrow.height > wide.height)
    precondition(button.glassContentSize(availableWidth: wide.width, circle: false) == wide)
    let round = button.glassContentSize(availableWidth: 44, circle: true)
    precondition(round.height == round.width && round.width >= 44)
    let largeButton = UIButton(type: .system)
    window.addSubview(largeButton)
    largeButton.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
    largeButton.updateTraitsIfNeeded()
    var largeConfig = config
    let largeFont = UIFont.preferredFont(forTextStyle: .body, compatibleWith: largeButton.traitCollection)
    largeConfig.titleTextAttributesTransformer = .init { attributes in
      var result = attributes
      result.font = largeFont
      return result
    }
    largeButton.configuration = largeConfig
    largeButton.titleLabel?.numberOfLines = 0
    let unwrapped = largeButton.glassContentSize(availableWidth: 0, circle: false)
    let wrapped = largeButton.glassContentSize(availableWidth: 390, circle: false)
    let narrower = largeButton.glassContentSize(availableWidth: 160, circle: false)
    precondition(unwrapped.width > 390 && unwrapped.width == wrapped.width && wrapped.width == narrower.width)
    precondition(narrower.height > wrapped.height && wrapped.height > unwrapped.height)
    precondition(largeButton.glassContentSize(availableWidth: unwrapped.width, circle: false) == unwrapped)
    let proposal = largeButton.glassContentSize(availableWidth: 44, circle: false, preferredWidthInLayout: 44)
    let previousTitle = largeButton.glassContentSize(availableWidth: 160, circle: false, preferredWidthInLayout: 160)
    let allocated = largeButton.glassContentSize(availableWidth: 160, circle: false, preferredWidthInLayout: proposal.width)
    print("Initial width proposal", proposal, "previous title width", previousTitle, "natural", unwrapped, "actual constrained layout", allocated)
    guard proposal == unwrapped, previousTitle == unwrapped, allocated == narrower else {
      print("The provisional host width affected the intrinsic height or the final width stopped wrapping")
      exit(EXIT_FAILURE)
    }

    let compact = GlassControlButton(type: .system)
    let host = UIView(frame: CGRect(x: 0, y: 0, width: 100, height: 44))
    window.addSubview(host)
    host.addSubview(compact)
    compact.updateTraitsIfNeeded()
    var compactConfiguration = UIButton.Configuration.prominentGlass()
    compactConfiguration.imagePlacement = .trailing
    compactConfiguration.title = "Explore now"
    compactConfiguration.image = UIImage(systemName: "chevron.right")
    compactConfiguration.imagePadding = 4
    let actionFont = UIFont.systemFont(ofSize: 12, weight: .semibold)
    compactConfiguration.preferredSymbolConfigurationForImage = compact.glassSymbolConfiguration(
      for: compactConfiguration.image!, preferredPointSize: 14, iconOnly: false,
      traits: compact.traitCollection, titleFont: actionFont, disclosure: true)
    compactConfiguration.titleTextAttributesTransformer = .init { attributes in
      var output = attributes
      output.font = actionFont
      return output
    }
    let systemInsets = compactConfiguration.contentInsets
    compact.applyCompactInsets(to: &compactConfiguration)
    precondition(compactConfiguration.contentInsets == systemInsets)
    // The render regression passes these space-token rungs through the JS bridge.
    let space: [String: CGFloat] = ["0": 0, "2": 8, "3": 12]
    compact.minimumTitleInset = space["2"]
    compact.compactHeight = 26
    compact.applyCompactInsets(to: &compactConfiguration)
    precondition(compactConfiguration.contentInsets.leading == space["2"])
    precondition(compactConfiguration.contentInsets.trailing == space["2"])
    compactConfiguration.titleLineBreakMode = .byWordWrapping
    compact.configuration = compactConfiguration
    compact.titleLabel?.numberOfLines = 0
    compact.frame = compact.compactFrame(in: host.bounds)
    compact.layoutIfNeeded()
    precondition(compact.frame == CGRect(x: 0, y: 9, width: 100, height: 26))
    compact.setNeedsLayout()
    compact.layoutIfNeeded()
    let line = compact.titleLabel!.attributedText!
    precondition(compact.titleLabel!.bounds.width >= floor(line.size().width))
    precondition(compact.glassContentSize(availableWidth: 100, circle: false).width <= 100)
    for edge in [CGPoint(x: 50, y: 1), CGPoint(x: 50, y: 43)] {
      precondition(host.hitTest(edge, with: nil) === compact)
    }
    precondition(compact.accessibilityFrame == UIAccessibility.convertToScreenCoordinates(host.bounds, in: host))
    compact.compactLeadingInset = space["3"]
    compact.compactTrailingInset = space["3"]
    compact.applyCompactInsets(to: &compactConfiguration)
    precondition(compactConfiguration.contentInsets.leading == space["3"] && compactConfiguration.contentInsets.trailing == space["3"])
    compact.compactLeadingInset = space["0"]
    compact.applyCompactInsets(to: &compactConfiguration)
    precondition(compactConfiguration.contentInsets.leading == space["2"] && compactConfiguration.contentInsets.trailing == space["3"])
    compact.contentSizeCategory = .accessibilityExtraExtraExtraLarge
    precondition(compact.compactFrame(in: host.bounds) == host.bounds)
    print("Compact title fits the 100 by 26 capsule. The 44 point hit and accessibility areas and accessibility-size expansion passed.")

    let bookmark = GlassControlButton(type: .system)
    let photoHost = UIView(frame: CGRect(origin: .zero, size: CGSize(width: 44, height: 44)))
    window.addSubview(photoHost)
    photoHost.addSubview(bookmark)
    bookmark.updateTraitsIfNeeded()
    var glass = UIButton.Configuration.glass()
    glass.image = UIImage(systemName: "bookmark")
    bookmark.configuration = glass
    bookmark.compactHeight = 32
    bookmark.frame = bookmark.compactFrame(in: photoHost.bounds)
    precondition(bookmark.frame == CGRect(x: 6, y: 6, width: 32, height: 32))
    precondition(photoHost.hitTest(CGPoint(x: 1, y: 1), with: nil) === bookmark)
    precondition(bookmark.accessibilityFrame == UIAccessibility.convertToScreenCoordinates(photoHost.bounds, in: photoHost))
    photoHost.frame.size.width = 48
    bookmark.compactHeight = 40
    bookmark.compactWidth = 48
    bookmark.frame = bookmark.compactFrame(in: photoHost.bounds)
    precondition(bookmark.frame == CGRect(x: 0, y: 2, width: 48, height: 40))
    precondition(photoHost.hitTest(CGPoint(x: 47, y: 43), with: nil) === bookmark)
    precondition(bookmark.accessibilityFrame == UIAccessibility.convertToScreenCoordinates(photoHost.bounds, in: photoHost))
    precondition(bookmark.compactFrame(in: photoHost.bounds, circle: true).width == 40)
    bookmark.contentSizeCategory = .accessibilityExtraExtraExtraLarge
    precondition(bookmark.compactFrame(in: photoHost.bounds) == photoHost.bounds)
    bookmark.setControlValue(["text": "١٢٣", "min": 10, "max": 18, "now": 12])
    precondition(bookmark.accessibilityValue == "١٢٣")
    bookmark.setControlValue(["min": 10, "max": 18, "now": 12])
    precondition(bookmark.accessibilityValue == 0.25.formatted(.percent))
    bookmark.setControlValue(["min": 0, "max": 0, "now": 0])
    precondition(bookmark.accessibilityValue == nil)
    bookmark.setControlValue(["text": "124"])
    bookmark.setControlValue(nil)
    precondition(bookmark.accessibilityValue == nil)
    let photoAction = GlassControlButton(type: .system)
    let photoTint = UIColor(white: 0.18, alpha: 0.7)
    var tint = photoAction.glassConfiguration(prominent: false, tint: photoTint, foreground: .white, materialBackground: photoTint)
    precondition(tint.background.backgroundColor == photoTint, "Photo material lost its resting tint")
    let ordinary = photoAction.glassConfiguration(prominent: false, tint: photoTint, foreground: .white)
    precondition(ordinary.background.backgroundColor != photoTint)
    let prominent = photoAction.glassConfiguration(prominent: true, tint: photoTint, foreground: .white, materialBackground: photoTint)
    precondition(prominent.background.backgroundColor != photoTint)
    tint.title = "View gallery"
    tint.baseBackgroundColor = UIColor.gray.withAlphaComponent(0.7)
    photoAction.setGlassConfiguration(tint, highlightedTint: .black)
    for _ in 0..<3 {
      photoAction.isHighlighted = true
      precondition(photoAction.configuration?.baseBackgroundColor == .black)
      precondition(photoAction.configuration?.background.backgroundColorTransformer?(.white) == .black)
      photoAction.isHighlighted = false
      precondition(photoAction.configuration?.baseBackgroundColor == tint.baseBackgroundColor)
      precondition(photoAction.configuration?.background.backgroundColor == photoTint)
    }
    photoAction.isHighlighted = true
    photoAction.cancelTracking(with: nil)
    precondition(!photoAction.isHighlighted && photoAction.configuration?.baseBackgroundColor == tint.baseBackgroundColor)
    photoAction.isHighlighted = true
    photoAction.isEnabled = false
    precondition(photoAction.configuration?.baseBackgroundColor == tint.baseBackgroundColor)
    photoAction.isHighlighted = false
    photoAction.isEnabled = true
    tint.baseBackgroundColor = .systemIndigo
    photoAction.isHighlighted = true
    photoAction.setGlassConfiguration(tint, highlightedTint: .black)
    precondition(photoAction.configuration?.baseBackgroundColor == .black)
    photoAction.isHighlighted = false
    precondition(photoAction.configuration?.baseBackgroundColor == .systemIndigo)
    photoAction.setGlassConfiguration(tint, highlightedTint: nil)
    photoAction.isHighlighted = true
    precondition(photoAction.configuration?.baseBackgroundColor == .systemIndigo)
    photoAction.isHighlighted = false
    photoAction.setGlassConfiguration(ordinary, highlightedTint: nil)
    precondition(photoAction.configuration?.background.backgroundColor != photoTint)
    photoAction.removeFromSuperview()
    photoHost.addSubview(photoAction)
    photoAction.setGlassConfiguration(tint, highlightedTint: .black)
    precondition(photoAction.configuration?.background.backgroundColor == photoTint)
    print("An explicit overlay material keeps its resting tint through press, reset and remount.")
    print("The optional system press tint restores the current resting material after repeated contact, cancellation and disabling.")
    print("Localized action values, constrained AX5 wrapping and a 48 by 40 icon inside a 48 by 44 hit target passed.")

    let inlineImage = UIImage(systemName: "chevron.right")!
    for weight: UIFont.Weight in [.regular, .bold] {
      for size: CGFloat in [11, 16, 27] {
        let titleFont = UIFont.systemFont(ofSize: size, weight: weight)
        for name in ["chevron.down", "chevron.right", "chevron.left"] {
          let image = UIImage(systemName: name)!
          for request: CGFloat? in [nil, 14] {
            let disclosure = button.glassSymbolConfiguration(for: image, preferredPointSize: request, iconOnly: false, traits: button.traitCollection, titleFont: titleFont, disclosure: true)
            let glyph = image.applyingSymbolConfiguration(disclosure)!
            precondition(max(glyph.size.width, glyph.size.height) <= ceil(titleFont.xHeight) + 1, "Trailing disclosure exceeds the label x-height: " + name)
            if name != "chevron.down", request == nil {
              let target = titleFont.xHeight * PlatformLayout.directionalDisclosureXHeight
              precondition(abs(glyph.size.height - target) <= 1, "Sideways disclosure does not fit the lowercase role: " + name)
            }
          }
        }
        for override: CGFloat? in [nil, 14] {
          let actual = button.glassSymbolConfiguration(for: inlineImage, preferredPointSize: override, iconOnly: false, traits: button.traitCollection, titleFont: titleFont)
          let expected = UIImage.SymbolConfiguration(font: titleFont.withSize(override ?? size))
          precondition(actual == expected)
        }
      }
    }
    let inlineFont = UIFont.systemFont(ofSize: 12)
    for rtl in [false, true] {
      let control = UIButton(type: .system)
      control.semanticContentAttribute = rtl ? .forceRightToLeft : .forceLeftToRight
      let icon = UIImage(systemName: rtl ? "chevron.left" : "chevron.right")!
      var configuration = UIButton.Configuration.glass()
      configuration.title = rtl ? "شاهد كل العروض" : "See all offers"
      configuration.titleTextAttributesTransformer = .init { attributes in
        var result = attributes
        result.font = inlineFont
        return result
      }
      configuration.image = icon
      configuration.imagePlacement = .trailing
      configuration.preferredSymbolConfigurationForImage = control.glassSymbolConfiguration(
        for: icon, preferredPointSize: nil, iconOnly: false, traits: control.traitCollection,
        titleFont: inlineFont, disclosure: true)
      control.configuration = configuration
      control.frame.size = control.sizeThatFits(UIView.layoutFittingExpandedSize)
      control.layoutIfNeeded()
      let iconFrame = control.imageView!.convert(control.imageView!.bounds, to: control)
      let textFrame = control.titleLabel!.convert(control.titleLabel!.bounds, to: control)
      precondition(abs(iconFrame.height - inlineFont.xHeight) <= 0.7)
      precondition(rtl ? iconFrame.midX < textFrame.midX : iconFrame.midX > textFrame.midX)
    }
    let ax5 = UITraitCollection(preferredContentSizeCategory: .accessibilityExtraExtraExtraLarge)
    let standard = UITraitCollection(preferredContentSizeCategory: .large)
    let touchSize = CGSize(width: PlatformLayout.minimumHitTarget, height: PlatformLayout.minimumHitTarget)
    let quickAction = UIButton(type: .system)
    for traits in [standard, ax5] {
      quickAction.traitOverrides.preferredContentSizeCategory = traits.preferredContentSizeCategory
      for symbol in ["phone", "arrow.triangle.turn.up.right.diamond"] {
        let image = UIImage(systemName: symbol)!
        // A recycled or newly mounted control can start with a larger or empty frame.
        for startingSize in [CGSize.zero, CGSize(width: 123, height: 78), touchSize] {
          quickAction.bounds.size = startingSize
          var action = UIButton.Configuration.glass()
          action.image = image
          action.preferredSymbolConfigurationForImage = quickAction.glassSymbolConfiguration(
            for: image, preferredPointSize: nil, iconOnly: true, traits: traits)
          quickAction.configuration = action
          for circle in [false, true] {
            precondition(quickAction.glassContentSize(availableWidth: startingSize.width, circle: circle) == touchSize,
                         "Icon-only target changed with its symbol or starting bounds: " + symbol)
          }
        }
      }
    }
    for symbol in ["house", "bookmark", "magnifyingglass", "rectangle.grid.1x2"] {
      let image = UIImage(systemName: symbol)!
      for side: CGFloat in [44, 60, 100] {
        button.bounds.size = CGSize(width: side, height: side)
        for traits in [standard, ax5] {
          for requested: CGFloat? in [nil, 23, 200] {
            let fitted = button.glassSymbolConfiguration(for: image, preferredPointSize: requested, iconOnly: true, traits: traits)
            let glyph = image.applyingSymbolConfiguration(fitted)!.size
            let margins = button.directionalLayoutMargins
            precondition(glyph.width <= side - margins.leading - margins.trailing + 1)
            precondition(glyph.height <= side - margins.top - margins.bottom + 1)
          }
        }
      }
      button.bounds.size = CGSize(width: 44, height: 44)
      let titled = button.glassSymbolConfiguration(for: image, preferredPointSize: nil, iconOnly: false, traits: ax5)
      let fitted = button.glassSymbolConfiguration(for: image, preferredPointSize: nil, iconOnly: true, traits: ax5)
      precondition(image.applyingSymbolConfiguration(titled)!.size.width > image.applyingSymbolConfiguration(fitted)!.size.width)
    }
    print("Regular and AX5 symbol sizes passed for 44, 60 and 100 point controls.")
    print("UIKit button sizing passed at 390 and 160 points and for the circular control.")
  }
}
