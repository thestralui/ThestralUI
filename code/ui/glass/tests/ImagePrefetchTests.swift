import XCTest

@MainActor
final class ImagePrefetchTests: XCTestCase {
  func testAbortCancelsOnlyTheMatchingLoaderAndIgnoresLateCompletion() async {
    let images = ImagePrefetches()
    var cancelled: [Int] = []
    var results: [Int: [Bool]] = [:]
    var callbacks: [Int: (Error?) -> Void] = [:]
    for id in 1...3 {
      images.start(id) { callback in
        callbacks[id] = callback
        return { cancelled.append(id) }
      } complete: { outcome in
        if case let .success(value) = outcome { results[id, default: []].append(value) }
      }
    }
    images.abort(2)
    images.abort(2)
    XCTAssertEqual(cancelled, [2])
    callbacks[2]?(nil)
    callbacks[1]?(nil)
    await withCheckedContinuation { resume in DispatchQueue.main.async { resume.resume() } }
    images.abortAll()
    XCTAssertEqual(cancelled, [2, 3])
    XCTAssertEqual(results, [1: [true], 2: [false], 3: [false]])
  }
}
