import UIKit

#if canImport(XCTest)
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class GlassButtonSymbolTests: XCTestCase {
  @MainActor func testImageViewReplacementPrecedesConfiguration() {
    XCTAssertTrue(checkReplacement(reduceMotion: false, crossFade: false))
  }

  @MainActor func testMotionPreferencesSkipTheTransitionButStillUpdateTheImage() {
    XCTAssertTrue(checkReplacement(reduceMotion: true, crossFade: false))
    XCTAssertTrue(checkReplacement(reduceMotion: false, crossFade: true))
  }
}
#else
@main
struct GlassButtonSymbolTests {
  @MainActor static func main() {
    precondition(checkReplacement(reduceMotion: false, crossFade: false))
    precondition(checkReplacement(reduceMotion: true, crossFade: false))
    precondition(checkReplacement(reduceMotion: false, crossFade: true))
    print("Glass button symbol replacement and motion preferences passed.")
  }
}
#endif

@MainActor private func checkReplacement(reduceMotion: Bool, crossFade: Bool) -> Bool {
  guard #available(iOS 17.0, *) else { return true }
  let previous = SymbolState(name: "bookmark")
  let next = SymbolState(name: "bookmark.fill")
  var config = UIButton.Configuration.plain()
  config.image = UIImage(systemName: "bookmark")
  let button = UIButton(configuration: config)
  button.sizeToFit()
  button.layoutIfNeeded()
  guard let view = button.imageView, let original = view.image,
        let replacement = UIImage(systemName: "bookmark.fill") else { return false }
  let effect = next.change(from: previous, effect: "replace", reduceMotion: reduceMotion, crossFade: crossFade)
  config.image = replacement
  var updates = 0
  var transitioned = false
  button.applySymbolChange(effect, image: replacement) {
    updates += 1
    transitioned = view.image != original && view.image == replacement
    button.configuration = config
  }
  return updates == 1 && transitioned == !(reduceMotion || crossFade) && button.configuration?.image == replacement
}
