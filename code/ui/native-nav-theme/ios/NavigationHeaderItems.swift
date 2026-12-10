import ExpoModulesCore
import UIKit

final class NavigationItemTitleView: ExpoView {
  let onSelect = EventDispatcher()
  var details: [String: Any] = [:]
  var heading: NavigationFont?
  var ink: UIColor = .label
  var typography: NavigationFont?
  private weak var boundItem: UINavigationItem?
  private let titleBinding = NavigationTitleViewBinding()
  private let menuButton = UIButton(type: .system)
  private let plainMenuButton = NavigationPlainTitleButton(frame: .zero)
  private let fittingTitle = NavigationInlineTitleView()
  private var stopObservingWindow: (() -> Void)?
  private var previousStyle: UINavigationItem.ItemStyle = .navigator
  private var ownsTitleOptions = false

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isAccessibilityElement = false
    isUserInteractionEnabled = false
    if #available(iOS 17.0, *) {
      registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) { (view: NavigationItemTitleView, _: UITraitCollection) in view.update() }
    }
  }
  override func didMoveToWindow() {
    super.didMoveToWindow()
    stopObservingWindow?()
    stopObservingWindow = observeNavigationTitleSize(in: window) { [weak self] in self?.update() }
    update()
    if window != nil { DispatchQueue.main.async { [weak self] in self?.update() } }
  }
  deinit { stopObservingWindow?() }
  func update() {
    guard #available(iOS 26.0, *) else { return }
    var responder: UIResponder? = window == nil ? nil : self
    var item: UINavigationItem?
    var inlineHeight = PlatformLayout.minimumHitTarget
    while let current = responder {
      if let controller = current as? UIViewController,
         controller.navigationController?.viewControllers.contains(controller) == true {
        item = controller.navigationItem
        if let height = controller.navigationController?.navigationBar.bounds.height, height > 0 { inlineHeight = min(inlineHeight, height) }
        break
      }
      responder = current.next
    }
    if boundItem !== item {
      if ownsTitleOptions {
        boundItem?.subtitle = nil
        boundItem?.titleMenuProvider = nil
        boundItem?.style = previousStyle
      }
      titleBinding.detach()
      ownsTitleOptions = false
      previousStyle = item?.style ?? .navigator
      boundItem = item
    }
    guard let item else { return }
    let actions = details["actions"] as? [[String: Any]] ?? []
    let hasOptions = details["alignment"] is String || details["subtitle"] is String || !actions.isEmpty
    let updateOptions = hasOptions || ownsTitleOptions
    ownsTitleOptions = hasOptions
    if updateOptions {
      item.style = hasOptions ? (details["alignment"] as? String == "leading" ? .browser : .navigator) : previousStyle
      if let subtitle = details["subtitle"] as? String, let typography {
        var attributed = AttributedString(subtitle)
        attributed.font = typography.font(for: traitCollection)
        item.attributedSubtitle = attributed
      } else { item.subtitle = nil }
    }
    if !actions.isEmpty {
      let menu = UIMenu(children: actions.compactMap { [weak self] entry in
          guard let label = entry["label"] as? String, let id = entry["id"] as? String else { return nil }
          return UIAction(title: label, image: (entry["systemImage"] as? String).flatMap { UIImage(systemName: $0) },
                          attributes: entry["disabled"] as? Bool == true ? [.disabled] : [],
                          state: entry["selected"] as? Bool == true ? .on : .off) { _ in self?.onSelect(["id": id]) }
      })
      let glass = details["material"] as? String == "glass"
      let title = details["title"] as? String ?? ""
      let subtitle = details["subtitle"] as? String
      let discloseSubtitle = details["disclosureLine"] as? String == "subtitle" && subtitle != nil
      let titleTraits = glass ? traitCollection : (window?.traitCollection ?? traitCollection)
      let captionFont = typography?.font(for: titleTraits) ?? .preferredFont(forTextStyle: .caption1)
      let headingFont = glass ? captionFont : heading?.font(for: titleTraits) ?? .preferredFont(forTextStyle: .headline)
      let color: UIColor = glass ? .white : ink
      let leading = details["alignment"] as? String == "leading"
      let titleLine = navigationTitleLine(title, font: headingFont, ink: color, disclosure: !discloseSubtitle)
      let subtitleLine = subtitle.map { navigationTitleLine($0, font: captionFont, ink: color.withAlphaComponent(0.78), disclosure: discloseSubtitle) }
      let control: UIButton
      if glass {
        var config = menuButton.navigationGlass(dark: true, foreground: color)
        config.image = (details["symbol"] as? String).flatMap { UIImage(systemName: $0) }
        config.imagePadding = PlatformLayout.titleImageGap
        config.cornerStyle = .capsule
        config.buttonSize = .medium
        config.contentInsets = .init(top: PlatformLayout.titleVerticalInset, leading: PlatformLayout.titleHorizontalInset, bottom: PlatformLayout.titleVerticalInset, trailing: PlatformLayout.titleHorizontalInset)
        config.baseBackgroundColor = UIColor.black.withAlphaComponent(0.45)
        config.indicator = .none
        config.titleAlignment = leading ? .leading : .center
        config.titlePadding = PlatformLayout.titleLineGap
        config.attributedTitle = titleLine
        config.attributedSubtitle = subtitleLine
        menuButton.configuration = config
        control = menuButton
      } else {
        let maximumText = window?.traitCollection.preferredContentSizeCategory.isAccessibilityCategory == true
        let base = UITraitCollection(preferredContentSizeCategory: .large)
        plainMenuButton.setLines(title: titleLine, subtitle: subtitleLine, leading: leading, maximumHeight: inlineHeight,
                                 minimumHeading: maximumText ? heading?.font(for: base).pointSize : nil,
                                 minimumCaption: maximumText ? typography?.font(for: base).pointSize : nil)
        control = plainMenuButton
      }
      control.menu = menu
      control.showsMenuAsPrimaryAction = true
      control.changesSelectionAsPrimaryAction = false
      control.accessibilityIdentifier = details["identifier"] as? String
      control.accessibilityLabel = details["label"] as? String ?? title
      control.largeContentTitle = [title, subtitle].compactMap { $0 }.joined(separator: "\n")
      control.sizeToFit()
      item.subtitle = nil
      item.titleMenuProvider = nil
      titleBinding.attach(control, to: item)
    } else if details["inline"] as? Bool == true, let title = details["title"] as? String,
              !title.isEmpty, let heading, let typography,
              let traits = window?.traitCollection, traits.preferredContentSizeCategory.isAccessibilityCategory {
      fittingTitle.configure(title: title, subtitle: details["subtitle"] as? String,
                             heading: heading.inlineFont, caption: typography.inlineFont, traits: traits,
                             ink: ink, leading: details["alignment"] as? String == "leading")
      if updateOptions {
        item.titleMenuProvider = nil
        item.subtitle = nil
      }
      fittingTitle.sizeToFit()
      titleBinding.attach(fittingTitle, to: item)
    } else {
      if updateOptions { item.titleMenuProvider = nil }
      titleBinding.detach()
    }
  }
}

