import UIKit

#if canImport(XCTest)
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class SystemComponentTests: XCTestCase {
  @MainActor func testProgress() { checkProgress() }
  @MainActor func testEmptyState() { checkEmptyState() }
  @MainActor func testDisclosure() { checkDisclosure() }
  @MainActor func testListItem() { checkListItem() }
}
#else
// The other UIKit suites also run directly in a simulator without a test bundle.
@main
struct SystemComponentTests {
  @MainActor static func main() {
    checkProgress()
    checkEmptyState()
    checkDisclosure()
    checkListItem()
    print("Progress, disclosure and list item passed.")
  }
}
#endif

private func check(_ condition: @autoclosure () -> Bool, file: StaticString = #file, line: UInt = #line) {
  #if canImport(XCTest)
  XCTAssertTrue(condition(), file: file, line: line)
  #else
  precondition(condition(), "Control check failed", file: file, line: line)
  #endif
}

@MainActor private func checkProgress() {
  let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 160, height: 44))
  let progress = SystemProgressContent()
  window.addSubview(progress)
  progress.indicatorTint = .systemOrange
  progress.bar.trackTintColor = .systemFill
  for width: CGFloat in [120, 160, 84] {
    progress.frame = CGRect(x: 0, y: 0, width: width, height: 4)
    progress.apply(["value": 0.6, "valueLabel": "3 of 5", "label": "Transfer", "testID": "progress"])
    progress.layoutIfNeeded()
    check(progress.bar.frame.width == width && progress.bounds.contains(progress.bar.frame))
    check(progress.bar.progress == 0.6 && progress.segment.isHidden)
    check(progress.bar.accessibilityIdentifier == "progress" && progress.bar.accessibilityLabel == "Transfer")
    check(progress.bar.accessibilityValue == "3 of 5")
    check(progress.bar.progressTintColor == .systemOrange && progress.bar.trackTintColor == .systemFill)
    progress.apply(["indeterminate": true, "dark": true])
    progress.layoutIfNeeded()
    check(progress.overrideUserInterfaceStyle == .dark)
    check(progress.bar.progress == 0 && progress.bar.accessibilityValue == "")
    check(!progress.segment.isHidden && progress.bounds.contains(progress.segment.frame))
    check(!progress.segment.isAccessibilityElement && progress.segment.progressTintColor == .systemOrange)
    check((progress.segment.layer.animation(forKey: "sweep") == nil) == UIAccessibility.isReduceMotionEnabled)
  }
  progress.apply(["value": 1.5])
  progress.layoutIfNeeded()
  check(progress.segment.isHidden && progress.segment.layer.animation(forKey: "sweep") == nil)
  check(progress.bar.progress == 1)
  progress.frame.size = CGSize(width: 44, height: 44)
  progress.apply(["circular": "large"])
  progress.layoutIfNeeded()
  let activity = progress.activity
  check(activity?.style == .large && activity?.isAnimating == true)
  check(activity?.color == .systemOrange && progress.bar.isHidden && progress.segment.isHidden)
  check(activity?.bounds.size == UIActivityIndicatorView(style: .large).intrinsicContentSize)
  progress.apply(["circular": "small"])
  progress.layoutIfNeeded()
  check(progress.activity === activity && activity?.style == .medium)
  progress.apply(["value": 0.5])
  check(progress.activity == nil && activity?.isAnimating == false && activity?.superview == nil)
  check(!progress.bar.isHidden && progress.bar.progress == 0.5)
}

@MainActor private func checkEmptyState() {
  guard #available(iOS 17.0, *) else { return }
  let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 640))
  let empty = SystemEmptyContent(frame: CGRect(x: 0, y: 0, width: 320, height: 44))
  window.addSubview(empty)
  var height: CGFloat = 0
  empty.measured = { height = $0 }
  empty.apply(["title": "No connections", "description": "Try again later.",
               "symbol": "person.2", "actions": [["title": "Refresh"]]])
  empty.layoutIfNeeded()
  let content = empty.subviews.first
  check(height > 44 && content is UIContentView)
  empty.frame.size.height = height
  empty.layoutIfNeeded()
  check(content?.frame == empty.bounds)
  empty.apply(["title": "Search", "dark": true])
  empty.layoutIfNeeded()
  check(empty.subviews.count == 1 && empty.subviews.first === content)
  check(empty.overrideUserInterfaceStyle == .dark)
}

@MainActor private func checkDisclosure() {
  let header = SystemDisclosureContent(frame: CGRect(x: 0, y: 0, width: 160, height: 44))
  var taps = 0
  header.activate = { taps += 1 }
  header.apply(["label": "Details", "expanded": false])
  header.layoutIfNeeded()
  let content = header.subviews.first
  check(content is UIContentView && content?.frame == header.bounds)
  check(header.rowTarget.frame == header.bounds && !header.rowTarget.isAccessibilityElement)
  check(header.hitTest(CGPoint(x: 80, y: 22), with: nil) === header.rowTarget)
  header.rowTarget.sendActions(for: .touchUpInside)
  check(taps == 1 && !header.expanded)
  header.apply(["label": "Details", "testID": "details", "expanded": true, "locked": true, "direction": "rtl"])
  header.layoutIfNeeded()
  check(!header.disabled && header.expanded)
  check(content?.effectiveUserInterfaceLayoutDirection == .rightToLeft)
  header.requestChange()
  header.rowTarget.sendActions(for: .touchUpInside)
  check(taps == 1)
  header.apply(["label": "Details", "expanded": true, "disabled": true])
  check(header.disabled)
  check(!header.rowTarget.isEnabled)
  header.rowTarget.sendActions(for: .touchUpInside)
  check(taps == 1 && header.expanded)
  check(header.subviews.count == 2 && header.subviews.first === content)
  header.apply(["label": "More details", "expanded": true, "dark": true])
  header.requestChange()
  check(taps == 2 && header.overrideUserInterfaceStyle == .dark)

  let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 160, height: 1000))
  header.frame.origin.y = 100
  window.addSubview(header)
  var height: CGFloat = 0
  header.measured = { height = $0 }
  if #available(iOS 17, *) {
    header.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
  }
  header.apply(["label": "Details about the room", "expanded": false])
  header.layoutIfNeeded()
  check(height > header.bounds.height)
  header.frame.size.height = height
  header.layoutIfNeeded()
  check(header.rowTarget.frame == header.bounds && content?.frame == header.bounds)
}

