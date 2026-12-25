import ExpoModulesCore
import UIKit

// Only document artwork and captions live here. Each control, including the
// material around a caption, is mounted by the public component in React.
public final class VisualFixturesModule: Module {
  public func definition() -> ModuleDefinition {
    Name("VisualFixtures")
    View(FixtureScrollBackground.self) {
      Prop("color") { (view, color: UIColor) in view.color = color }
    }
    View(FixtureArtworkView.self) {
      Prop("kind") { (view, kind: String) in view.kind = kind }
      Prop("text") { (view, text: String) in view.label.text = text }
      Prop("ink") { (view, color: UIColor?) in view.label.textColor = color ?? .white }
      Prop("bookColor") { (view, color: UIColor?) in view.book.backgroundColor = color }
      Prop("ruleColor") { (view, color: UIColor?) in view.rule.backgroundColor = color }
      OnViewDidUpdateProps { (view: FixtureArtworkView) in view.update() }
    }
  }
}

// Fabric applies the ScrollView style to an outer view. UIKit samples the
// UIScrollView itself when rendering scroll edges under translucent bars.
private final class FixtureScrollBackground: ExpoView {
  var color: UIColor? {
    didSet { scroll?.backgroundColor = color }
  }
  private weak var scroll: UIScrollView?

  override func didMoveToWindow() {
    super.didMoveToWindow()
    guard window != nil else {
      scroll = nil
      return
    }
    var ancestor = superview
    while let view = ancestor, !(view is UIScrollView) { ancestor = view.superview }
    scroll = ancestor as? UIScrollView
    scroll?.backgroundColor = color
  }
}

private final class FixtureArtworkView: ExpoView {
  var kind = ""
  let label = UILabel()
  let book = UIView(frame: CGRect(x: 0, y: 16, width: 32, height: 42))
  let rule = UIView()
  private let card = UIView()
  private let gradient = CAGradientLayer()
  private var centering: [NSLayoutConstraint] = []
  private var fill: [NSLayoutConstraint] = []

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    gradient.colors = [0x155dfc, 0x53eafd, 0xff8904, 0xfb2c36].map { value in
      UIColor(red: CGFloat(value >> 16) / 255, green: CGFloat((value >> 8) & 255) / 255,
              blue: CGFloat(value & 255) / 255, alpha: 1).cgColor
    }
    gradient.startPoint = .zero
    gradient.endPoint = CGPoint(x: 1, y: 1)
    // Fabric owns the Expo host's layer and reapplies its corner properties
    // during mounting. Keep the reference card's mask on a UIKit subview.
    card.layer.cornerRadius = 24
    card.clipsToBounds = true
    card.layer.addSublayer(gradient)
    addSubview(card)
    label.textColor = .white
    book.layer.cornerRadius = 5
    addSubview(book)
    addSubview(label)
    addSubview(rule)
    centering = [label.centerXAnchor.constraint(equalTo: centerXAnchor),
                 label.centerYAnchor.constraint(equalTo: centerYAnchor)]
    fill = [label.widthAnchor.constraint(equalTo: widthAnchor), label.heightAnchor.constraint(equalTo: heightAnchor)]
  }

  func update() {
    let row = kind == "book" || kind == "bookTitle"
    let station = kind == "station"
    label.backgroundColor = station ? book.backgroundColor : .clear
    label.isOpaque = false
    label.clipsToBounds = station
    label.layer.cornerRadius = station ? 12 : 0
    label.isUserInteractionEnabled = station
    if !station { NSLayoutConstraint.deactivate(fill) }
    card.isHidden = kind != "clock"
    book.isHidden = kind != "book"
    rule.isHidden = !row
    switch kind {
    case "clock", "clockText": label.font = .boldSystemFont(ofSize: 76)
    case "paneTitle":
      label.font = .systemFont(ofSize: 17)
      label.textColor = .label
    case "book", "bookTitle": label.font = .systemFont(ofSize: 17)
    case "option", "station", "swipe": label.font = .systemFont(ofSize: 14)
    default: label.font = .systemFont(ofSize: 14, weight: .semibold)
    }
    let leading = row || kind == "swipe"
    label.textAlignment = leading ? .natural : .center
    if leading || kind == "paneTitle" {
      NSLayoutConstraint.deactivate(centering)
      label.translatesAutoresizingMaskIntoConstraints = true
    } else {
      label.translatesAutoresizingMaskIntoConstraints = false
      NSLayoutConstraint.activate(centering)
      if station { NSLayoutConstraint.activate(fill) }
    }
    if kind == "option" {
      setViewSize(CGSize(width: ceil(label.intrinsicContentSize.width) + 32, height: 52))
    }
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    card.frame = bounds
    gradient.frame = card.bounds
    CATransaction.commit()
    if kind == "paneTitle" {
      label.sizeToFit()
      label.center = CGPoint(x: bounds.midX, y: bounds.midY)
    } else if kind == "swipe" {
      label.frame = bounds.insetBy(dx: 16, dy: 0)
    } else if kind == "book" || kind == "bookTitle" {
      label.sizeToFit()
      label.center = CGPoint(x: 50 + label.bounds.width / 2, y: 37)
      rule.frame = CGRect(x: 0, y: 74, width: bounds.width, height: 1)
    }
  }
}