final class NavigationPortraitView: ExpoView {
  let button = UIButton(type: .system)
  private lazy var pinnedSize = [
    button.widthAnchor.constraint(equalToConstant: PlatformLayout.minimumHitTarget),
    button.heightAnchor.constraint(equalToConstant: PlatformLayout.minimumHitTarget)
  ]
  let onSelect = EventDispatcher()
  var initials = ""
  var ring = UIColor.label
  var cornerRadius: CGFloat?
  var imageSize = PlatformLayout.profileImageSize
  var pinned = false { didSet { if pinned != oldValue { placeButton() } } }
  private weak var owner: UINavigationItem?
  private var pinnedGroup: UIBarButtonItemGroup?
  private var source: String?
  private var image: UIImage?
  private var request: URLSessionDataTask?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addSubview(button)
    button.addAction(UIAction { [weak self] _ in self?.onSelect([:]) }, for: .primaryActionTriggered)
  }
  override func didMoveToWindow() {
    super.didMoveToWindow()
    placeButton()
    if pinned && window != nil { DispatchQueue.main.async { [weak self] in self?.placeButton() } }
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    if pinned { placeButton() } else { button.frame = bounds }
  }

  private func placeButton() {
    var responder: UIResponder? = pinned && window != nil ? self : nil
    var next: UINavigationItem?
    while let current = responder {
      if let controller = current as? UIViewController,
         controller.navigationController?.viewControllers.contains(controller) == true {
        next = controller.navigationItem
        break
      }
      responder = current.next
    }
    if next === owner {
      if let owner, let pinnedGroup, owner.pinnedTrailingGroup !== pinnedGroup {
        owner.pinnedTrailingGroup = pinnedGroup
      }
      return
    }
    if let owner, owner.pinnedTrailingGroup === pinnedGroup { owner.pinnedTrailingGroup = nil }
    owner = next
    pinnedGroup = nil
    guard let next else {
      NSLayoutConstraint.deactivate(pinnedSize)
      button.translatesAutoresizingMaskIntoConstraints = true
      if !pinned { addSubview(button); button.frame = bounds }
      return
    }
    button.removeFromSuperview()
    // UIKit fits an unconstrained custom item to its image even when the
    // button's intrinsic size is larger. Keep the portrait and target independent.
    button.translatesAutoresizingMaskIntoConstraints = false
    NSLayoutConstraint.activate(pinnedSize)
    let item = UIBarButtonItem(customView: button)
    if #available(iOS 26, *) { item.hidesSharedBackground = true }
    let group = UIBarButtonItemGroup(barButtonItems:[item],representativeItem:nil)
    pinnedGroup = group
    next.pinnedTrailingGroup = group
  }
  deinit { request?.cancel() }
  func load(_ uri: String?) {
    guard uri != source else { return }
    source = uri
    request?.cancel()
    image = nil
    guard let uri, let url = URL(string: uri) else { drawPortrait(); return }
    request = URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
      let loaded = data.flatMap { UIImage(data: $0) }
      DispatchQueue.main.async {
        guard let self, self.source == uri else { return }
        self.image = loaded
        self.drawPortrait()
      }
    }
    request?.resume()
  }

  func drawPortrait() {
    let side = min(PlatformLayout.minimumHitTarget, max(PlatformLayout.minimumFittingDimension, imageSize))
    let size = CGSize(width: side, height: side)
    let face = CGRect(origin: .zero, size: size).insetBy(dx: PlatformLayout.avatarStroke, dy: PlatformLayout.avatarStroke)
    let radius = min(size.width / 2, max(0, cornerRadius ?? size.width / 2))
    let result = UIGraphicsImageRenderer(size: size).image { _ in
      ring.setFill()
      UIBezierPath(roundedRect: CGRect(origin: .zero, size: size), cornerRadius: radius).fill()
      UIBezierPath(roundedRect: face, cornerRadius: max(0, radius - PlatformLayout.avatarStroke)).addClip()
      if let image, image.size.width > 0, image.size.height > 0 {
        let scale = max(face.width/image.size.width, face.height/image.size.height)
        let width = image.size.width * scale, height = image.size.height * scale
        image.draw(in: CGRect(x: face.midX-width/2, y: face.midY-height/2, width: width, height: height))
      } else {
        UIColor.secondarySystemBackground.setFill()
        UIRectFill(face)
        let text = NSAttributedString(string: initials, attributes: [.font: UIFont.preferredFont(forTextStyle: .caption1), .foregroundColor: UIColor.label])
        let bounds = text.size()
        text.draw(at: CGPoint(x: face.midX-bounds.width/2, y: face.midY-bounds.height/2))
      }
    }
    button.setImage(result.withRenderingMode(.alwaysOriginal), for: .normal)
  }
}

