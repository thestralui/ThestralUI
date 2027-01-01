import SwiftUI
import UIKit

private extension UIView {
  func applyAppearance(_ config: [String: Any]) {
    overrideUserInterfaceStyle = (config["dark"] as? Bool).map { $0 ? .dark : .light } ?? .unspecified
  }
}

// The line scales independently of its VoiceOver slot. Convert on demand
// so a scrolling ancestor can move the slot without relaying out the bar.
private final class SystemProgressBar: UIProgressView {
  override var accessibilityFrame: CGRect {
    get {
      guard let slot = superview else { return super.accessibilityFrame }
      return UIAccessibility.convertToScreenCoordinates(slot.bounds, in: slot)
    }
    set { super.accessibilityFrame = newValue }
  }
}

final class SystemProgressContent: UIView {
  let bar: UIProgressView = SystemProgressBar(progressViewStyle: .default)
  private var trackThickness: CGFloat?
  private(set) var activity: UIActivityIndicatorView?
  // UIProgressView has no indeterminate mode. Move a second, filled system bar
  // along the native track without reporting a fictitious percentage.
  let segment = UIProgressView(progressViewStyle: .default)
  var indicatorTint: UIColor? {
    didSet {
      bar.progressTintColor = indicatorTint
      segment.progressTintColor = indicatorTint
      activity?.color = indicatorTint
    }
  }

  override init(frame: CGRect) {
    super.init(frame: frame)
    clipsToBounds = true
    addSubview(bar)
    segment.isHidden = true
    segment.isAccessibilityElement = false
    segment.trackTintColor = .clear
    segment.progress = 1
    addSubview(segment)
    NotificationCenter.default.addObserver(self, selector: #selector(setNeedsLayout),
      name: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil)
    NotificationCenter.default.addObserver(self, selector: #selector(setNeedsLayout),
      name: UIApplication.didBecomeActiveNotification, object: nil)
  }

  required init?(coder: NSCoder) { fatalError() }

  func apply(_ config: [String: Any]) {
    applyAppearance(config)
    if let size = config["circular"] as? String {
      // UIKit's intrinsic bounds and alignment rect differ from the fixed
      // 36-point square that React Native allocates for its large indicator.
      let style: UIActivityIndicatorView.Style = size == "large" ? .large : .medium
      let spinner = activity ?? UIActivityIndicatorView(style: style)
      if activity == nil {
        activity = spinner
        spinner.translatesAutoresizingMaskIntoConstraints = false
        addSubview(spinner)
        NSLayoutConstraint.activate([
          spinner.centerXAnchor.constraint(equalTo: centerXAnchor),
          spinner.centerYAnchor.constraint(equalTo: centerYAnchor)
        ])
      }
      bar.isHidden = true
      segment.isHidden = true
      segment.layer.removeAnimation(forKey: "sweep")
      spinner.style = style
      spinner.color = indicatorTint
      spinner.startAnimating()
      return
    }
    activity?.stopAnimating()
    activity?.removeFromSuperview()
    activity = nil
    bar.isHidden = false
    trackThickness = (config["trackThickness"] as? NSNumber).map { CGFloat($0.doubleValue) }
    let indeterminate = config["indeterminate"] as? Bool == true
    bar.accessibilityIdentifier = config["testID"] as? String
    bar.accessibilityLabel = config["label"] as? String
    bar.progress = indeterminate ? 0 : Float(min(1, max(0, config["value"] as? Double ?? 0)))
    bar.accessibilityValue = indeterminate ? "" : config["valueLabel"] as? String
    segment.isHidden = !indeterminate
    setNeedsLayout()
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    let thickness = bar.sizeThatFits(bounds.size).height
    let span = bounds.width / 3
    if segment.bounds.width != span { segment.layer.removeAnimation(forKey: "sweep") }
    // The system bar always lays out at its intrinsic height. Scale the
    // paint around the same center and keep VoiceOver's full reader frame.
    let height = trackThickness.flatMap { $0.isFinite && $0 > 0 ? $0 : nil } ?? thickness
    for line in [bar, segment] {
      line.bounds.size = CGSize(width: line === bar ? bounds.width : span, height: thickness)
      line.center = CGPoint(x: bounds.midX, y: bounds.midY)
      line.transform = CGAffineTransform(scaleX: 1, y: thickness > 0 ? height / thickness : 1)
    }
    guard !segment.isHidden, window != nil, span > 0, !UIAccessibility.isReduceMotionEnabled else {
      segment.layer.removeAnimation(forKey: "sweep")
      return
    }
    guard segment.layer.animation(forKey: "sweep") == nil else { return }
    let sweep = CABasicAnimation(keyPath: "position.x")
    sweep.fromValue = span / 2
    sweep.toValue = bounds.width - span / 2
    sweep.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
    sweep.duration = 1
    sweep.autoreverses = true
    sweep.repeatCount = .infinity
    segment.layer.add(sweep, forKey: "sweep")
  }
}

