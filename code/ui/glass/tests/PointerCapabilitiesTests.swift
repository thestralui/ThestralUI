import GameController
import XCTest

final class PointerCapabilitiesTests: XCTestCase {
  @MainActor func testMouseChangesDoNotRemoveTouchAndObserverStops() {
    var connected = false
    let capabilities = PointerCapabilities { connected }
    var events: [[String: Bool]] = []
    capabilities.observe { events.append($0) }
    connected = true
    NotificationCenter.default.post(name: .GCMouseDidConnect, object: nil)
    connected = false
    NotificationCenter.default.post(name: .GCMouseDidDisconnect, object: nil)
    capabilities.stop()
    NotificationCenter.default.post(name: .GCMouseDidConnect, object: nil)
    XCTAssertEqual(events.map { $0["hover"] }, [false, true, false])
    XCTAssertTrue(events.allSatisfy { $0["touch"] == true })
  }
}
