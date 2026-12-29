import WebKit

/// Authored inline content can share the host surface. A URI owns its browser canvas and ink.
@MainActor
final class DocumentWebCanvas {
  private let browser: WKWebView
  private let opaque: Bool
  private let background: UIColor?
  private let scrollBackground: UIColor?
  private var inline = false

  init(_ browser: WKWebView) {
    self.browser = browser
    opaque = browser.isOpaque
    background = browser.backgroundColor
    scrollBackground = browser.scrollView.backgroundColor
  }

  func display(_ url: URL?) {
    guard let url else { return }
    let next = InlineWebDocument.contains(url)
    guard next != inline else { return }
    inline = next
    browser.isOpaque = next ? false : opaque
    browser.backgroundColor = next ? .clear : background
    browser.scrollView.backgroundColor = next ? .clear : scrollBackground
  }
}