// A standard empty state belongs to SwiftUI. The React component keeps custom
// compositions and supplies localized strings and action handlers to this host.
final class SystemEmptyContent: SystemTextRowContent {
  var activate: ((Int) -> Void)?
  private var content: (UIView & UIContentView)?

  func apply(_ config: [String: Any]) {
    guard #available(iOS 17.0, *) else { return }
    applyAppearance(config)
    let title = config["title"] as? String ?? ""
    let description = config["description"] as? String
    let symbol = config["symbol"] as? String
    let symbolSize = config["symbolSize"] as? CGFloat
    let actions = config["actions"] as? [[String: Any]] ?? []
    let configuration = UIHostingConfiguration { [weak self] in
      ContentUnavailableView {
        if let symbol, let symbolSize {
          Label { Text(verbatim: title) } icon: {
            Image(systemName: symbol).font(.system(size: symbolSize))
          }
        } else if let symbol {
          Label(title, systemImage: symbol)
        } else {
          Text(verbatim: title)
        }
      } description: {
        if let description { Text(verbatim: description) }
      } actions: {
        ForEach(actions.indices, id: \.self) { index in
          let action = actions[index]
          Button(action["title"] as? String ?? "") { [weak self] in self?.activate?(index) }
            .disabled(action["disabled"] as? Bool == true)
            .accessibilityIdentifier(action["testID"] as? String ?? "")
        }
      }
    }.margins(.all, .zero)
    if let content {
      content.configuration = configuration
    } else {
      let host = configuration.makeContentView()
      content = host
      addSubview(host)
    }
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let content else { return }
    content.frame = bounds
    measure(content)
  }
}

// Ask UIKit for unconstrained text height at the width allocated by React.
// Measuring again when content shrinks lets the row return to its usual size.
class SystemTextRowContent: UIView {
  var measured: ((CGFloat) -> Void)?
  private var reportedHeight: CGFloat?

  func measure(_ view: UIView) {
    guard bounds.width > 0 else { return }
    let fit = view.systemLayoutSizeFitting(
      CGSize(width: bounds.width, height: .zero),
      withHorizontalFittingPriority: .required, verticalFittingPriority: .fittingSizeLevel)
    let height = ceil(fit.height)
    if height > 0, height != reportedHeight {
      reportedHeight = height
      measured?(height)
    }
  }

  override func traitCollectionDidChange(_ previous: UITraitCollection?) {
    super.traitCollectionDidChange(previous)
    if previous?.preferredContentSizeCategory != traitCollection.preferredContentSizeCategory {
      setNeedsLayout()
    }
  }

  func setDirection(_ config: [String: Any]) {
    switch config["direction"] as? String {
    case "rtl": semanticContentAttribute = .forceRightToLeft
    case "ltr": semanticContentAttribute = .forceLeftToRight
    default: semanticContentAttribute = .unspecified
    }
  }
}

// Keep the system disclosure alive while React owns the expanded state and
// the content below it. SwiftUI supplies the chevron, font and accessibility.
private struct DisclosureHeader: View {
  let title: String
  let identifier: String
  let disabled: Bool
  let expanded: Bool
  let requestChange: () -> Void
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  var body: some View {
    DisclosureGroup(isExpanded: Binding(get: { expanded }, set: { _ in requestChange() })) {
      EmptyView()
    } label: {
      Text(verbatim: title)
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(Rectangle())
    }
    .disabled(disabled)
    .accessibilityIdentifier(identifier)
    .accessibilityAddTraits(.isHeader)
    .animation(reduceMotion ? nil : .default, value: expanded)
  }
}

final class SystemDisclosureContent: SystemTextRowContent {
  var activate: (() -> Void)?
  private var header: (UIView & UIContentView)?
  // A hosted DisclosureGroup normally responds on its chevron. Give the
  // entire row a single touch target and keep SwiftUI's VoiceOver action.
  let rowTarget = UIControl()
  private(set) var disabled = false
  private(set) var expanded = false
  private var locked = false

  override init(frame: CGRect) {
    super.init(frame: frame)
    rowTarget.isAccessibilityElement = false
    rowTarget.addAction(UIAction { [weak self] _ in self?.requestChange() }, for: .touchUpInside)
  }

  required init?(coder: NSCoder) { fatalError() }

