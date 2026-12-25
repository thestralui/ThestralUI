import UIKit
import LinkPresentation

// The presenter can be unavailable for several prop commits. Only a new
// opening may arm a handoff, even if the owner rejects a later dismissal.
struct SheetEntryAnimation {
  private var open = false
  private var skip = false

  mutating func update(open: Bool, skipNextAnimation: Bool) {
    guard self.open != open else { return }
    self.open = open
    skip = open && skipNextAnimation
  }

  mutating func consumeAnimated() -> Bool {
    defer { skip = false }
    return !skip
  }
}

enum ContentPresentationPhase {
  case hidden, pendingDialog, presenting, presented, dismissing, awaitingDialogOwner

  enum Effect { case none, cancelledOpen, restoreFocus }

  // Remember the request even if both prop commits precede the first
  // scheduled UIKit update, or the presenting controller is still animating.
  mutating func requestDialog() {
    if self == .hidden { self = .pendingDialog }
  }

  mutating func reconcileDialog(open: Bool, awaitingResponse: Bool, attached: Bool = true) -> Effect {
    switch self {
    case .pendingDialog where !open:
      self = .hidden
      return .cancelledOpen
    case .awaitingDialogOwner where !open || !attached:
      self = .hidden
      return .restoreFocus
    case .awaitingDialogOwner where !awaitingResponse:
      self = .pendingDialog
    default: break
    }
    return .none
  }

  mutating func removed(dialogStillOpen: Bool, attached: Bool = true) -> Effect {
    // Unmounting while open does not send a final open=false prop. Only a
    // live owner can decline a dismissal and present again.
    let canReopen = dialogStillOpen && attached
    self = canReopen ? .awaitingDialogOwner : .hidden
    return canReopen ? .none : .restoreFocus
  }
}

struct PresentationFailure: LocalizedError {
  let reason: String
  init(_ reason: String) { self.reason = reason }
  var errorDescription: String? { reason }
}

private class ShareSource: NSObject, UIActivityItemSource {
  let item: Any
  let subject: String

  init(item: Any, title: String) {
    self.item = item
    subject = title
  }

  func activityViewControllerPlaceholderItem(_ activityViewController: UIActivityViewController) -> Any { item }

  func activityViewController(_ activityViewController: UIActivityViewController,
                              itemForActivityType activityType: UIActivity.ActivityType?) -> Any? { item }

  func activityViewController(_ activityViewController: UIActivityViewController,
                              subjectForActivityType activityType: UIActivity.ActivityType?) -> String {
    subject
  }
}

// UIKit checks for this optional selector before generating its own preview.
// Advertising it for plain text or images suppresses the system preview even
// when the implementation returns nil.
private final class ShareLinkSource: ShareSource {
  private let metadata = LPLinkMetadata()

  init(url: URL, title: String, image: UIImage? = nil) {
    super.init(item: url, title: title)
    metadata.url = url
    metadata.originalURL = url
    metadata.title = title
    if let image {
      let provider = NSItemProvider(object: image)
      metadata.imageProvider = provider
      metadata.iconProvider = provider
    }
  }

  @objc func activityViewControllerLinkMetadata(_ activityViewController: UIActivityViewController) -> LPLinkMetadata? {
    metadata
  }
}

@MainActor
enum SystemPresentations {
  static func arrow(for placement: String?) -> UIPopoverArrowDirection {
    switch placement {
    case "top": return .down
    case "bottom": return .up
    case "left": return .right
    case "right": return .left
    default: return .any
    }
  }

  static func sheetStyle(prefersFormSheet: Bool, width: UIUserInterfaceSizeClass) -> UIModalPresentationStyle {
    prefersFormSheet && width == .regular ? .formSheet : .pageSheet
  }

  /// UIKit invalidates these constraints as the docked keyboard moves, including interactive dismissal.
  static func constrainBody(_ body: UIView, in root: UIView, keyboardTop: NSLayoutYAxisAnchor) -> NSLayoutConstraint {
    body.translatesAutoresizingMaskIntoConstraints = false
    let safe = root.safeAreaLayoutGuide
    let top = body.topAnchor.constraint(equalTo: safe.topAnchor)
    let preferredBottom = body.bottomAnchor.constraint(equalTo: safe.bottomAnchor)
    preferredBottom.priority = .defaultHigh
    NSLayoutConstraint.activate([
      top, body.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
      body.trailingAnchor.constraint(equalTo: safe.trailingAnchor), preferredBottom,
      body.bottomAnchor.constraint(lessThanOrEqualTo: safe.bottomAnchor),
      body.bottomAnchor.constraint(lessThanOrEqualTo: keyboardTop)
    ])
    return top
  }

