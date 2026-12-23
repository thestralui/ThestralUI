import ExpoModulesCore
import UIKit

extension UIView {
  var navigationOwner: UIViewController? {
    var responder: UIResponder? = window == nil ? nil : self
    while let current = responder {
      if let controller = current as? UIViewController,
         controller.navigationController?.viewControllers.contains(controller) == true { return controller }
      responder = current.next
    }
    return nil
  }
}

final class NavigationItemTitleView: ExpoView {
  let onSelect = EventDispatcher()
  var details: [String: Any] = [:]
  private let binding = NavigationTitleBinding()

  override func didMoveToWindow() {
    super.didMoveToWindow()
    update()
    if window != nil { DispatchQueue.main.async { [weak self] in self?.update() } }
  }

  func update() {
    binding.update(navigationOwner?.navigationItem, details: details) { [weak self] id in
      self?.onSelect(["id": id])
    }
  }
}

final class NavigationPortraitButton: UIButton {
  var tintChanged: (() -> Void)?

  override func tintColorDidChange() {
    super.tintColorDidChange()
    tintChanged?()
  }
}

final class NavigationPortraitView: ExpoView {
  let button = NavigationPortraitButton(type: .system)
  private lazy var pinnedSize = [
    button.widthAnchor.constraint(equalToConstant: PlatformLayout.minimumHitTarget),
    button.heightAnchor.constraint(equalToConstant: PlatformLayout.minimumHitTarget)
  ]
  let onSelect = EventDispatcher()
  var initials = ""
  var ring: UIColor?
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
    button.tintChanged = { [weak self] in
      guard let self, self.ring == nil else { return }
      self.drawPortrait()
    }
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

  override func traitCollectionDidChange(_ previous: UITraitCollection?) {
    super.traitCollectionDidChange(previous)
    if traitCollection.hasDifferentColorAppearance(comparedTo: previous) ||
       traitCollection.preferredContentSizeCategory != previous?.preferredContentSizeCategory { drawPortrait() }
  }

  func drawPortrait() {
    let side = min(PlatformLayout.minimumHitTarget, max(PlatformLayout.minimumFittingDimension, imageSize))
    let size = CGSize(width: side, height: side)
    let face = CGRect(origin: .zero, size: size).insetBy(dx: PlatformLayout.avatarStroke, dy: PlatformLayout.avatarStroke)
    let radius = min(size.width / 2, max(0, cornerRadius ?? size.width / 2))
    let result = UIGraphicsImageRenderer(size: size).image { _ in
      (ring ?? button.tintColor).setFill()
      UIBezierPath(roundedRect: CGRect(origin: .zero, size: size), cornerRadius: radius).fill()
      UIBezierPath(roundedRect: face, cornerRadius: max(0, radius - PlatformLayout.avatarStroke)).addClip()
      if let image, image.size.width > 0, image.size.height > 0 {
        let scale = max(face.width/image.size.width, face.height/image.size.height)
        let width = image.size.width * scale, height = image.size.height * scale
        image.draw(in: CGRect(x: face.midX-width/2, y: face.midY-height/2, width: width, height: height))
      } else {
        UIColor.secondarySystemBackground.setFill()
        UIRectFill(face)
        let text = NSAttributedString(string: initials, attributes: [.font: UIFont.preferredFont(forTextStyle: .caption1, compatibleWith: traitCollection), .foregroundColor: UIColor.label])
        let bounds = text.size()
        text.draw(at: CGPoint(x: face.midX-bounds.width/2, y: face.midY-bounds.height/2))
      }
    }
    button.setImage(result.withRenderingMode(.alwaysOriginal), for: .normal)
  }
}

// UITabAccessory owns the material and resizes the same content as the bar minimizes.
final class NavigationAccessoryView: ExpoView {
  let button = UIButton(configuration: .plain())
  let onSelect = EventDispatcher()
  var configuration = UIButton.Configuration.plain()
  private lazy var bind: (UIView) -> Void = {
    if #available(iOS 26, *) {
      let binding = NavigationTabAccessoryBinding(button: button)
      return { binding.update(from: $0) }
    }
    return { _ in }
  }()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    configuration.imagePadding = PlatformLayout.compactActionGap
    button.addAction(UIAction { [weak self] _ in self?.onSelect([:]) }, for: .primaryActionTriggered)
  }

  func update() {
    button.configuration = configuration
    bind(self)
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    bind(self)
    // React can attach the sibling tab container later in the same mount.
    if window != nil { DispatchQueue.main.async { [weak self] in self?.update() } }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    bind(self)
  }
}