  func apply(_ config: [String: Any]) {
    applyAppearance(config)
    setDirection(config)
    disabled = config["disabled"] as? Bool == true
    locked = config["locked"] as? Bool == true
    rowTarget.isEnabled = !disabled && !locked
    expanded = config["expanded"] as? Bool == true
    let rtl = effectiveUserInterfaceLayoutDirection == .rightToLeft
    let configuration = UIHostingConfiguration {
      DisclosureHeader(title: config["label"] as? String ?? "", identifier: config["testID"] as? String ?? "",
        disabled: disabled, expanded: expanded) { [weak self] in self?.requestChange() }
        .environment(\.layoutDirection, rtl ? .rightToLeft : .leftToRight)
    }.margins(.all, .zero)
    if let header {
      header.configuration = configuration
    } else {
      let view = configuration.makeContentView()
      header = view
      addSubview(view)
      addSubview(rowTarget)
    }
    header?.semanticContentAttribute = semanticContentAttribute
    setNeedsLayout()
  }

  func requestChange() {
    if !disabled && !locked { activate?() }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    header?.frame = bounds
    rowTarget.frame = bounds
    if let header { measure(header) }
  }
}

// A one-row table gives UIKit ownership of the accessory, margins, separator
// and touch highlight. The containing React layout owns scrolling and size.
final class SystemListItemContent: SystemTextRowContent, UITableViewDataSource, UITableViewDelegate {
  let table = UITableView(frame: .zero, style: .plain)
  let row = UITableViewCell(style: .subtitle, reuseIdentifier: nil)
  var activate: (() -> Void)?

  override init(frame: CGRect) {
    super.init(frame: frame)
    table.contentInsetAdjustmentBehavior = .never
    table.estimatedRowHeight = .zero
    table.isScrollEnabled = false
    table.dataSource = self
    table.delegate = self
    addSubview(table)
  }

  required init?(coder: NSCoder) { fatalError() }

  func apply(_ config: [String: Any]) {
    applyAppearance(config)
    setDirection(config)
    table.semanticContentAttribute = semanticContentAttribute
    row.semanticContentAttribute = semanticContentAttribute
    let disabled = config["disabled"] as? Bool == true
    let interactive = config["interactive"] as? Bool == true
    let subtitle = config["subtitle"] as? String
    var content = subtitle == nil ? UIListContentConfiguration.cell() : .subtitleCell()
    content.text = config["title"] as? String
    content.secondaryText = subtitle
    content.image = (config["image"] as? String).flatMap(UIImage.init(systemName:))
    content.textProperties.numberOfLines = 0
    content.secondaryTextProperties.numberOfLines = 0
    content.textProperties.adjustsFontForContentSizeCategory = true
    content.secondaryTextProperties.adjustsFontForContentSizeCategory = true
    let surface = inputColor(config["rowBackground"]) ?? .systemBackground
    table.backgroundColor = surface
    row.backgroundColor = surface
    if let ink = inputColor(config["rowForeground"]) {
      content.textProperties.color = ink
      content.secondaryTextProperties.color = inputColor(config["rowSecondary"]) ?? ink
    }
    if disabled {
      content.textProperties.color = .tertiaryLabel
      content.secondaryTextProperties.color = .tertiaryLabel
      content.imageProperties.tintColor = .tertiaryLabel
    }
    row.contentConfiguration = content
    // The scroll container owns the safe area. A recycled row can be
    // measured beneath a system bar before React positions it in the list.
    // Apply this after configuration, which can replace the content view.
    row.contentView.insetsLayoutMarginsFromSafeArea = false
    row.contentView.semanticContentAttribute = semanticContentAttribute
    switch config["accessory"] as? String {
    case "disclosure": row.accessoryType = .disclosureIndicator
    case "checkmark": row.accessoryType = .checkmark
    case "detail": row.accessoryType = .detailButton
    default: row.accessoryType = .none
    }
    row.accessibilityIdentifier = config["testID"] as? String
    row.accessibilityLabel = config["label"] as? String
    row.accessibilityTraits = interactive ? .button : .staticText
    if disabled { row.accessibilityTraits.insert(.notEnabled) }
    if config["checked"] as? Bool == true { row.accessibilityTraits.insert(.selected) }
    table.separatorStyle = config["separator"] as? Bool == false ? .none : .singleLine
    table.allowsSelection = interactive && !disabled
    row.selectionStyle = table.allowsSelection ? .default : .none
    row.isUserInteractionEnabled = !disabled
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    table.frame = bounds
    if bounds.height > 0, table.rowHeight != bounds.height {
      table.rowHeight = bounds.height
      table.reloadData()
    }
    table.layoutIfNeeded()
    measure(row)
  }

  func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { 1 }
  func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell { row }

  func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
    tableView.deselectRow(at: indexPath, animated: true)
    if tableView.allowsSelection { activate?() }
  }

  func tableView(_ tableView: UITableView, accessoryButtonTappedForRowWith indexPath: IndexPath) {
    if tableView.allowsSelection { activate?() }
  }
}
