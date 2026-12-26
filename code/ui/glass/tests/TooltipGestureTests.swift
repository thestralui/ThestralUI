import UIKit

@main
struct TooltipGestureTests {
  @MainActor
  static func main() {
    let tooltip = TooltipView(appContext: nil)
    tooltip.text = "Play notification"
    let control = UISwitch()
    let face = UIView()
    tooltip.addSubview(control)
    control.addSubview(face)
    let hold = UILongPressGestureRecognizer()
    let pan = UIPanGestureRecognizer()
    let tap = UITapGestureRecognizer()
    face.addGestureRecognizer(hold)
    face.addGestureRecognizer(pan)
    control.addGestureRecognizer(tap)

    let delegate: UIGestureRecognizerDelegate = tooltip
    let help = UILongPressGestureRecognizer()
    func waitsForHelp(_ other: UIGestureRecognizer) -> Bool {
      delegate.gestureRecognizer?(help, shouldBeRequiredToFailBy: other) ?? false
    }
    precondition(waitsForHelp(hold), "A switch hold must wait for its enclosing tooltip")
    precondition(!waitsForHelp(pan) && !waitsForHelp(tap), "A tap or drag must remain native")
    tooltip.text = ""
    precondition(!waitsForHelp(hold), "Empty help must leave switch gestures alone")
    tooltip.text = "More"
    precondition(waitsForHelp(hold))
    let other = UISwitch()
    other.addSubview(face)
    precondition(!waitsForHelp(hold), "An unrelated switch must remain independent")
    tooltip.addSubview(face)
    precondition(!waitsForHelp(hold), "An ordinary long press must remain independent")
    print("Passed iOS tooltip and switch gesture arbitration.")
  }
}