// Only the standalone floating action needs a configured UIButton. Header
// actions go directly through UIBarButtonItem in the navigation stack.
final class NavigationItemButtonView: ExpoView {
  private let button = UIButton(type: .system)
  let onSelect = EventDispatcher()
  var details: [String: Any] = [:]
  var ink: UIColor?
  var materialTint: UIColor?
  var spokenName = ""
  var identifier = ""
  var disabled = false
  var selected = false
  var expanded: Bool?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addSubview(button)
    button.addAction(UIAction { [weak self] _ in self?.onSelect([:]) }, for: .primaryActionTriggered)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    let diameter = (details["diameter"] as? NSNumber).map { CGFloat(truncating: $0) } ?? bounds.width
    let side = min(diameter, bounds.width, bounds.height)
    button.frame = CGRect(x: bounds.midX - side / 2, y: bounds.midY - side / 2, width: side, height: side)
  }

  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    let hit = super.hitTest(point, with: event)
    return hit === self && !disabled ? button : hit
  }

  func configure() {
    var config = UIButton.Configuration.filled()
    // This value comes from ThestralGlass's shared process capability.
    if #available(iOS 26, *), details["liquidGlassActive"] as? Bool == true { config = .prominentGlass() }
    config.baseBackgroundColor = materialTint
    config.baseForegroundColor = ink
    config.cornerStyle = .capsule
    if let name = details["symbol"] as? String {
      let imageSize = details["imageSize"] as? NSNumber
      let symbol = imageSize.map { UIImage.SymbolConfiguration(pointSize: CGFloat(truncating: $0)) }
      config.image = UIImage(systemName: name, withConfiguration: symbol)
    }
    button.configuration = config
    button.accessibilityLabel = spokenName
    button.accessibilityIdentifier = identifier
    button.isSelected = selected
    button.isEnabled = !disabled
    if #available(iOS 18, *) {
      button.accessibilityExpandedStatus = expanded.map { $0 ? .expanded : .collapsed } ?? .unsupported
    }
    setNeedsLayout()
  }
}

final class NavigationSidebarView: ExpoView, UICollectionViewDataSource, UICollectionViewDelegate {
  let onAction = EventDispatcher()
  private var items: [[String: Any]] = []
  private let list = UICollectionView(frame: .zero,
    collectionViewLayout: UICollectionViewCompositionalLayout.list(using: .init(appearance: .sidebar)))

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    list.register(UICollectionViewListCell.self, forCellWithReuseIdentifier: "item")
    list.delegate = self
    list.dataSource = self
    addSubview(list)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    list.frame = bounds
  }

  func configure(_ data: [String: Any]) {
    items = data["items"] as? [[String: Any]] ?? []
    list.accessibilityLabel = data["title"] as? String
    list.reloadData()
    if let selected = items.firstIndex(where: { $0["selected"] as? Bool == true }) {
      list.selectItem(at: IndexPath(item: selected, section: 0), animated: false, scrollPosition: [])
    }
  }

  func collectionView(_ collectionView: UICollectionView, numberOfItemsInSection section: Int) -> Int { items.count }

  func collectionView(_ collectionView: UICollectionView, cellForItemAt indexPath: IndexPath) -> UICollectionViewCell {
    let cell = collectionView.dequeueReusableCell(withReuseIdentifier: "item", for: indexPath) as! UICollectionViewListCell
    let item = items[indexPath.item]
    var content = UIListContentConfiguration.sidebarCell()
    content.text = item["label"] as? String
    content.image = (item["systemImage"] as? String).flatMap { UIImage(systemName: $0) }
    cell.contentConfiguration = content
    let badge = (item["badge"] as? String) ?? (item["badge"] as? NSNumber)?.stringValue
    cell.accessories = badge.map { [.label(text: $0)] } ?? []
    cell.accessibilityIdentifier = item["id"] as? String
    cell.accessibilityLabel = item["accessibilityLabel"] as? String ?? content.text
    cell.accessibilityValue = badge
    return cell
  }

  func collectionView(_ collectionView: UICollectionView, didSelectItemAt indexPath: IndexPath) {
    guard items.indices.contains(indexPath.item), let id = items[indexPath.item]["id"] as? String else { return }
    collectionView.deselectItem(at: indexPath, animated: false)
    if let selected = items.firstIndex(where: { $0["selected"] as? Bool == true }) {
      collectionView.selectItem(at: IndexPath(item: selected, section: 0), animated: false, scrollPosition: [])
    }
    onAction(["id": id])
  }
}