@MainActor private func checkListItem() {
  let item = SystemListItemContent(frame: CGRect(x: 0, y: 0, width: 160, height: 60))
  let index = IndexPath(row: 0, section: 0)
  var selections = 0
  item.activate = { selections += 1 }
  item.apply(["title": "Inbox", "subtitle": "Unread", "image": "tray", "accessory": "disclosure",
              "interactive": true, "testID": "inbox", "separator": true])
  item.layoutIfNeeded()
  let cell = item.row
  let description = cell.contentConfiguration as? UIListContentConfiguration
  check(description?.text == "Inbox" && description?.secondaryText == "Unread" && description?.image != nil)
  check(cell.accessoryType == .disclosureIndicator && cell.accessibilityIdentifier == "inbox")
  check(item.table.frame == item.bounds && item.table.rowHeight == item.bounds.height)
  check(item.table.separatorStyle == .singleLine && cell.selectionStyle == .default)
  item.tableView(item.table, didSelectRowAt: index)
  check(selections == 1)
  item.apply(["title": "Read", "accessory": "checkmark", "disabled": true,
              "checked": true, "interactive": true, "separator": false])
  check(cell.accessoryType == .checkmark && cell.accessibilityTraits.contains([.notEnabled, .selected]))
  check(item.table.separatorStyle == .none && cell.selectionStyle == .none)
  item.tableView(item.table, didSelectRowAt: index)
  check(selections == 1)
  item.apply(["title": "Info", "accessory": "detail", "interactive": true])
  check(cell.accessoryType == .detailButton)
  item.tableView(item.table, accessoryButtonTappedForRowWith: index)
  check(selections == 2)
  item.apply(["title": "Empty"])
  check(cell.accessoryType == .none && !item.table.allowsSelection)
  check((cell.contentConfiguration as? UIListContentConfiguration)?.image == nil)
  item.apply(["title": "Profile", "subtitle": "Description", "dark": true,
              "rowBackground": 0xff193052, "rowForeground": 0xfff0f4ff, "rowSecondary": 0xffb6c7ee])
  let themed = cell.contentConfiguration as? UIListContentConfiguration
  check(item.table.backgroundColor == inputColor(0xff193052))
  check(cell.backgroundColor == inputColor(0xff193052))
  check(themed?.textProperties.color == inputColor(0xfff0f4ff))
  check(themed?.secondaryTextProperties.color == inputColor(0xffb6c7ee))
  item.apply(["title": "Profile", "dark": false])
  check(cell.backgroundColor != inputColor(0xff193052))

  let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 160, height: 1000))
  item.frame.origin.y = 100
  window.addSubview(item)
  var height: CGFloat = 0
  item.measured = { height = $0 }
  if #available(iOS 17, *) {
    item.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
  }
  item.apply(["title": "Inbox", "subtitle": "Unread messages", "direction": "rtl", "accessory": "disclosure"])
  item.layoutIfNeeded()
  check(item.table.effectiveUserInterfaceLayoutDirection == .rightToLeft)
  check(cell.effectiveUserInterfaceLayoutDirection == .rightToLeft)
  check(cell.contentView.effectiveUserInterfaceLayoutDirection == .rightToLeft)
  let text = cell.contentConfiguration as? UIListContentConfiguration
  check(text?.textProperties.numberOfLines == 0 && text?.secondaryTextProperties.numberOfLines == 0)
  check(text?.textProperties.adjustsFontForContentSizeCategory == true)
  check(text?.secondaryTextProperties.adjustsFontForContentSizeCategory == true)
  check(height > item.bounds.height)
  item.frame.size.height = height
  item.layoutIfNeeded()
  check(item.table.rowHeight == height && cell.frame.height == height)

  // Measure identical rows before and after the list has applied its
  // own viewport insets. The screen position must not change row height.
  let container = UIViewController()
  container.additionalSafeAreaInsets.top = 44
  window.rootViewController = container
  window.isHidden = false
  defer { window.isHidden = true }
  window.layoutIfNeeded()
  container.view.layoutIfNeeded()
  let top = container.view.safeAreaInsets.top
  check(top > 0)
  func measureRow(at y: CGFloat) -> CGFloat {
    let row = SystemListItemContent(frame: CGRect(x: 0, y: y, width: 160, height: 44))
    container.view.addSubview(row)
    defer { row.removeFromSuperview() }
    var measured: CGFloat = 0
    row.measured = { measured = $0 }
    row.apply(["title": "Inbox"])
    row.layoutIfNeeded()
    check(measured > 0)
    return measured
  }
  let unobscured = measureRow(at: top)
  check(measureRow(at: 0) == unobscured)
  check(measureRow(at: top / 2) == unobscured)
}
