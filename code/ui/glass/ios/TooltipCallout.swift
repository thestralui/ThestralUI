import UIKit

@MainActor
enum TooltipCallout {
  static func show(_ text: String, from trigger: UIView) -> UIView? {
    guard !text.isEmpty, let window = trigger.window else { return nil }
    let safe = window.bounds.inset(by: window.safeAreaInsets).insetBy(dx: 8, dy: 8)
    let anchor = trigger.convert(trigger.bounds, to: window)
    guard anchor.intersects(window.bounds), safe.width >= 48 else { return nil }

    let label = UILabel()
    label.text = text
    label.textColor = .label
    label.font = .preferredFont(forTextStyle: .subheadline, compatibleWith: trigger.traitCollection)
    label.adjustsFontForContentSizeCategory = true
    label.numberOfLines = 0
    label.textAlignment = .center
    let size = label.sizeThatFits(CGSize(width: safe.width - 28, height: .greatestFiniteMagnitude))

    let gap: CGFloat = 6
    let arrow: CGFloat = 8
    let above = anchor.minY - gap - safe.minY
    let below = safe.maxY - anchor.maxY - gap
    let desired = ceil(size.height) + 16 + arrow
    let onTop = above >= desired || above >= below
    let height = min(desired, onTop ? above : below)
    guard height >= ceil(label.font.lineHeight) + 16 + arrow else { return nil }
    let width = min(safe.width, max(48, ceil(size.width) + 28))
    let x = min(max(round(anchor.midX - width / 2), safe.minX), safe.maxX - width)
    let y = onTop ? anchor.minY - gap - height : anchor.maxY + gap
    let bubble = UIView(frame: CGRect(x: x, y: y, width: width, height: height))
    bubble.isUserInteractionEnabled = false
    // The trigger already exposes the text as its accessibility hint.
    bubble.accessibilityElementsHidden = true
    bubble.overrideUserInterfaceStyle = trigger.traitCollection.userInterfaceStyle

    let body = CGRect(x: 0, y: onTop ? 0 : arrow, width: width, height: height - arrow)
    let outline = UIBezierPath(roundedRect: body, cornerRadius: 14)
    let center = min(max(24, anchor.midX - x), width - 24)
    let edge = onTop ? body.maxY : body.minY
    let direction: CGFloat = onTop ? 1 : -1
    func point(_ dx: CGFloat, _ dy: CGFloat) -> CGPoint {
      CGPoint(x: center + dx * direction, y: edge + dy * direction)
    }
    outline.move(to: point(10, 0))
    outline.addCurve(to: point(0, arrow), controlPoint1: point(5, 0), controlPoint2: point(2, arrow))
    outline.addCurve(to: point(-10, 0), controlPoint1: point(-2, arrow), controlPoint2: point(-5, 0))
    outline.close()

    let material = UIVisualEffectView(effect: UIBlurEffect(style: .systemMaterial))
    material.frame = bubble.bounds
    let mask = UIView(frame: bubble.bounds)
    let shape = CAShapeLayer()
    shape.path = outline.cgPath
    mask.layer.addSublayer(shape)
    material.mask = mask
    bubble.layer.shadowPath = outline.cgPath
    bubble.layer.shadowOffset = CGSize(width: 0, height: 2)
    bubble.layer.shadowRadius = 8
    bubble.layer.shadowOpacity = 0.2
    label.frame = body.insetBy(dx: 14, dy: 8)
    material.contentView.addSubview(label)
    bubble.addSubview(material)
    window.addSubview(bubble)
    return bubble
  }
}