  static func styleContent(_ content: UIViewController, sheet: UISheetPresentationController?, anchored: Bool) {
    let appearance = content.overrideUserInterfaceStyle
    for presentation in [content.presentationController, sheet].compactMap({ $0 }) {
      if #available(iOS 17, *) {
        if appearance == .unspecified {
          presentation.traitOverrides.remove(UITraitUserInterfaceStyle.self)
        } else {
          presentation.traitOverrides.userInterfaceStyle = appearance
        }
      } else if presentation.overrideTraitCollection?.userInterfaceStyle != appearance {
        presentation.overrideTraitCollection = appearance == .unspecified ? nil : UITraitCollection(userInterfaceStyle: appearance)
      }
    }
    // Popovers and adaptive sheets resolve their own material in the current design.
  }

  private static func localImage(_ value: String?) -> UIImage? {
    guard let value, let url = URL(string: value) else { return nil }
    if url.isFileURL { return UIImage(contentsOfFile: url.path) }
    if url.scheme == "data", let data = try? Data(contentsOf: url) { return UIImage(data: data) }
    return nil
  }

  static func activityItems(_ request: [String: Any]) throws -> [Any] {
    guard let items = request["items"] as? [[String: Any]], !items.isEmpty else {
      throw PresentationFailure("Sharing requires a nonempty item.")
    }
    func titled(_ item: Any) -> Any {
      let title = request["title"] as? String
      if let url = item as? URL {
        guard let title, !title.isEmpty else { return url }
        return ShareLinkSource(url: url, title: title)
      }
      // UIActivityItemSource changes UIKit's preview even if it implements no
      // link metadata selector. Only wrap items that supply a Mail subject.
      guard let subject = request["iosSubject"] as? String ?? title, !subject.isEmpty else { return item }
      return ShareSource(item: item, title: subject)
    }
    return try items.map { item in
      guard let value = item["value"] as? String, !value.isEmpty else {
        throw PresentationFailure("A share item needs a value.")
      }
      switch item["type"] as? String {
      case "text": return titled(value)
      case "url":
        if let url = URL(string: value), url.scheme != nil {
          if let preview = item["preview"] as? [String: Any], let title = preview["title"] as? String, !title.isEmpty {
            return ShareLinkSource(url: url, title: title, image: localImage(preview["imageURL"] as? String))
          }
          return titled(url)
        }
      case "image":
        if let image = localImage(value) { return titled(image) }
      default: break
      }
      throw PresentationFailure("Invalid share item. Use an absolute URL or a local image.")
    }
  }

  static func share(_ request: [String: Any]) throws -> UIActivityViewController {
    let controller = UIActivityViewController(activityItems: try activityItems(request), applicationActivities: nil)
    controller.title = request["title"] as? String
    controller.excludedActivityTypes = (request["excludedActivityTypes"] as? [String])?.map(UIActivity.ActivityType.init(rawValue:))
    return controller
  }

  static func dialog(_ request: [String: Any], style: UIAlertController.Style,
                     onAction: @escaping (String, [String: String]) -> Void) throws -> UIAlertController {
    let alert = UIAlertController(title: request["title"] as? String,
                                  message: request["message"] as? String, preferredStyle: style)
    guard let actions = request["actions"] as? [[String: Any]], !actions.isEmpty else {
      throw PresentationFailure("A dialog needs an action.")
    }
    guard actions.filter({ $0["role"] as? String == "cancel" }).count <= 1 else {
      throw PresentationFailure("A dialog can have one cancel action.")
    }
    if style == .alert {
      for field in request["fields"] as? [[String: Any]] ?? [] {
        alert.addTextField {
          $0.accessibilityIdentifier = field["id"] as? String
          $0.accessibilityLabel = field["label"] as? String ?? field["placeholder"] as? String ?? field["id"] as? String
          $0.placeholder = field["placeholder"] as? String
          $0.text = field["value"] as? String
          $0.autocorrectionType = .no
          $0.spellCheckingType = .no
          $0.isSecureTextEntry = field["secure"] as? Bool ?? false
        }
      }
    }
    for item in actions {
      guard let id = item["id"] as? String, let title = item["title"] as? String else {
        throw PresentationFailure("A dialog action needs an ID and a title.")
      }
      let role = item["role"] as? String
      let action = UIAlertAction(title: title, style: role == "cancel" ? .cancel : role == "destructive" ? .destructive : .default) { [weak alert] _ in
        onAction(id, values(in: alert))
      }
      action.accessibilityIdentifier = id
      action.isEnabled = item["disabled"] as? Bool != true
      alert.addAction(action)
    }
    return alert
  }

  static func values(in alert: UIAlertController?) -> [String: String] {
    var result: [String: String] = [:]
    for field in alert?.textFields ?? [] {
      if let id = field.accessibilityIdentifier { result[id] = field.text ?? "" }
    }
    return result
  }

  static func prepare(_ controller: UIViewController, anchorID: String?, host: UIView,
                      dismissal: UIPopoverPresentationControllerDelegate) {
    // UIKit owns the internal presentation delegate of an alert and observes activity completion itself.
    if (controller as? UIAlertController)?.preferredStyle == .alert { return }
    guard let popover = controller.popoverPresentationController else { return }
    anchor(popover, to: anchorID, in: host)
    if controller is UIAlertController { popover.delegate = dismissal }
  }

  static func anchor(_ popover: UIPopoverPresentationController?, to id: String?, in host: UIView) {
    guard let popover else { return }
    if let id, let source = find(id, in: host.window ?? host) {
      popover.sourceView = source
      popover.sourceRect = source.bounds
    } else {
      popover.sourceView = host
      popover.sourceRect = CGRect(x: host.bounds.midX, y: host.bounds.midY, width: PlatformLayout.minimumFittingDimension, height: PlatformLayout.minimumFittingDimension)
      popover.permittedArrowDirections = []
    }
  }

  private static func find(_ id: String, in view: UIView) -> UIView? {
    guard !view.isHidden, view.alpha > 0.01 else { return nil }
    if view.accessibilityIdentifier == id, !view.bounds.isEmpty,
       view.window.map({ $0.bounds.intersects(view.convert(view.bounds, to: $0)) }) ?? true { return view }
    for child in view.subviews.reversed() {
      if let match = find(id, in: child) { return match }
    }
    return nil
  }
}

