import UIKit

func navigationTitleLine(_ text: String, font: UIFont, ink: UIColor, disclosure: Bool) -> AttributedString {
  let attributes: [NSAttributedString.Key: Any] = [.font: font, .foregroundColor: ink]
  let line = NSMutableAttributedString(string: text, attributes: attributes)
  if disclosure,
     let symbol = UIImage(systemName: "chevron.down", withConfiguration: UIImage.SymbolConfiguration(font: font.withSize(font.pointSize * 0.78))) {
    let attachment = NSTextAttachment()
    attachment.image = symbol.withTintColor(ink, renderingMode: .alwaysOriginal)
    attachment.bounds = CGRect(x: 0, y: (font.capHeight - symbol.size.height) / 2, width: symbol.size.width, height: symbol.size.height)
    line.append(NSAttributedString(string: "\u{202f}", attributes: attributes))
    let symbolRun = NSMutableAttributedString(attachment: attachment)
    symbolRun.addAttributes(attributes, range: NSRange(location: 0, length: symbolRun.length))
    line.append(symbolRun)
  }
  return AttributedString(line)
}

// The stack reapplies its header configuration during a pop and temporarily removes the title view.
@MainActor
final class NavigationTitleViewBinding {
  private weak var item: UINavigationItem?
  private weak var view: UIView?
  private var observation: NSKeyValueObservation?

  func attach(_ view: UIView, to item: UINavigationItem) {
    if self.item !== item || self.view !== view {
      detach()
      self.item = item
      self.view = view
      observation = item.observe(\.titleView, options: [.new]) { [weak self] item, _ in
        guard item.titleView == nil else { return }
        DispatchQueue.main.async { [weak self, weak item] in
          guard let self, let item, self.item === item, item.titleView == nil else { return }
          item.titleView = self.view
        }
      }
    }
    if item.titleView !== view { item.titleView = view }
  }

  func detach() {
    observation = nil
    if let item, item.titleView === view { item.titleView = nil }
    item = nil
    view = nil
  }
}

struct NavigationInlineFont {
  let base: UIFont
  let style: UIFont.TextStyle
  var maximum: CGFloat?

  func font(in traits: UITraitCollection, fitting limit: CGFloat? = nil) -> UIFont {
    let metrics = UIFontMetrics(forTextStyle: style)
    if let ceiling = [maximum, limit].compactMap({ $0 }).min() {
      return metrics.scaledFont(for: base, maximumPointSize: ceiling, compatibleWith: traits)
    }
    return metrics.scaledFont(for: base, compatibleWith: traits)
  }
}

@MainActor
func observeNavigationTitleSize(in window: UIWindow?, update: @escaping () -> Void) -> (() -> Void)? {
  guard #available(iOS 17.0, *), let window else { return nil }
  let registration = window.registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) {
    (_: UIWindow, _: UITraitCollection) in update()
  }
  return { [weak window] in window?.unregisterForTraitChanges(registration) }
}

// UIKit allocates the inline title the space left by Back and the trailing items.
// Keep the requested fonts so rotation and longer translations can remeasure each line.
final class NavigationInlineTitleView: UIView {
  let headingLabel = UILabel()
  let captionLabel = UILabel()
  private var headingFont = UIFont.preferredFont(forTextStyle: .headline)
  private var captionFont = UIFont.preferredFont(forTextStyle: .caption1)
  private var minimumHeading: CGFloat = .zero
  private var minimumCaption: CGFloat = .zero
  private var leading = false
  private var headingRole = NavigationInlineFont(base: .preferredFont(forTextStyle: .headline), style: .headline)
  private var captionRole = NavigationInlineFont(base: .preferredFont(forTextStyle: .caption1), style: .caption1)
  private var sceneTraits = UITraitCollection.current

  override init(frame: CGRect) {
    super.init(frame: frame)
    isAccessibilityElement = false
    setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
    for label in [headingLabel, captionLabel] {
      label.isAccessibilityElement = true
      label.adjustsFontForContentSizeCategory = true
      label.numberOfLines = 1
      label.lineBreakMode = .byTruncatingTail
      addSubview(label)
    }
    headingLabel.accessibilityTraits.insert(.header)
    showsLargeContentViewer = true
    addInteraction(UILargeContentViewerInteraction())
  }
  required init?(coder: NSCoder) { fatalError("Use init(frame:)") }

