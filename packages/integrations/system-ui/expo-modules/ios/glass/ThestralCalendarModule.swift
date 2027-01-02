import ExpoModulesCore
import UIKit

struct ThestralCalendarConfig: Record {
  @Field var revision = 0
  @Field var label = ""
  @Field var locale = ""
  @Field var firstDay = 0
  @Field var min: String?
  @Field var max: String?
  @Field var start: String?
  @Field var end: String?
  @Field var range = false
  @Field var enabled = true
  @Field var readOnly = false
  @Field var dark: Bool?
}

public final class ThestralCalendarModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralCalendar")
    View(ThestralCalendarView.self) {
      Events("onDay", "onIntrinsicSize")
      Prop("configuration") { (view: ThestralCalendarView, config: ThestralCalendarConfig) in
        view.configure(config)
      }
    }
  }
}

final class ThestralCalendarView: ExpoView, UICalendarViewDelegate, UICalendarSelectionSingleDateDelegate {
  let onDay = EventDispatcher()
  let onIntrinsicSize = EventDispatcher()
  private let month = UICalendarView()
  private lazy var selection = UICalendarSelectionSingleDate(delegate: self)
  private var config: ThestralCalendarConfig?
  private var gregorian = Calendar(identifier: .gregorian)
  private var applying = false
  private var measured: CGFloat?

  private func iso(_ parts: DateComponents) -> String? {
    guard let y = parts.year, let m = parts.month, let d = parts.day else { return nil }
    return String(format: "%04d-%02d-%02d", y, m, d)
  }

  private func parts(_ day: Date) -> DateComponents {
    gregorian.dateComponents([.calendar, .timeZone, .year, .month, .day], from: day)
  }

  private func localDay(_ key: String?) -> Date? {
    guard let key else { return nil }
    let fields = key.split(separator: "-").compactMap { Int($0) }
    guard fields.count == 3, let date = gregorian.date(from:
      DateComponents(year: fields[0], month: fields[1], day: fields[2], hour: 12)
    ), iso(parts(date)) == key else { return nil }
    return date
  }

  func configure(_ next: ThestralCalendarConfig) {
    applying = true
    defer { applying = false }
    let old = config
    config = next
    if month.superview == nil { addSubview(month) }
    overrideUserInterfaceStyle = next.dark.map { $0 ? .dark : .light } ?? .unspecified
    month.accessibilityLabel = next.label
    month.isUserInteractionEnabled = next.enabled || next.readOnly
    let locale = next.locale.isEmpty ? Locale.current : Locale(identifier: next.locale)
    gregorian.locale = locale
    gregorian.timeZone = .current
    gregorian.firstWeekday = next.firstDay + 1
    if month.calendar != gregorian || month.locale != locale {
      month.locale = locale
      month.calendar = gregorian
      month.timeZone = gregorian.timeZone
    }
    month.delegate = self
    month.wantsDateDecorations = next.range
    if month.selectionBehavior !== selection { month.selectionBehavior = selection }
    let start = localDay(next.start)
    let lower = localDay(next.min).map { gregorian.startOfDay(for: $0) } ?? .distantPast
    let upper = localDay(next.max).flatMap {
      gregorian.dateInterval(of: .day, for: $0)?.end.addingTimeInterval(-1)
    } ?? localDay("9999-12-31") ?? .distantFuture
    let allowed = DateInterval(start: lower, end: max(lower, upper))
    let existing = gregorian.date(from: month.visibleDateComponents) ?? Date()
    let requested = old == nil || old?.start != next.start ? start ?? Date() : existing
    let focus = min(max(requested, allowed.start), allowed.end)
    // A disjoint bounds update must not leave UIKit's visible month or selection
    // outside the available range, even between two property assignments.
    if month.availableDateRange != allowed {
      selection.setSelected(nil, animated: false)
      let original = month.availableDateRange
      month.availableDateRange = DateInterval(
        start: min(original.start, allowed.start),
        end: max(original.end, allowed.end)
      )
      month.setVisibleDateComponents(parts(focus), animated: false)
      month.availableDateRange = allowed
    } else if !gregorian.isDate(existing, equalTo: focus, toGranularity: .month) {
      month.setVisibleDateComponents(parts(focus), animated: false)
    }
    let accepted = start.flatMap { allowed.contains($0) ? parts($0) : nil }
    selection.setSelected(next.range ? nil : accepted, animated: false)
    if next.range && (old?.start != next.start || old?.end != next.end) {
      reloadVisibleRange()
    }
    setNeedsLayout()
  }

  private func reloadVisibleRange() {
    guard let date = gregorian.date(from: month.visibleDateComponents),
          let first = gregorian.dateInterval(of: .month, for: date)?.start,
          let days = gregorian.range(of: .day, in: .month, for: date) else { return }
    let visible = days.compactMap { gregorian.date(byAdding: .day, value: $0 - 1, to: first) }
    month.reloadDecorations(forDateComponents: visible.map(parts), animated: false)
  }

  func calendarView(_ calendarView: UICalendarView,
                    decorationFor dateComponents: DateComponents) -> UICalendarView.Decoration? {
    guard let config, config.range, let start = config.start, let key = iso(dateComponents)
    else { return nil }
    if key == start || key == config.end {
      return .default(color: calendarView.tintColor, size: .large)
    }
    if let end = config.end, start < key, key < end {
      return .image(UIImage(systemName: "minus"), color: calendarView.tintColor, size: .small)
    }
    return nil
  }

  func dateSelection(_ selection: UICalendarSelectionSingleDate,
                     canSelectDate dateComponents: DateComponents?) -> Bool {
    dateComponents != nil && config?.enabled == true
  }

  func dateSelection(_ selection: UICalendarSelectionSingleDate,
                     didSelectDate dateComponents: DateComponents?) {
    guard !applying, window != nil, selection === self.selection, let config, config.enabled,
          let dateComponents, let key = iso(dateComponents), let date = localDay(key),
          month.availableDateRange.contains(date) else { return }
    // The owner may refuse an edit. Clear the range cursor so two taps on one
    // date can produce two endpoints, or restore the accepted single day.
    applying = true
    let accepted = localDay(config.start).flatMap {
      month.availableDateRange.contains($0) ? parts($0) : nil
    }
    selection.setSelected(config.range ? nil : accepted, animated: false)
    applying = false
    onDay(["revision": config.revision, "day": key])
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      month.delegate = nil
      month.selectionBehavior = nil
    } else if let config {
      configure(config)
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    month.frame = bounds
    let height = month.intrinsicContentSize.height
    if height > 0 && measured != height {
      measured = height
      onIntrinsicSize(["height": height])
    }
  }
}
