import UIKit

@main
struct SystemSymbolTests {
  @MainActor
  static func main() {
    let outline = SymbolState(name: "bookmark", trigger: "false")
    let saved = SymbolState(name: "bookmark.fill", trigger: "true")
    for effect in ["replace", "bounce", "pulse"] {
      precondition(outline.change(from: nil, effect: effect, reduceMotion: false, crossFade: false) == nil)
      precondition(saved.change(from: saved, effect: effect, reduceMotion: false, crossFade: false) == nil)
      precondition(saved.change(from: outline, effect: effect, reduceMotion: false, crossFade: false) == effect)
      precondition(saved.change(from: outline, effect: effect, reduceMotion: true, crossFade: false) == nil)
      precondition(saved.change(from: outline, effect: effect, reduceMotion: false, crossFade: true) == nil)
    }
    let repeated = SymbolState(name: "bookmark", trigger: "1")
    precondition(repeated.change(from: outline, effect: "replace", reduceMotion: false, crossFade: false) == nil)
    precondition(repeated.change(from: outline, effect: "pulse", reduceMotion: false, crossFade: false) == "pulse")
    for size: CGFloat in [14, 16] {
      let host = UIView(frame: CGRect(x: 0, y: 0, width: size, height: size))
      let mark = UIImageView()
      mark.constrainSymbol(to: host)
      let close = SymbolState(name: "xmark")
      let configuration = UIImage.SymbolConfiguration(pointSize: size, weight: .regular)
      mark.image = close.image(configuration: configuration, fitToFrame: true)
      host.layoutIfNeeded()
      precondition(mark.image != nil && mark.frame == host.bounds)
      mark.image = close.image(configuration: configuration, fitToFrame: false)
      host.layoutIfNeeded()
      let standard = UIImage(systemName: "xmark", withConfiguration: configuration)
      precondition(mark.image?.alignmentRectInsets == standard?.alignmentRectInsets)
    }
    for name in ["star.fill", "heart.fill", "plus.circle.fill"] {
      let image = UIImage(systemName: name, withConfiguration: UIImage.SymbolConfiguration(pointSize: 42))
      let reference = UIImageView(image: image)
      let stack = UIStackView(arrangedSubviews: [reference])
      stack.frame = CGRect(x: 0, y: 0, width: 42, height: 42)
      NSLayoutConstraint.activate([
        reference.widthAnchor.constraint(equalToConstant: 42),
        reference.heightAnchor.constraint(equalToConstant: 42)
      ])
      let host = UIView(frame: stack.frame)
      let symbol = UIImageView()
      symbol.constrainSymbol(to: host)
      symbol.image = image
      stack.layoutIfNeeded()
      host.layoutIfNeeded()
      precondition(symbol.frame == reference.frame)
    }
    let names = ["play.fill", "speaker.slash.fill", "speaker.wave.2.fill", "person.crop.circle", "arrow.left", "arrow.right",
      "arrow.up", "arrow.up.right", "arrow.up.left", "bookmark", "bookmark.fill", "checkmark", "chevron.down", "chevron.left",
      "chevron.right", "questionmark.circle", "clock", "safari", "flame", "flame.fill", "heart", "heart.fill", "house",
      "mappin", "phone", "location", "figure.walk", "plus", "minus", "magnifyingglass", "slider.horizontal.3", "square.and.arrow.up",
      "sparkles", "star", "star.fill", "tag", "ticket", "fork.knife", "xmark", "bell.badge", "captions.bubble", "movieclapper",
      "calendar", "bag", "paintpalette", "volleyball", "scissors", "photo", "arrow.down.right", "arrow.down.left", "bell", "mic", "car",
      "banknote", "link", "party.popper", "party.popper.fill", "wineglass", "guitars", "headphones", "music.note",
      "bell.badge.fill", "tag.fill", "ticket.fill", "house.fill"]
    for name in names {
      precondition(UIImage(systemName: name) != nil, name)
    }
    print("Symbol transitions, motion settings and \(names.count) system image lookups passed.")
  }
}