  func configure(title: String, subtitle: String?, heading: NavigationInlineFont, caption: NavigationInlineFont,
                 traits: UITraitCollection, ink: UIColor, leading: Bool) {
    sceneTraits = traits
    headingRole = heading
    captionRole = caption
    headingFont = heading.font(in: traits)
    captionFont = caption.font(in: traits)
    minimumHeading = min(heading.base.pointSize, headingFont.pointSize)
    minimumCaption = min(caption.base.pointSize, captionFont.pointSize)
    if #available(iOS 17.0, *) {
      for label in [headingLabel, captionLabel] {
        label.traitOverrides.preferredContentSizeCategory = traits.preferredContentSizeCategory
        label.updateTraitsIfNeeded()
      }
    }
    headingLabel.text = title
    headingLabel.textColor = ink
    captionLabel.text = subtitle
    captionLabel.textColor = ink.withAlphaComponent(0.78)
    captionLabel.isHidden = subtitle?.isEmpty != false
    accessibilityElements = captionLabel.isHidden ? [headingLabel] : [headingLabel, captionLabel]
    self.leading = leading
    largeContentTitle = [title, subtitle].compactMap { $0 }.joined(separator: "\n")
    invalidateIntrinsicContentSize()
    setNeedsLayout()
  }

  private func width(_ text: String?, font: UIFont) -> CGFloat {
    ceil(((text ?? "") as NSString).size(withAttributes: [.font: font]).width)
  }

  private var navigationBar: UINavigationBar? {
    var ancestor = superview
    while let view = ancestor {
      if let bar = view as? UINavigationBar { return bar }
      ancestor = view.superview
    }
    return nil
  }

  override var intrinsicContentSize: CGSize {
    let captionHeight = captionLabel.isHidden ? .zero : ceil(captionFont.lineHeight) + PlatformLayout.titleLineGap
    let height = ceil(headingFont.lineHeight) + captionHeight
    return CGSize(width: max(width(headingLabel.text, font: headingFont), width(captionLabel.text, font: captionFont)),
                  height: navigationBar.map { $0.bounds.height > 0 ? min(height, $0.bounds.height) : height } ?? height)
  }

  override func sizeThatFits(_ proposed: CGSize) -> CGSize {
    let natural = intrinsicContentSize
    return CGSize(width: proposed.width > 0 ? min(natural.width, proposed.width) : natural.width,
                  height: proposed.height > 0 ? min(natural.height, proposed.height) : natural.height)
  }

  private func fittingFont(_ font: UIFont, for label: UILabel, minimum: CGFloat) -> UIFont {
    let requestedWidth = width(label.text, font: font)
    guard requestedWidth > bounds.width, bounds.width > 0 else { return font }
    // Optical sizing and Arabic shaping change advances as the point size changes.
    var lower = minimum
    var upper = font.pointSize
    let pixel = 1 / max(1, traitCollection.displayScale)
    while upper - lower > pixel {
      let middle = (lower + upper) / 2
      if width(label.text, font: font.withSize(middle)) <= bounds.width {
        lower = middle
      } else { upper = middle }
    }
    return font.withSize(lower)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard bounds.width > 0, bounds.height > 0 else { return }
    let alignment: NSTextAlignment = leading ? (effectiveUserInterfaceLayoutDirection == .rightToLeft ? .right : .left) : .center
    headingLabel.textAlignment = alignment
    captionLabel.textAlignment = alignment
    var heading = headingFont
    var caption = captionFont
    var availableHeight = bounds.height
    if let bar = navigationBar, bar.bounds.height > 0 {
      let center = convert(CGPoint(x: bounds.midX, y: bounds.midY), to: bar).y
      let centeredHeight = 2 * min(center - bar.bounds.minY, bar.bounds.maxY - center)
      availableHeight = min(availableHeight, centeredHeight > 0 ? centeredHeight : bar.bounds.height)
    }
    let gap = captionLabel.isHidden ? .zero : PlatformLayout.titleLineGap
    let lineCount: CGFloat = captionLabel.isHidden ? 1 : 2
    let lineHeight = heading.lineHeight + (captionLabel.isHidden ? 0 : caption.lineHeight)
    if ceil(heading.lineHeight) + (captionLabel.isHidden ? 0 : ceil(caption.lineHeight) + gap) > availableHeight {
      let scale = max(.zero, availableHeight - gap - lineCount) / lineHeight
      heading = heading.withSize(max(minimumHeading, heading.pointSize * scale))
      caption = caption.withSize(max(minimumCaption, caption.pointSize * scale))
    }
    heading = fittingFont(heading, for: headingLabel, minimum: minimumHeading)
    caption = fittingFont(caption, for: captionLabel, minimum: minimumCaption)
    headingLabel.font = headingRole.font(in: sceneTraits, fitting: heading.pointSize)
    captionLabel.font = captionRole.font(in: sceneTraits, fitting: caption.pointSize)
    let headingHeight = ceil(heading.lineHeight)
    let captionHeight = captionLabel.isHidden ? .zero : ceil(caption.lineHeight)
    let start = max(.zero, (bounds.height - headingHeight - gap - captionHeight) / 2)
    headingLabel.frame = CGRect(x: 0, y: start, width: bounds.width, height: headingHeight)
    captionLabel.frame = CGRect(x: 0, y: headingLabel.frame.maxY + gap, width: bounds.width, height: captionHeight)
  }
}

