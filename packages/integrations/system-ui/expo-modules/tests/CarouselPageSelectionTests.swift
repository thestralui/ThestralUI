import UIKit

@main
struct CarouselPageSelectionTests {
  @MainActor static func main() {
    for direction in [UIPageControl.Direction.leftToRight, .rightToLeft] {
      var selection = CarouselPageSelection()
      let control = makeCarouselPageControl()
      precondition(control.backgroundStyle == .prominent && control.currentPageIndicatorTintColor == .label,
                   "Page dots need a backing and a legible selection before the first interaction")
      control.direction = direction
      selection.apply(to: control, count: 8, page: 1, acknowledged: 0)
      precondition(control.currentPage == 1 && control.allowsContinuousInteraction)
      func scrub(_ page: Int) -> Int {
        control.currentPage = page
        let event = selection.request(control.currentPage)
        precondition(event["page"] == page)
        return event["revision"]!
      }
      let first = scrub(2)
      let second = scrub(3)
      selection.apply(to: control, count: 8, page: 2, acknowledged: first)
      precondition(control.currentPage == 3, "A delayed reply rewound the live scrub")
      selection.apply(to: control, count: 8, page: 3, acknowledged: second)
      precondition(control.currentPage == 3)
      let rejected = scrub(4)
      selection.apply(to: control, count: 8, page: 3, acknowledged: rejected)
      precondition(control.currentPage == 3, "A refused change must return to the owner's page")
      let removed = scrub(7)
      selection.apply(to: control, count: 2, page: 1, acknowledged: removed)
      precondition(control.numberOfPages == 2 && control.currentPage == 1)
      selection.apply(to: control, count: 1, page: 9, acknowledged: removed)
      precondition(control.numberOfPages == 1 && control.currentPage == 0)
      selection.apply(to: control, count: 0, page: 9, acknowledged: removed)
      precondition(control.numberOfPages == 0 && control.currentPage == 0)
      selection.apply(to: control, count: 6, page: 4, acknowledged: nil)
      precondition(control.currentPage == 4, "Older clients must retain controlled updates")
      print("Passed native page ownership, rapid scrubs, delayed replies, refusal, count changes and legacy updates for direction", direction.rawValue)
    }
  }
}
