import UIKit

@MainActor
struct CarouselPageSelection {
  private var revision = 0

  mutating func request(_ page: Int) -> [String: Int] {
    revision += 1
    return ["page": page, "revision": revision]
  }

  func apply(to control: UIPageControl, count: Int, page: Int, acknowledged: Int?) {
    let count = max(0, count)
    if count != control.numberOfPages { control.numberOfPages = count }
    // A newer scrub may already be visible while the JS owner is answering
    // an earlier one. Older clients continue to control the page directly.
    guard acknowledged == nil || acknowledged == revision else { return }
    let target = min(max(0, page), max(0, count - 1))
    if target != control.currentPage { control.currentPage = target }
  }
}

@MainActor
func makeCarouselPageControl() -> UIPageControl {
  let control = UIPageControl()
  control.allowsContinuousInteraction = true
  control.hidesForSinglePage = true
  configureCarouselPageControl(control, compact: nil)
  return control
}

@MainActor
func configureCarouselPageControl(_ control: UIPageControl, compact: Bool?) {
  control.backgroundStyle = compact == true ? .minimal : .prominent
  // A light platter still leaves UIKit's default white selection almost invisible.
  control.currentPageIndicatorTintColor = compact == nil ? .label : nil
}