// A navigation title gets the space left between its bar items. Measure its two
// text roles independently so UIKit cannot reflow a location into a third line.
final class NavigationPlainTitleButton: UIButton {
  let heading = UILabel()
  let caption = UILabel()
  private var widthFitting: [(UILabel, NSAttributedString, CGFloat)] = []
  private var fittedWidth: CGFloat?
  private var naturalSize = CGSize.zero

  override init(frame: CGRect) {
    super.init(frame: frame)
    showsLargeContentViewer = true
    addInteraction(UILargeContentViewerInteraction())
    for label in [heading, caption] {
      label.numberOfLines = 1
      label.lineBreakMode = .byTruncatingTail
      label.allowsDefaultTighteningForTruncation = true
      label.isAccessibilityElement = false
      label.isUserInteractionEnabled = false
      addSubview(label)
    }
  }
  required init?(coder: NSCoder) { fatalError("Use init(frame:)") }

  func setLines(title: AttributedString, subtitle: AttributedString?, leading: Bool, maximumHeight: CGFloat = PlatformLayout.minimumHitTarget,
                minimumHeading: CGFloat? = nil, minimumCaption: CGFloat? = nil) {
    heading.attributedText = NSAttributedString(title)
    caption.attributedText = subtitle.map { NSAttributedString($0) }
    let gap: CGFloat = subtitle == nil ? .zero : PlatformLayout.titleLineGap
    let textHeight = heading.intrinsicContentSize.height + (subtitle == nil ? 0 : caption.intrinsicContentSize.height)
    if ceil(textHeight) + gap > maximumHeight {
      // The inline bar cannot grow with Dynamic Type. Keep each role and its symbol
      // on one line, allowing for UIKit's separate rounding of both label heights.
      let scale = max(1, maximumHeight - gap - (subtitle == nil ? 1 : 2)) / textHeight
      for label in [heading, caption] {
        guard let content = label.attributedText else { continue }
        label.attributedText = resized(content, by: scale)
      }
    }
    widthFitting = [(heading, minimumHeading), (caption, minimumCaption)].compactMap { label, minimum in
      guard let content = label.attributedText, content.length > 0, let minimum else { return nil }
      return (label, content, minimum)
    }
    fittedWidth = nil
    naturalSize = currentContentSize
    let alignment: NSTextAlignment = leading ? (effectiveUserInterfaceLayoutDirection == .rightToLeft ? .right : .left) : .center
    heading.textAlignment = alignment
    caption.textAlignment = alignment
    invalidateIntrinsicContentSize()
    setNeedsLayout()
  }

