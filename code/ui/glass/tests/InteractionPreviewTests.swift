import UIKit

private final class GradientTrigger: UIView {
  override class var layerClass: AnyClass { CAGradientLayer.self }
}

@MainActor
private final class CompositedView: UIView {
  var completes = true
  var hierarchyReads = 0

  override func drawHierarchy(in rect: CGRect, afterScreenUpdates afterUpdates: Bool) -> Bool {
    hierarchyReads += 1
    UIColor.blue.setFill()
    UIRectFill(rect)
    return completes
  }
}

@main
struct InteractionPreviewTests {
  @MainActor
  static func pixel(in controller: UIViewController) -> [UInt8] {
    let image = (controller.view as! UIImageView).image!.cgImage!
    var pixel = [UInt8](repeating: 0, count: 4)
    let canvas = CGContext(data: &pixel, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4,
                           space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    canvas.draw(image, in: CGRect(x: 0, y: 0, width: 1, height: 1))
    return pixel
  }

  @MainActor
  static func main() {
    let trigger = UIView(frame: CGRect(x: 0, y: 0, width: 240, height: 80))
    let layout = UIView(frame: trigger.bounds)
    let station = UILabel(frame: layout.bounds)
    station.backgroundColor = .systemBackground
    station.layer.cornerRadius = 12
    station.clipsToBounds = true
    trigger.addSubview(layout)
    layout.addSubview(station)
    let accessory = UIView(frame: layout.bounds)
    accessory.isHidden = true
    layout.addSubview(accessory)
    precondition(InteractionPreview.liftTarget(in: trigger) === station)
    accessory.isHidden = false
    precondition(InteractionPreview.liftTarget(in: trigger) === layout)
    layout.frame = layout.frame.insetBy(dx: 4, dy: 4)
    precondition(InteractionPreview.liftTarget(in: trigger) == nil)
    layout.frame = trigger.bounds
    trigger.layer.cornerRadius = 8
    precondition(InteractionPreview.liftTarget(in: trigger) == nil)
    trigger.layer.cornerRadius = 0
    let artwork = CAGradientLayer()
    trigger.layer.insertSublayer(artwork, at: 0)
    precondition(InteractionPreview.liftTarget(in: trigger) == nil)
    artwork.removeFromSuperlayer()
    let gradient = GradientTrigger(frame: trigger.bounds)
    gradient.addSubview(UIView(frame: gradient.bounds))
    precondition(InteractionPreview.liftTarget(in: gradient) == nil)
    trigger.backgroundColor = .systemBlue
    precondition(InteractionPreview.liftTarget(in: trigger) == nil)
    print("Menu highlights preserve the source shape and keep composite content together.")

    let holder = UIView()
    holder.alpha = 0
    let custom = UIView(frame: CGRect(x: 0, y: 0, width: 100, height: 44))
    custom.backgroundColor = .red
    holder.addSubview(custom)
    let preview = InteractionPreview.controller(source: custom)!
    precondition(preview.preferredContentSize == custom.bounds.size)
    let customPixel = pixel(in: preview)
    precondition(customPixel[0] > 240 && customPixel[3] == 255)
    precondition(custom.superview === holder)
    precondition(InteractionPreview.controller(source: UIView()) == nil)
    let card = CompositedView(frame: custom.bounds)
    card.backgroundColor = .red
    let window = UIWindow(frame: card.bounds)
    window.addSubview(card)
    let row = UIView(frame: card.bounds)
    card.addSubview(row)
    let nestedButton = UIButton(type: .system)
    nestedButton.frame = CGRect(x: 55, y: 0, width: 45, height: 44)
    row.addSubview(nestedButton)
    let interactiveContent = UIView(frame: nestedButton.bounds.insetBy(dx: 4, dy: 4))
    nestedButton.addSubview(interactiveContent)
    precondition(!InteractionPreview.canLiftCard(card, at: CGPoint(x: 56, y: 2)))
    precondition(!InteractionPreview.canLiftCard(card, at: CGPoint(x: 75, y: 20)))
    precondition(InteractionPreview.canLiftCard(card, at: CGPoint(x: 12, y: 20)))
    precondition(!InteractionPreview.canLiftCard(card, at: CGPoint(x: -2, y: 20)))
    row.removeFromSuperview()
    print("Card lifting accepts its content and excludes the nested native button and its descendants.")
    let composed = InteractionPreview.controller(source: card, capturesVisibleHierarchy: true)!
    precondition(pixel(in: composed)[2] > 240 && card.hierarchyReads == 1)
    card.completes = false
    let partial = InteractionPreview.controller(source: card, capturesVisibleHierarchy: true)!
    precondition(pixel(in: partial)[0] > 240 && card.hierarchyReads == 2)
    let explicit = InteractionPreview.controller(source: card)!
    precondition(pixel(in: explicit)[0] > 240 && card.hierarchyReads == 2)
    card.removeFromSuperview()
    let detached = InteractionPreview.controller(source: card, capturesVisibleHierarchy: true)!
    precondition(pixel(in: detached)[0] > 240 && card.hierarchyReads == 2)
    let selection = UICommand(title: "Copy", action: #selector(UIResponderStandardEditActions.copy(_:)))
    let append = UIAction(title: "Share") { _ in }
    let combined = InteractionPreview.editMenu(suggested: [selection], additional: UIMenu(children: [append]))
    precondition(combined.children[0] === selection && combined.children[1] === append)
    print("Visible and custom previews preserve composition, fallback pixels and row ownership. System edit commands survive custom actions.")
  }
}
