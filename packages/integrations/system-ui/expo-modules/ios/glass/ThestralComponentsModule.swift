import ExpoModulesCore
import UIKit
import SwiftUI

public final class ThestralComponentsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralComponents")
    Constant("plainLabels") { true }
    Constant("swiftDivider") { true }
    Constant("systemShapes") { true }
    Constant("textRedaction") { true }
    Constant("circularProgress") { true }
    Constant("contentUnavailable") {
      if #available(iOS 17, *) { return true }
      return false
    }
    Function("hasSymbol") { (symbol: String) in UIImage(systemName: symbol) != nil }

    View(SystemLabelView.self) {
      Events("onIntrinsicSize")
      Prop("configuration") { (view, config: [String: Any]) in view.configure(config) }
    }
    View(SystemDividerView.self) {
      Prop("configuration") { (view, config: [String: Any]) in
        view.show(config) {
          if config["vertical"] as? Bool == true { HStack { Divider() } }
          else { Divider() }
        }
      }
    }
    View(SystemShapeView.self) {
      Prop("configuration") { (view, config: [String: Any]) in
        view.show(config) {
          if config["circle"] as? Bool == true { Circle() }
          else { Rectangle() }
        }
      }
    }
    View(SystemTextPlaceholderView.self) {
      Prop("configuration") { (view, config: [String: Any]) in
        view.show(config) {
          Text(verbatim: config["label"] as? String ?? "")
            .lineLimit(1)
            .redacted(reason: .placeholder)
            .accessibilityHidden(true)
        }
      }
    }
    View(SystemProgressView.self) {
      Prop("configuration") { (view, config: [String: Any]) in view.content.apply(config) }
      Prop("tint") { (view, color: UIColor?) in view.content.indicatorTint = color }
      Prop("track") { (view, color: UIColor?) in view.content.bar.trackTintColor = color }
    }
    View(SystemDisclosureView.self) {
      Events("onActivate", "onInputSize")
      Prop("configuration") { (view, config: [String: Any]) in view.content.apply(config) }
    }
    View(SystemEmptyView.self) {
      Events("onActivate", "onInputSize")
      Prop("configuration") { (view, config: [String: Any]) in view.content.apply(config) }
    }
    View(SystemListItemView.self) {
      Events("onActivate", "onInputSize")
      Prop("configuration") { (view, config: [String: Any]) in view.content.apply(config) }
    }
  }
}

final class SystemEmptyView: ExpoView {
  let content = SystemEmptyContent()
  let onActivate = EventDispatcher()
  let onInputSize = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    content.activate = { [weak self] index in self?.onActivate(["index": index]) }
    content.measured = { [weak self] height in self?.onInputSize(["height": height]) }
    addSubview(content)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    content.frame = bounds
  }
}

final class SystemProgressView: ExpoView {
  let content = SystemProgressContent()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addSubview(content)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    content.frame = bounds
  }
}

final class SystemDisclosureView: ExpoView {
  let content = SystemDisclosureContent()
  let onActivate = EventDispatcher()
  let onInputSize = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    content.activate = { [weak self] in self?.onActivate() }
    content.measured = { [weak self] height in self?.onInputSize(["height": height]) }
    addSubview(content)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    content.frame = bounds
  }
}

final class SystemListItemView: ExpoView {
  let content = SystemListItemContent()
  let onActivate = EventDispatcher()
  let onInputSize = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    content.activate = { [weak self] in self?.onActivate() }
    content.measured = { [weak self] height in self?.onInputSize(["height": height]) }
    addSubview(content)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    content.frame = bounds
  }
}

// Let SwiftUI resolve the shape edges, divider contrast and redaction style
// from the actual window traits. React owns the frame and accessibility.
class SystemDecorationView: ExpoView {
  private var content: (UIView & UIContentView)?

  func show<Content: SwiftUI.View>(_ config: [String: Any], @ViewBuilder make: () -> Content) {
    overrideUserInterfaceStyle = (config["dark"] as? Bool).map { $0 ? .dark : .light } ?? .unspecified
    let configuration = UIHostingConfiguration(content: make).margins(.all, .zero)
    if let content {
      content.configuration = configuration
    } else {
      let view = configuration.makeContentView()
      view.isUserInteractionEnabled = false
      view.accessibilityElementsHidden = true
      content = view
      addSubview(view)
    }
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    content?.frame = bounds
  }
}

final class SystemShapeView: SystemDecorationView {}
final class SystemDividerView: SystemDecorationView {}
final class SystemTextPlaceholderView: SystemDecorationView {}

// A SwiftUI stack normally supplies this interline space. When Yoga hosts
// each link separately, use the link's preferred gap for the current font.
private struct LinkLine: SwiftUI.Layout {
  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard let link = subviews.first else { return .zero }
    let size = link.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil))
    let gap = link.spacing.distance(to: link.spacing, along: .vertical)
    return CGSize(width: size.width, height: size.height + gap)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    subviews.first?.place(
      at: CGPoint(x: bounds.midX, y: bounds.midY),
      anchor: .center,
      proposal: ProposedViewSize(width: bounds.width, height: nil)
    )
  }
}