  private func resized(_ content: NSAttributedString, by scale: CGFloat) -> NSAttributedString {
    let fitted = NSMutableAttributedString(attributedString: content)
    content.enumerateAttributes(in: NSRange(location: 0, length: content.length)) { attributes, range, _ in
      if let font = attributes[.font] as? UIFont {
        fitted.addAttribute(.font, value: font.withSize(font.pointSize * scale), range: range)
      }
      if let original = attributes[.attachment] as? NSTextAttachment {
        let symbol = NSTextAttachment()
        symbol.image = original.image
        symbol.bounds = original.bounds.applying(CGAffineTransform(scaleX: scale, y: scale))
        fitted.addAttribute(.attachment, value: symbol, range: range)
      }
    }
    return fitted
  }

  private var currentContentSize: CGSize {
    let title = heading.intrinsicContentSize
    let subtitle = caption.attributedText == nil ? .zero : caption.intrinsicContentSize
    return CGSize(width: ceil(max(title.width, subtitle.width)) + PlatformLayout.titleLineGap,
                  height: ceil(title.height) + (subtitle.height > 0 ? PlatformLayout.titleLineGap + ceil(subtitle.height) : 0))
  }
  override var intrinsicContentSize: CGSize { naturalSize }
  override func sizeThatFits(_ size: CGSize) -> CGSize { intrinsicContentSize }

  override func layoutSubviews() {
    super.layoutSubviews()
    let width = max(0, bounds.width - PlatformLayout.titleLineGap)
    if width > 0, fittedWidth != width {
      fittedWidth = width
      for (label, original, minimum) in widthFitting {
        label.attributedText = original
        guard label.intrinsicContentSize.width > width,
              let font = original.attribute(.font, at: 0, effectiveRange: nil) as? UIFont else { continue }
        var lower = min(minimum, font.pointSize)
        var upper = font.pointSize
        let pixel = 1 / max(1, traitCollection.displayScale)
        while upper - lower > pixel {
          let middle = (lower + upper) / 2
          label.attributedText = resized(original, by: middle / font.pointSize)
          if label.intrinsicContentSize.width <= width { lower = middle } else { upper = middle }
        }
        label.attributedText = resized(original, by: lower / font.pointSize)
      }
    }
    let title = ceil(heading.intrinsicContentSize.height)
    let top = max(0, (bounds.height - currentContentSize.height) / 2)
    heading.frame = CGRect(x: PlatformLayout.titleLineGap / 2, y: top, width: width, height: title)
    caption.frame = CGRect(x: PlatformLayout.titleLineGap / 2, y: top + title + PlatformLayout.titleLineGap, width: width,
                           height: caption.attributedText == nil ? 0 : ceil(caption.intrinsicContentSize.height))
  }
}

@available(iOS 26.0, *)
extension UIButton {
  // A branded navigation item can sit on a dark surface in a light window.
  // Apply the appearance to the control that owns the material and the highlight.
  func navigationGlass(dark: Bool, foreground: UIColor) -> Configuration {
    overrideUserInterfaceStyle = dark ? .dark : .light
    var config = Configuration.glass()
    config.baseForegroundColor = foreground
    config.titleTextAttributesTransformer = UIConfigurationTextAttributesTransformer { [weak self] original in
      var attributes = original
      if let self, self.isEnabled {
        attributes.uiKit.foregroundColor = foreground
      }
      return attributes
    }
    config.imageColorTransformer = UIConfigurationColorTransformer { [weak self] original in
      self?.isEnabled == true ? foreground : original
    }
    return config
  }
}

// UIKit highlights the artwork while the system glass retains its authored tint.
@available(iOS 26.0, *)
final class NavigationTintedItem: UIVisualEffectView, UILargeContentViewerInteractionDelegate {
  let action = UIButton(type: .custom)
  private var appliedTint: UIColor?
  private var spacing: CGFloat = .zero
  private var horizontalInsets: CGFloat = .zero

  init() {
    super.init(effect: nil)
    cornerConfiguration = .capsule()
    contentView.addSubview(action)
    action.showsLargeContentViewer = true
    action.scalesLargeContentImage = true
    action.addInteraction(UILargeContentViewerInteraction(delegate: self))
  }

  required init?(coder: NSCoder) { fatalError("Use init()") }

