import UIKit

@MainActor
enum TooltipCallout {
  static func show(_ text: String, from trigger: UIView) -> UIView? {
    guard !text.isEmpty, let window = trigger.window else { return nil }
    let gap = PlatformLayout.accessoryGap
    let radius = PlatformLayout.roundedButtonRadius
    let arrow = gap
    // Leave a full corner radius on each side of the arrow base.
    let clearance = radius * 2
    let safe = window.bounds.inset(by: window.safeAreaInsets).insetBy(dx: gap, dy: gap)
    let anchor = trigger.convert(trigger.bounds, to: window)
    guard anchor.intersects(window.bounds), safe.width >= clearance * 2 else { return nil }

    let label = UILabel()
    label.text = text
    label.textColor = .label
    if #available(iOS 17.0, *) {
      label.traitOverrides.preferredContentSizeCategory = trigger.traitCollection.preferredContentSizeCategory
      label.updateTraitsIfNeeded()
    }
    label.font = .preferredFont(forTextStyle: .subheadline, compatibleWith: trigger.traitCollection)
    label.adjustsFontForContentSizeCategory = true
    label.numberOfLines = 0
    label.textAlignment = .center
    let size = label.sizeThatFits(CGSize(width: safe.width - radius * 2, height: .greatestFiniteMagnitude))

    let above = anchor.minY - gap - safe.minY
    let below = safe.maxY - anchor.maxY - gap
    let desired = ceil(size.height) + gap * 2 + arrow
    let onTop = above >= desired || above >= below
    let height = min(desired, onTop ? above : below)
    guard height >= ceil(label.font.lineHeight) + gap * 2 + arrow else { return nil }
    let width = min(safe.width, max(clearance * 2, ceil(size.width) + radius * 2))
    let x = min(max(round(anchor.midX - width / 2), safe.minX), safe.maxX - width)
    let y = onTop ? anchor.minY - gap - height : anchor.maxY + gap
    let bubble = UIView(frame: CGRect(x: x, y: y, width: width, height: height))
    bubble.isUserInteractionEnabled = false
    // The trigger already exposes the text as its accessibility hint.
    bubble.accessibilityElementsHidden = true
    bubble.overrideUserInterfaceStyle = trigger.traitCollection.userInterfaceStyle

    let body = CGRect(x: 0, y: onTop ? 0 : arrow, width: width, height: height - arrow)
    let outline = UIBezierPath(roundedRect: body, cornerRadius: radius)
    let center = min(max(clearance, anchor.midX - x), width - clearance)
    let edge = onTop ? body.maxY : body.minY
    let direction: CGFloat = onTop ? 1 : -1
    func point(_ dx: CGFloat, _ dy: CGFloat) -> CGPoint {
      CGPoint(x: center + dx * direction, y: edge + dy * direction)
    }
    outline.move(to: point(radius, 0))
    outline.addCurve(to: point(0, arrow), controlPoint1: point(radius / 2, 0), controlPoint2: point(arrow / 4, arrow))
    outline.addCurve(to: point(-radius, 0), controlPoint1: point(-arrow / 4, arrow), controlPoint2: point(-radius / 2, 0))
    outline.close()

    let material = UIVisualEffectView(effect: UIBlurEffect(style: .systemMaterial))
    material.frame = bubble.bounds
    let mask = UIView(frame: bubble.bounds)
    let shape = CAShapeLayer()
    shape.path = outline.cgPath
    mask.layer.addSublayer(shape)
    material.mask = mask
    bubble.layer.shadowPath = outline.cgPath
    bubble.layer.shadowOffset = CGSize(width: .zero, height: gap / 4)
    bubble.layer.shadowRadius = gap
    bubble.layer.shadowOpacity = 0.2
    label.frame = body.insetBy(dx: radius, dy: gap)
    material.contentView.addSubview(label)
    bubble.addSubview(material)
    window.addSubview(bubble)
    return bubble
  }
}