// Plain captions use UIKit's type, ink and baseline. Rich or nested text stays
// in the React text tree. Link activation belongs to the enclosing press target.
final class SystemLabelView: ExpoView {
  // UIKit can center a line across the whole row without expanding the
  // VoiceOver focus ring beyond the label's actual layout slot.
  private final class Caption: UILabel {
    override var accessibilityFrame: CGRect {
      get {
        guard let slot = superview else { return super.accessibilityFrame }
        return UIAccessibility.convertToScreenCoordinates(slot.bounds, in: slot)
      }
      set { super.accessibilityFrame = newValue }
    }
  }

  let onIntrinsicSize = EventDispatcher()
  private var content: UIView?
  private var measured: CGSize?

  // Fabric can assign the identifier before the first configuration. Keep it
  // on the host only until the UIKit element that owns the text is available.
  override var accessibilityIdentifier: String? {
    get { super.accessibilityIdentifier }
    set {
      if let content { content.accessibilityIdentifier = newValue }
      else { super.accessibilityIdentifier = newValue }
    }
  }

  func configure(_ config: [String: Any]) {
    overrideUserInterfaceStyle = (config["dark"] as? Bool).map { $0 ? .dark : .light } ?? .unspecified
    let text = config["text"] as? String ?? ""
    let next: UIView
    if config["typography"] as? String == "link",
       let href = config["href"] as? String, let destination = URL(string: href) {
      let configuration = UIHostingConfiguration {
        LinkLine {
          Link(destination: destination) { Text(verbatim: text) }
        }
      }.margins(.all, .zero)
      if let host = content as? (UIView & UIContentView) {
        host.configuration = configuration
        next = host
      } else {
        next = configuration.makeContentView()
      }
    } else {
      let label = content as? UILabel ?? Caption()
      label.numberOfLines = 0
      label.font = .preferredFont(forTextStyle: .body, compatibleWith: traitCollection)
      label.adjustsFontForContentSizeCategory = true
      label.text = text
      label.accessibilityLabel = config["label"] as? String
      let heading = config["heading"] as? Bool == true
      label.accessibilityTraits = heading ? [.staticText, .header] : .staticText
      label.textAlignment = heading ? .center : .natural
      next = label
    }
    next.isUserInteractionEnabled = false
    next.isAccessibilityElement = config["accessible"] as? Bool ?? true
    next.accessibilityElementsHidden = !next.isAccessibilityElement
    if next !== content {
      next.accessibilityIdentifier = content?.accessibilityIdentifier ?? super.accessibilityIdentifier
      super.accessibilityIdentifier = nil
      content?.removeFromSuperview()
      addSubview(next)
      content = next
    }
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let content else { return }
    let natural = content.intrinsicContentSize
    let limit = bounds.width > 0 ? min(bounds.width, natural.width) : natural.width
    let proposal = CGSize(width: limit, height: .greatestFiniteMagnitude)
    let fit = content.sizeThatFits(proposal)
    let size = CGSize(width: natural.width, height: max(natural.height, fit.height))
    if size != measured, size.width >= 0, size.height > 0, size.height.isFinite {
      measured = size
      onIntrinsicSize(["width": size.width, "height": size.height])
    }
    var lineFrame = bounds
    if let label = content as? UILabel {
      // A stack centers a single label within the entire row. Let UIKit
      // position its glyphs in those coordinates instead of rounding the
      // origin of an intrinsic-width text run a second time in Yoga.
      let pixel = 1 / traitCollection.displayScale
      if let row = superview, row.subviews.count == 1,
         frame.minX > 0, frame.minY > 0,
         abs(frame.midX - row.bounds.midX) < pixel,
         abs(frame.midY - row.bounds.midY) < pixel {
        label.textAlignment = .center
        lineFrame = row.convert(row.bounds, to: self)
        // The presentation controller positions its body by hand. Center a
        // single caption at its natural height, as UILabel.sizeToFit does.
        // UIKit rows and interaction previews lay out the full line box.
        if fit.height == natural.height,
           sequence(first: self as UIResponder, next: { $0.next })
             .first(where: { $0 is UIViewController }) is PresentationContentController {
          if label.accessibilityTraits.contains(.header),
             natural.height <= ceil(label.font.lineHeight), natural.width <= lineFrame.width {
            // A centered title and a centered line of text can land on
            // different fractional pixels. Position the entire label once.
            label.textAlignment = .natural
            label.sizeToFit()
            label.center = CGPoint(x: lineFrame.midX, y: lineFrame.midY)
            return
          }
          lineFrame.origin.y = lineFrame.midY - natural.height / 2
          lineFrame.size.height = natural.height
        }
      } else {
        label.textAlignment = label.accessibilityTraits.contains(.header) ? .center : .natural
      }
    }
    content.frame = lineFrame
  }
}
