import UIKit

@main
struct TooltipCalloutTests {
  @MainActor
  static func main() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
    let trigger = UIView(frame: CGRect(x: 115, y: 400, width: 160, height: 48))
    precondition(TooltipCallout.show("Details", from: trigger) == nil)
    window.addSubview(trigger)
    precondition(TooltipCallout.show("", from: trigger) == nil)

    let above = TooltipCallout.show("Details", from: trigger)!
    precondition(above.frame.maxY < trigger.frame.minY)
    precondition(abs(above.center.x - trigger.center.x) <= 0.5)
    precondition(!above.isUserInteractionEnabled && above.accessibilityElementsHidden)
    let effect = above.subviews.first as! UIVisualEffectView
    let label = effect.contentView.subviews.first as! UILabel
    precondition(effect.effect is UIBlurEffect && label.text == "Details")
    precondition(label.adjustsFontForContentSizeCategory && label.textColor == .label)
    let path = above.layer.shadowPath!
    precondition(path.contains(CGPoint(x: trigger.center.x - above.frame.minX, y: above.bounds.maxY - 2)))
    precondition(!path.contains(CGPoint(x: 5, y: above.bounds.maxY - 2)))
    above.removeFromSuperview()

    trigger.frame = CGRect(x: 0, y: 12, width: 72, height: 44)
    trigger.traitOverrides.preferredContentSizeCategory = .accessibilityLarge
    trigger.updateTraitsIfNeeded()
    let below = TooltipCallout.show("Details about this station and departure times", from: trigger)!
    precondition(below.frame.minY > trigger.frame.maxY && below.frame.minX >= 8)
    let largeEffect = below.subviews.first as! UIVisualEffectView
    let largeLabel = largeEffect.contentView.subviews.first as! UILabel
    precondition(largeLabel.font.pointSize > label.font.pointSize)
    precondition(below.bounds.height > above.bounds.height)
    precondition(below.layer.shadowPath!.contains(CGPoint(x: trigger.center.x - below.frame.minX, y: 2)))
    below.removeFromSuperview()

    trigger.frame.origin = CGPoint(x: 318, y: 795)
    let right = TooltipCallout.show("Next departure", from: trigger)!
    precondition(right.frame.maxX <= window.bounds.maxX - 8 && right.frame.maxY < trigger.frame.minY)
    right.removeFromSuperview()
    trigger.frame.origin.y = window.bounds.maxY + 1
    precondition(TooltipCallout.show("Details", from: trigger) == nil)
    print("Tooltip callout placement, arrow, material and Dynamic Type passed")
  }
}
