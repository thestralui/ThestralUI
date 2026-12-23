import UIKit

@MainActor
enum InteractionPreview {
  // UIKit derives the highlight shape from its source view. Transparent
  // layout wrappers have no shape of their own. Only unwrap a single,
  // full-size child so a composite or decorated trigger stays intact.
  static func liftTarget(in host: UIView) -> UIView? {
    var view = host
    while !(view is UIControl), !(view is UIScrollView), !(view is UIVisualEffectView),
          view.alpha == 1, type(of: view.layer) == CALayer.self, view.layer.contents == nil,
          (view.backgroundColor?.cgColor.alpha ?? 0) == 0,
          view.layer.borderWidth == 0, view.layer.cornerRadius == 0,
          view.layer.mask == nil, view.layer.shadowOpacity == 0 {
      let visible = view.subviews.filter { !$0.isHidden && $0.alpha > 0 }
      guard visible.count == 1, let child = visible.first,
            CATransform3DIsIdentity(child.layer.transform), child.frame == view.bounds,
            view.layer.sublayers?.allSatisfy({
              $0 === child.layer || $0.isHidden || $0.opacity == 0
            }) == true else { break }
      view = child
    }
    return view === host ? nil : view
  }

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
    imageView.isAccessibilityElement = true
    imageView.accessibilityLabel = source.accessibilityLabel ?? source.subviews.compactMap(\.accessibilityLabel).joined(separator: ", ")
    controller.view = imageView
    controller.preferredContentSize = source.bounds.size
    return controller
  }

  static func editMenu(suggested: [UIMenuElement], additional: UIMenu) -> UIMenu {
    UIMenu(children: suggested + additional.children)
  }
}
