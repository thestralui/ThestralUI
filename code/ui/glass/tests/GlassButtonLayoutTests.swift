import UIKit

@main
struct GlassButtonLayoutTests {
  @MainActor
  static func main() {
    var choice = UIButton.Configuration.filled()
    let footnote = UIFont.preferredFont(forTextStyle: .footnote)
    choice.setGlassTitle("Filters", leadingSymbol: "slider.horizontal.3", dotted: false, font: footnote)
    let filtersTitle = NSAttributedString(choice.attributedTitle!)
    precondition(choice.hasGlassTitle && filtersTitle.string.hasSuffix("Filters"))
    precondition(filtersTitle.attribute(.attachment, at: 0, effectiveRange: nil) is NSTextAttachment)
    choice.setGlassTitle("Relevant cinemas", leadingSymbol: nil, dotted: true, font: footnote)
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

    var chip = UIButton.Configuration.tinted()
    chip.cornerStyle = .capsule
    chip.buttonSize = .small
    chip.title = "All trips"
    chip.image = UIImage(systemName: "chevron.down")
    chip.imagePadding = 5
    chip.imagePlacement = .trailing
    let filter = GlassControlButton(type: .system)
    filter.setGlassConfiguration(chip)
    let referenceChip = UIButton(configuration: chip)
    window.addSubview(filter)
    window.addSubview(referenceChip)
    precondition(filter.glassContentSize(availableWidth: 0, circle: false) == referenceChip.intrinsicContentSize)
    let bookmark = GlassControlButton(type: .system)
    let host = UIView(frame: CGRect(x: 0, y: 0, width: 100, height: 44))
    window.addSubview(host)
    let stock = UIButton(configuration: .filled())
    stock.setTitle("Continue", for: .normal)
    host.addSubview(stock)
    stock.translatesAutoresizingMaskIntoConstraints = false
    NSLayoutConstraint.activate([
      stock.centerXAnchor.constraint(equalTo: host.centerXAnchor),
      stock.centerYAnchor.constraint(equalTo: host.centerYAnchor),
    ])
    host.layoutIfNeeded()
    let centered = host.centeredControlFrame(stock.intrinsicContentSize)
    let scale = host.traitCollection.displayScale
    func pixelOrigin(_ frame: CGRect) -> CGPoint {
      CGPoint(x: (frame.minX * scale).rounded(), y: (frame.minY * scale).rounded())
    }
    precondition(scale > 0 && centered.size == stock.frame.size &&
                 pixelOrigin(centered) == pixelOrigin(stock.frame),
                 "Centered button \(centered) differs from UIKit \(stock.frame)")
    // A React Native layout round trip stores even an integral pixel width
    // in a single-precision point value. Compare the actual UIKit title too.
    let bridgedWidth = CGFloat(Float(stock.intrinsicContentSize.width))
    let bridge = UIView(frame: CGRect(x: 0, y: 0, width: bridgedWidth, height: 44))
    host.addSubview(bridge)
    let action = GlassControlButton(type: .system)
    bridge.addSubview(action)
    var filled = UIButton.Configuration.filled()
    filled.title = "Continue"
    action.setGlassConfiguration(filled)
    action.frame = bridge.centeredControlFrame(
      CGSize(width: bridge.bounds.width, height: stock.intrinsicContentSize.height))
    action.layoutIfNeeded()
    precondition(action.bounds.size == stock.bounds.size)
    func titleOrigin(_ button: UIButton) -> CGPoint {
      let label = button.titleLabel!
      return pixelOrigin(label.convert(label.bounds, to: button))
    }
    precondition(titleOrigin(action) == titleOrigin(stock))
    // Yoga rounds absolute edges to the display grid before subtracting
    // those Float coordinates. A centered child loses a different number
    // of bits than a width converted in isolation.
    let edge = Float(host.bounds.midX + window.bounds.width / 2)
    let yogaWidth = CGFloat(Float(CGFloat(edge) + stock.intrinsicContentSize.width) - edge)
    bridge.bounds.size.width = yogaWidth
    action.frame = bridge.centeredControlFrame(CGSize(width: yogaWidth, height: stock.intrinsicContentSize.height))
    action.layoutIfNeeded()
    precondition(action.bounds.size == stock.bounds.size && titleOrigin(action) == titleOrigin(stock))
    bridge.bounds.size.width = 320
    let stretched = bridge.centeredControlFrame(
      CGSize(width: bridge.bounds.width, height: 34 + 1 / scale),
      intrinsicWidth: stock.intrinsicContentSize.width)
    precondition(stretched.midY == bridge.bounds.midY && stretched.width == bridge.bounds.width)
    let intrinsic = host.centeredControlFrame(stock.intrinsicContentSize,
                                             intrinsicWidth: stock.intrinsicContentSize.width)
    precondition(intrinsic == centered)
    bridge.removeFromSuperview()
    stock.removeFromSuperview()
    host.addSubview(bookmark)
    for symbol in ["bookmark", "chevron.right", "phone", "arrow.triangle.turn.up.right.diamond"] {
      var compact = UIButton.Configuration.prominentGlass()
      compact.buttonSize = .small
      compact.image = UIImage(systemName: symbol)
      bookmark.setGlassConfiguration(compact)
      let reference = UIButton(configuration: compact)
      let ideal = reference.sizeThatFits(UIView.layoutFittingExpandedSize)
      let frame = bookmark.glassContentSize(availableWidth: host.bounds.width, circle: false)
      precondition(frame == ideal)
      bookmark.frame = CGRect(x: host.bounds.midX - frame.width / 2, y: host.bounds.midY - frame.height / 2,
                              width: frame.width, height: frame.height)
      bookmark.expandsHitTarget = true
      for edge in [CGPoint(x: 1, y: 1), CGPoint(x: 50, y: 43), CGPoint(x: 99, y: 22)] {
        precondition(host.hitTest(edge, with: nil) === bookmark)
      }
      precondition(bookmark.accessibilityFrame == UIAccessibility.convertToScreenCoordinates(host.bounds, in: host))
    }
    bookmark.setControlActions([["name":"save", "label":"Save for later"], ["name":"Remove"]]) { _ in }
    precondition(bookmark.accessibilityCustomActions?.map(\.name) == ["Save for later", "Remove"])
    bookmark.setControlActions(nil) { _ in preconditionFailure("Action survived reuse") }
    precondition(bookmark.accessibilityCustomActions == nil)
    bookmark.setControlRole("link")
    precondition(bookmark.accessibilityTraits.contains(.link) && !bookmark.accessibilityTraits.contains(.button))
    bookmark.setControlRole("button")
    precondition(bookmark.accessibilityTraits.contains(.button) && !bookmark.accessibilityTraits.contains(.link))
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
    var tint = photoAction.glassConfiguration(prominent: false, tint: photoTint, foreground: .white)
    tint.title = "View gallery"
    photoAction.setGlassConfiguration(tint)
    for _ in 0..<3 {
      for pressed in [false, true] {
        photoAction.isHighlighted = pressed
        photoAction.updateConfiguration()
        precondition(photoAction.configuration?.baseBackgroundColor == photoTint)
      }
      photoAction.cancelTracking(with: nil)
      precondition(photoAction.configuration?.baseBackgroundColor == photoTint)
    }
    photoAction.isEnabled = false
    precondition(photoAction.configuration?.baseBackgroundColor == photoTint)
    tint.baseBackgroundColor = .systemIndigo
    photoAction.setGlassConfiguration(tint)
    photoAction.isEnabled = true
    precondition(photoAction.configuration?.baseBackgroundColor == .systemIndigo)
    for category: UIContentSizeCategory in [.large, .accessibilityExtraExtraExtraLarge] {
      window.traitOverrides.preferredContentSizeCategory = category
      window.updateTraitsIfNeeded()
      for rtl in [false, true] {
        for name in ["house", "bookmark", "magnifyingglass", "rectangle.grid.1x2", "chevron.down", "chevron.right", "chevron.left"] {
          for requested: CGFloat? in [nil, 14, 23, 200] {
            let reference = UIButton(type: .system)
            window.addSubview(reference)
            var configuration = UIButton.Configuration.glass()
            configuration.image = UIImage(systemName: name)
            configuration.imagePlacement = .trailing
            configuration.preferredSymbolConfigurationForImage = requested.map { .init(pointSize: $0) }
            for title in [nil, rtl ? "شاهد كل العروض" : "See all offers"] as [String?] {
              configuration.title = title
              reference.configuration = configuration
              bookmark.setGlassConfiguration(configuration)
              for side: CGFloat in [44, 60, 100] {
                for control in [reference, bookmark] {
                  control.semanticContentAttribute = rtl ? .forceRightToLeft : .forceLeftToRight
                  control.bounds.size = CGSize(width: side, height: side)
                  control.updateConfiguration()
                  control.layoutIfNeeded()
                }
                precondition(reference.imageView?.image?.size == bookmark.imageView?.image?.size)
                precondition(reference.imageView?.bounds == bookmark.imageView?.bounds)
                precondition(reference.configuration?.preferredSymbolConfigurationForImage ==
                  bookmark.configuration?.preferredSymbolConfigurationForImage)
                let expected = reference.sizeThatFits(UIView.layoutFittingExpandedSize)
                let natural = bookmark.glassContentSize(availableWidth: .zero, circle: false)
                precondition(natural == expected)
                let circle = bookmark.glassContentSize(availableWidth: side, circle: true)
                precondition(circle.width == circle.height && circle.height == max(natural.width, natural.height))
              }
            }
            reference.removeFromSuperview()
          }
        }
      }
    }
    print("UIKit fitting, accessibility targets, template symbols, local values and RTL layout passed.")
  }
}
