import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class CommandAppearanceTests: XCTestCase {
  @MainActor func testCommandOverridesAndClearsTheEnclosingAppearance() {
    let host = InteractionMenuView(appContext: nil)
    host.mode = "command"
    host.applyColorScheme("light")
    XCTAssertEqual(host.overrideUserInterfaceStyle, .light)
    host.applyColorScheme("dark")
    XCTAssertEqual(host.overrideUserInterfaceStyle, .dark)
    host.applyColorScheme(nil)
    XCTAssertEqual(host.overrideUserInterfaceStyle, .unspecified)
  }
}
