import UIKit

struct SymbolState: Equatable {
  var name: String?
  var trigger: String?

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
