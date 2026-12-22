import ExpoModulesCore
import UIKit

/// UICollectionView owns the directional swipe, full-swipe confirmation and VoiceOver actions.
/// React measures its row normally. The list cell hosts the same mounted content.
final class SwipeActionView: ExpoView, UICollectionViewDataSource, UICollectionViewDelegate {
  let onActivate = EventDispatcher()
  let onOpen = EventDispatcher()
  var selectable = false { didSet { list.allowsSelection = selectable; updateVisibleCell() } }
  var rowID: String? { didSet { updateVisibleCell() } }
  var rowLabel: String? { didSet { updateVisibleCell() } }
  var actionTitle = "" { didSet { updateVisibleCell() } }
  var systemImage: String?
  var destructive = false
  private let content = UIView()
  private lazy var list: UICollectionView = {
    var configuration = UICollectionLayoutListConfiguration(appearance: .plain)
    configuration.showsSeparators = false
    configuration.backgroundColor = .clear
    configuration.trailingSwipeActionsConfigurationProvider = { [weak self] _ in
      guard let self, !self.actionTitle.isEmpty else { return nil }
      let action = UIContextualAction(style: self.destructive ? .destructive : .normal, title: self.actionTitle) { [weak self] _, _, finish in
        finish(true)
        self?.onActivate()
      }
      action.image = self.systemImage.flatMap(UIImage.init(systemName:))
      return UISwipeActionsConfiguration(actions: [action])
    }
    let layout = UICollectionViewCompositionalLayout { _, environment in
      let section = NSCollectionLayoutSection.list(using: configuration, layoutEnvironment: environment)
      // The outer React layout supplies the row's actual Dynamic Type height.
      section.contentInsets = .zero
      return section
    }
    let view = UICollectionView(frame: .zero, collectionViewLayout: layout)
    view.backgroundColor = .clear
    view.contentInsetAdjustmentBehavior = .never
    view.showsVerticalScrollIndicator = false
    view.alwaysBounceVertical = false
    view.allowsSelection = false
    view.delegate = self
    view.dataSource = self
    view.register(HostedSwipeCell.self, forCellWithReuseIdentifier: "row")
    return view
  }()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addSubview(list)
  }
  override func mountChildComponentView(_ childComponentView: UIView, index: Int) { content.insertSubview(childComponentView, at: index) }
  override func unmountChildComponentView(_ childComponentView: UIView, index: Int) { childComponentView.removeFromSuperview() }

  override func layoutSubviews() {
    super.layoutSubviews()
    if list.frame != bounds {
      list.frame = bounds
      list.collectionViewLayout.invalidateLayout()
    }
    content.frame = CGRect(origin: .zero, size: bounds.size)
  }

  func collectionView(_ collectionView: UICollectionView, numberOfItemsInSection section: Int) -> Int { 1 }
  func collectionView(_ collectionView: UICollectionView, cellForItemAt indexPath: IndexPath) -> UICollectionViewCell {
    let cell = collectionView.dequeueReusableCell(withReuseIdentifier: "row", for: indexPath) as! HostedSwipeCell
    cell.contentView.addSubview(content)
    configure(cell)
    return cell
  }

  func collectionView(_ collectionView: UICollectionView, didSelectItemAt indexPath: IndexPath) {
    collectionView.deselectItem(at: indexPath, animated: true)
    onOpen()
  }

  private func updateVisibleCell() {
    if let cell = list.visibleCells.first as? HostedSwipeCell { configure(cell) }
  }

  private func configure(_ cell: HostedSwipeCell) {
    cell.configurationUpdateHandler = { [weak self] cell, state in
      cell.backgroundConfiguration = self?.selectable == true && (state.isHighlighted || state.isSelected)
        ? UIBackgroundConfiguration.listPlainCell().updated(for: state) : .clear()
    }
    cell.setNeedsUpdateConfiguration()
    cell.isAccessibilityElement = selectable || !actionTitle.isEmpty
    cell.accessibilityIdentifier = rowID
    cell.accessibilityLabel = rowLabel
    cell.accessibilityTraits = selectable ? .button : []
    cell.activate = selectable ? { [weak self] in self?.onOpen() } : nil
    cell.accessibilityCustomActions = !actionTitle.isEmpty ? [
      UIAccessibilityCustomAction(name: actionTitle) { [weak self] _ in self?.onActivate(); return true }
    ] : nil
  }
}

private final class HostedSwipeCell: UICollectionViewListCell {
  var activate: (() -> Void)?
  override func accessibilityActivate() -> Bool {
    guard let activate else { return super.accessibilityActivate() }
    activate()
    return true
  }
  override func preferredLayoutAttributesFitting(_ layoutAttributes: UICollectionViewLayoutAttributes) -> UICollectionViewLayoutAttributes {
    let attributes = super.preferredLayoutAttributesFitting(layoutAttributes)
    if let height = (superview as? UICollectionView)?.bounds.height, height > 0 {
      attributes.size.height = height
    }
    return attributes
  }
}
