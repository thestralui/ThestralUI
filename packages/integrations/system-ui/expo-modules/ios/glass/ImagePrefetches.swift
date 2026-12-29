import Foundation

// The React image loader can finish on any queue, and need not call back
// after cancellation. Retire each request exactly once on the main queue.
@MainActor
final class ImagePrefetches {
  typealias Completion = (Result<Bool, Error>) -> Void
  typealias Load = (@escaping (Error?) -> Void) -> (() -> Void)?
  private final class Request {
    var cancel: (() -> Void)?
    let complete: Completion
    init(_ complete: @escaping Completion) { self.complete = complete }
  }
  private var pending: [Int: Request] = [:]

  func start(_ id: Int, load: Load, complete: @escaping Completion) {
    abort(id)
    let request = Request(complete)
    pending[id] = request
    request.cancel = load { [weak self, weak request] error in
      DispatchQueue.main.async {
        guard let self, let request, self.pending[id] === request else { return }
        self.pending.removeValue(forKey: id)
        request.complete(error.map(Result.failure) ?? .success(true))
      }
    }
  }

  func abort(_ id: Int) {
    guard let request = pending.removeValue(forKey: id) else { return }
    request.cancel?()
    request.complete(.success(false))
  }

  func abortAll() {
    for id in Array(pending.keys) { abort(id) }
  }
}