/// Maps ThestralUI's descending snap positions to UIKit's ascending detents.
@MainActor
struct PresentationDetents: Equatable {
  enum Point: Equatable {
    case percent(CGFloat)
    case height(CGFloat)
    case fit

    func height(maximum: CGFloat, content: CGFloat) -> CGFloat {
      let requested: CGFloat
      switch self {
      case .percent(let value): requested = maximum * value / 100
      case .height(let value): requested = value
      case .fit: requested = content
      }
      return min(maximum, max(1, requested))
    }
  }

  let points: [Point]

  init(_ values: [[String: Any]]) {
    points = values.compactMap { value in
      switch value["type"] as? String {
      case "fit": return .fit
      case "height": return (value["value"] as? NSNumber).map { .height(CGFloat(truncating: $0)) }
      case "percent": return (value["value"] as? NSNumber).map { .percent(CGFloat(truncating: $0)) }
      default: return nil
      }
    }
  }

  func identifier(_ position: Int) -> UISheetPresentationController.Detent.Identifier {
    switch points[position] {
    case .percent(50): return .medium
    case .percent(100): return .large
    default: return .init("position-\(position)")
    }
  }

  func configure(_ sheet: UISheetPresentationController, position: Int, locked: Bool, contentHeight: @escaping () -> CGFloat) {
    let indices = points.indices.reversed().filter { !locked || $0 == position }
    sheet.detents = indices.map { index in
      let point = points[index]
      if point == .percent(50) { return .medium() }
      if point == .percent(100) { return .large() }
      return .custom(identifier: identifier(index)) { context in
        point.height(maximum: context.maximumDetentValue, content: contentHeight())
      }
    }
    sheet.selectedDetentIdentifier = identifier(position)
    sheet.prefersGrabberVisible = !locked && indices.count > 1
    sheet.prefersScrollingExpandsWhenScrolledToEdge = !locked
  }
}