// UITabAccessory owns the material and resizes the same content as the bar minimizes.
final class NavigationAccessoryView: ExpoView {
  let button = UIButton(type: .system)
  let onSelect = EventDispatcher()
  var configuration = UIButton.Configuration.plain()
  var typography: NavigationFont?
  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    configuration.imagePadding = PlatformLayout.compactActionGap
    addSubview(button)
    button.addAction(UIAction { [weak self] _ in self?.onSelect([:]) }, for: .primaryActionTriggered)
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    button.frame = bounds
    var current = configuration
    let font = typography?.font(for: traitCollection) ?? .preferredFont(forTextStyle: .subheadline)
    let textWidth = ((current.title ?? "") as NSString).size(withAttributes: [.font:font]).width
    if bounds.width < textWidth + PlatformLayout.actionLabelReservation { current.title = nil }
    current.titleTextAttributesTransformer = UIConfigurationTextAttributesTransformer { attributes in
      var applied = attributes
      applied.font = font
      return applied
    }
    button.configuration = current
  }
}

// This custom bar item owns one UIKit button, including its material and press feedback.
final class NavigationItemButtonView: ExpoView {
  private let button = UIButton(type: .system)
  let onSelect = EventDispatcher()
  let onContentWidth = EventDispatcher()
  private var lastFittingWidth: CGFloat?
  var details: [String: Any] = [:]
  var typography: NavigationFont?
  var caption: NavigationFont?
  var ink: UIColor = .label
  var dark = false
  var materialTint: UIColor?
  private var tintedSurface: UIVisualEffectView?
  var spokenName = ""
  var identifier = ""
  var disabled = false
  var selected = false
  var expanded: Bool?
  private var source: String?
  private var art: UIImage?
  private var request: URLSessionDataTask?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addSubview(button)
    button.addAction(UIAction { [weak self] _ in self?.onSelect([:]) }, for: .primaryActionTriggered)
    if #available(iOS 17, *) {
      registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) { (view: NavigationItemButtonView, _: UITraitCollection) in view.configure() }
    }
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    let frame: CGRect
    if let diameter = details["diameter"] as? Double {
      let side = min(CGFloat(diameter), bounds.width, bounds.height)
      frame = CGRect(x: bounds.midX - side / 2, y: bounds.midY - side / 2, width: side, height: side)
    } else {
      frame = details["material"] as? String == "glass" ? bounds.insetBy(dx: .zero, dy: PlatformLayout.itemVerticalInset) : bounds
    }
    if let tintedSurface { tintedSurface.frame = frame } else { button.frame = frame }
  }
  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    let hit = super.hitTest(point, with: event)
    if hit === self, details["diameter"] != nil, !disabled {
      if #available(iOS 26, *), let surface = tintedSurface as? NavigationTintedItem { return surface.action }
      return button
    }
    return hit
  }
  deinit { request?.cancel() }

  func configure() {
    if let uri = details["imageURI"] as? String, uri != source {
      request?.cancel()
      source = uri
      art = nil
      if let url = URL(string: uri) {
        if url.isFileURL {
          art = UIImage(contentsOfFile: url.path)
        } else {
          request = URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
            let image = data.flatMap { UIImage(data: $0) }
            DispatchQueue.main.async {
              guard let self, self.source == uri else { return }
              self.art = image
              self.configure()
            }
          }
          request?.resume()
        }
      }
    }
    let glass = details["material"] as? String == "glass"
    var config = UIButton.Configuration.plain()
    if #available(iOS 26, *), glass && materialTint == nil {
      config = button.navigationGlass(dark: dark, foreground: ink)
    } else {
      button.overrideUserInterfaceStyle = .unspecified
    }
    if !glass || materialTint == nil { config.baseForegroundColor = ink }
    config.contentInsets = .init(top: .zero, leading: glass ? PlatformLayout.glassItemHorizontalInset : PlatformLayout.plainItemLeadingInset, bottom: .zero, trailing: glass ? PlatformLayout.glassItemHorizontalInset : .zero)
    config.titleAlignment = .leading
    config.titlePadding = PlatformLayout.titleLineGap
    config.imagePadding = glass ? PlatformLayout.titleImageGap : PlatformLayout.plainItemImageGap
    let title = details["title"] as? String ?? ""
    let disclosure = details["disclosure"] as? Bool == true
    let font = typography?.font(for: traitCollection) ?? .preferredFont(forTextStyle: .headline)
    config.attributedTitle = navigationTitleLine(title, font: font, ink: ink, disclosure: disclosure)
    if let subtitle = details["subtitle"] as? String {
      var line = AttributedString(subtitle)
      line.font = caption?.font(for: traitCollection)
      line.foregroundColor = ink.withAlphaComponent(0.78)
      config.attributedSubtitle = line
    }
    var highlightedImage: UIImage?
    if let name = details["symbol"] as? String {
      let size = (details["imageSize"] as? NSNumber).map { CGFloat(truncating: $0) } ?? PlatformLayout.itemSymbolSize
      let symbol = UIImage(systemName: name, withConfiguration: UIImage.SymbolConfiguration(pointSize: size, weight: .semibold))
      config.image = symbol?.withTintColor(ink, renderingMode: .alwaysOriginal)
      highlightedImage = symbol?.withTintColor(ink.withAlphaComponent(0.78), renderingMode: .alwaysOriginal)
      config.imagePadding = .zero
    } else if let art {
      let side = (details["imageSize"] as? NSNumber).map { CGFloat(truncating: $0) } ?? PlatformLayout.itemImageSize
      let size = CGSize(width: side, height: side)
      config.image = UIGraphicsImageRenderer(size: size).image { _ in art.draw(in: CGRect(origin: .zero, size: size)) }.withRenderingMode(.alwaysOriginal)
    }
    button.contentHorizontalAlignment = glass ? .center : .leading
    let action: UIButton
    if #available(iOS 26, *), glass, let materialTint {
      let surface: NavigationTintedItem
      if let existing = tintedSurface as? NavigationTintedItem {
        surface = existing
      } else {
        surface = NavigationTintedItem()
        surface.action.addAction(UIAction { [weak self] _ in self?.onSelect([:]) }, for: .primaryActionTriggered)
        button.removeFromSuperview()
        button.configuration = nil
        addSubview(surface)
        tintedSurface = surface
      }
      surface.configure(tint: materialTint, dark: dark, content: config, highlightedImage: highlightedImage, label: spokenName)
      action = surface.action
    } else {
      if let tintedSurface {
        tintedSurface.removeFromSuperview()
        self.tintedSurface = nil
        addSubview(button)
      }
      button.configuration = config
      action = button
    }
    action.accessibilityLabel = spokenName
    action.accessibilityIdentifier = identifier
    if details["width"] == nil, details["diameter"] == nil {
      let sizingView: UIView = (tintedSurface as UIView?) ?? action
      let fitting = sizingView.sizeThatFits(CGSize(width: CGFloat.greatestFiniteMagnitude, height: PlatformLayout.minimumHitTarget))
      let width = max(PlatformLayout.minimumHitTarget, ceil(fitting.width))
      if width != lastFittingWidth {
        lastFittingWidth = width
        onContentWidth(["width": width])
      }
    } else {
      lastFittingWidth = nil
    }
    if selected { action.accessibilityTraits.insert(.selected) } else { action.accessibilityTraits.remove(.selected) }
    if #available(iOS 18, *) { action.accessibilityExpandedStatus = expanded.map { $0 ? .expanded : .collapsed } ?? .unsupported }
    action.isEnabled = !disabled
    setNeedsLayout()
  }
}
