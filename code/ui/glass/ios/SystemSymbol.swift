import UIKit

struct SymbolState: Equatable {
  var name: String?
  var trigger: String?

  func image(configuration: UIImage.SymbolConfiguration, fitToFrame: Bool) -> UIImage? {
    let image = name.flatMap { UIImage(systemName: $0, withConfiguration: configuration) }
    // An authored skin measures the drawing frame. Other symbols align by
    // their optical bounds, just like an image in a UIKit stack.
    return fitToFrame ? image?.withAlignmentRectInsets(.zero) : image
  }

  /// A state refresh or the first draw must never replay feedback.
  func change(from previous: Self?, effect: String?, reduceMotion: Bool, crossFade: Bool) -> String? {
    guard !reduceMotion, !crossFade, let previous, previous != self else { return nil }
    switch effect {
    case "replace": return previous.name != name ? effect : nil
    case "bounce", "pulse": return effect
    default: return nil
    }
  }
}

extension UIImageView {
  // The symbol’s alignment rectangle can differ from its drawing frame. Use
  // the same anchors as a native stack so glyphs share UIKit’s optical center.
  func constrainSymbol(to host: UIView) {
    host.addSubview(self)
    translatesAutoresizingMaskIntoConstraints = false
    NSLayoutConstraint.activate([
      centerXAnchor.constraint(equalTo: host.centerXAnchor),
      centerYAnchor.constraint(equalTo: host.centerYAnchor),
      widthAnchor.constraint(equalTo: host.widthAnchor),
      heightAnchor.constraint(equalTo: host.heightAnchor)
    ])
  }
}

@available(iOS 17.0, *)
extension UIImageView {
  func playSymbolChange(_ effect: String?, image: UIImage?) {
    switch effect {
    case "replace":
      if let image { setSymbolImage(image, contentTransition: .replace) }
    case "bounce": addSymbolEffect(.bounce, options: .nonRepeating)
    case "pulse": addSymbolEffect(.pulse, options: .nonRepeating)
    default: break
    }
  }
}