  func largeContentViewerInteraction(_ interaction: UILargeContentViewerInteraction,
                                     didEndOn item: UILargeContentViewerItem?, at point: CGPoint) {
    guard item === action, action.isEnabled else { return }
    action.sendActions(for: .primaryActionTriggered)
  }

  func configure(tint: UIColor, dark: Bool, content: UIButton.Configuration, highlightedImage: UIImage? = nil, label: String? = nil) {
    overrideUserInterfaceStyle = dark ? .dark : .light
    if appliedTint != tint {
      let glass = UIGlassEffect(style: .regular)
      glass.tintColor = tint
      effect = glass
      appliedTint = tint
    }
    let title = NSMutableAttributedString()
    if let heading = content.attributedTitle { title.append(NSAttributedString(heading)) }
    if let subtitle = content.attributedSubtitle {
      title.append(NSAttributedString(string: "\n"))
      title.append(NSAttributedString(subtitle))
    }
    action.titleLabel?.numberOfLines = content.attributedSubtitle == nil ? 1 : 2
    // An attributed title without a font inherits the last font installed on the label.
    action.titleLabel?.font = .systemFont(ofSize: UIFont.buttonFontSize)
    action.setAttributedTitle(title, for: .normal)
    action.setImage(content.image, for: .normal)
    action.setImage(highlightedImage, for: .highlighted)
    action.largeContentTitle = label
    action.largeContentImage = content.image
    spacing = content.image == nil || title.length == 0 ? 0 : content.imagePadding
    horizontalInsets = content.contentInsets.leading + content.contentInsets.trailing
    setNeedsLayout()
  }

  override func sizeThatFits(_ size: CGSize) -> CGSize {
    let content = action.sizeThatFits(size)
    return CGSize(width: ceil(content.width + spacing + horizontalInsets), height: content.height)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    action.frame = contentView.bounds
    let offset = spacing * (effectiveUserInterfaceLayoutDirection == .rightToLeft ? -0.5 : 0.5)
    action.imageView?.transform = CGAffineTransform(translationX: -offset, y: 0)
    action.titleLabel?.transform = CGAffineTransform(translationX: offset, y: 0)
  }
}

// iOS 26 snapshots title attributes when the navigation controller installs its items.
@MainActor
enum NavigationToolbarItems {
  static func make(_ groups: [[[String: Any]]], font: UIFont, tint: UIColor?,
                   onSelect: @escaping (String) -> Void) -> [UIBarButtonItem] {
    var items: [UIBarButtonItem] = []
    for group in groups where !group.isEmpty {
      if !items.isEmpty {
        let space = UIBarButtonItem(systemItem: .flexibleSpace)
        if #available(iOS 26.0, *) { space.sharesBackground = false }
        items.append(space)
      }
      for descriptor in group {
        guard let title = descriptor["label"] as? String, let id = descriptor["id"] as? String else { continue }
        let image = (descriptor["systemImage"] as? String).flatMap { UIImage(systemName: $0) }
        let item: UIBarButtonItem
        if let commands = descriptor["actions"] as? [[String: Any]] {
          let menu = UIMenu(children: commands.compactMap { command -> UIAction? in
            guard let key = command["id"] as? String, let label = command["label"] as? String else { return nil }
            return UIAction(title: label,
                            image: (command["systemImage"] as? String).flatMap { UIImage(systemName: $0) },
                            attributes: command["disabled"] as? Bool == true ? [.disabled] : [],
                            state: command["selected"] as? Bool == true ? .on : .off) { _ in onSelect(key) }
          })
          item = UIBarButtonItem(title: title, image: image, primaryAction: nil, menu: menu)
          item.preferredMenuElementOrder = .fixed
        } else {
          let action = UIAction { _ in onSelect(id) }
          item = UIBarButtonItem(title: title, image: image, primaryAction: action, menu: nil)
          item.isEnabled = descriptor["disabled"] as? Bool != true
          item.isSelected = descriptor["selected"] as? Bool == true
        }
        item.accessibilityLabel = title
        item.accessibilityIdentifier = id
        item.tintColor = tint
        for state: UIControl.State in [.normal, .highlighted, .selected, .disabled, .focused] {
          item.setTitleTextAttributes([.font: font], for: state)
        }
        items.append(item)
      }
    }
    return items
  }
}
