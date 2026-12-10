import UIKit

@MainActor
enum InteractionPreview {
  static func canLiftCard(_ card: UIView, at point: CGPoint) -> Bool {
    var hit = card.hitTest(point, with: nil)
    while let view = hit, view !== card {
      // A control owns its entire native hit area, including interactive descendants.
      if view is UIControl { return false }
      hit = view.superview
    }
    return hit === card
  }

  static func controller(source: UIView, capturesVisibleHierarchy: Bool = false) -> UIViewController? {
    guard source.bounds.width > 0, source.bounds.height > 0 else { return nil }
    let renderer = UIGraphicsImageRenderer(bounds: source.bounds)
    let visibleImage: UIImage? = {
      guard capturesVisibleHierarchy, source.window != nil else { return nil }
      // UIKit composites glass controls outside their backing layers.
      var complete = false
      let visible = renderer.image { _ in
        complete = source.drawHierarchy(in: source.bounds, afterScreenUpdates: false)
      }
      return complete ? visible : nil
    }()
    // Explicit preview content can be hosted inside a transparent React view.
    let image = visibleImage ?? renderer.image { source.layer.render(in: $0.cgContext) }
    let controller = UIViewController()
    let imageView = UIImageView(image: image)
    imageView.contentMode = .scaleAspectFit
    controller.view = imageView
    controller.preferredContentSize = source.bounds.size
    return controller
  }

  static func editMenu(suggested: [UIMenuElement], additional: UIMenu) -> UIMenu {
    UIMenu(children: suggested + additional.children)
  }
}
