import UIKit
import WebKit

@main
final class InlineWebDocumentTests: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  private var browser: WKWebView!
  private let document = InlineWebDocument()

  func application(_ application: UIApplication,
                   didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    let configuration = WKWebViewConfiguration()
    configuration.setURLSchemeHandler(document, forURLScheme: InlineWebDocument.scheme)
    configuration.defaultWebpagePreferences.allowsContentJavaScript = false
    browser = WKWebView(frame: .zero, configuration: configuration)
    let controller = UIViewController()
    controller.view = browser
    window = UIWindow(frame: UIScreen.main.bounds)
    window?.rootViewController = controller
    window?.makeKeyAndVisible()
    Task { await checkHistory() }
    return true
  }

  @MainActor private func wait(_ condition: () -> Bool) async throws {
    for _ in 0..<200 {
      if condition() { return }
      try await Task.sleep(nanoseconds: 100_000_000)
    }
    throw NSError(domain: "InlineWebDocumentTests", code: 1)
  }

  @MainActor private func checkHistory() async {
    var milestone = "document canvases"
    do {
      let canvas = DocumentWebCanvas(browser)
      let opaque = browser.isOpaque
      let background = browser.backgroundColor
      let scrollBackground = browser.scrollView.backgroundColor
      for _ in 0..<2 {
        canvas.display(InlineWebDocument.address)
        guard !browser.isOpaque, browser.backgroundColor == .clear, browser.scrollView.backgroundColor == .clear
        else { throw NSError(domain: "InlineCanvas", code: 1) }
        canvas.display(URL(string: "https://example.org/menu"))
        guard browser.isOpaque == opaque, browser.backgroundColor == background,
              browser.scrollView.backgroundColor == scrollBackground
        else { throw NSError(domain: "URICanvas", code: 1) }
      }
      milestone = "initial main document"
      document.load("""
        <!doctype html>
        <a href="#dessert">Dessert</a><div style="height:160vh"></div><h2 id="dessert">Dessert menu</h2>
        """, in: browser)
      try await wait { self.browser.backForwardList.currentItem != nil && !self.browser.isLoading }
      milestone = "viewport width"
      let width = try await browser.evaluateJavaScript("document.documentElement.clientWidth")
      guard let points = width as? NSNumber, abs(CGFloat(truncating: points) - browser.bounds.width) < 1
      else { throw NSError(domain: "InlineViewport", code: (width as? NSNumber)?.intValue ?? -1) }
      milestone = "inline viewport"
      let authored = "<!doctype html><HTML><HEAD lang='en'><META content='width=640' NAME = 'Viewport'><meta name=color-scheme content=dark></HEAD></HTML>"
      guard InlineWebDocument.adaptiveHTML(authored) == authored,
            InlineWebDocument.adaptiveHTML("<meta name=color-scheme content=dark>").contains("width=device-width")
      else { throw NSError(domain: "AuthoredMetadata", code: 1) }
      let scheme = try await browser.evaluateJavaScript("document.querySelector('meta[name=color-scheme]').content")
      guard (scheme as? String) == "light dark" else { throw NSError(domain: "InlineColorScheme", code: 1) }
      guard !browser.canGoBack else { throw NSError(domain: "InitialHistory", code: 1) }
      milestone = "fragment and back-list entry"
      _ = try await browser.evaluateJavaScript("document.querySelector('a').click()")
      try await wait { self.browser.canGoBack && InlineWebDocument.displayURL(self.browser.url) == "about:blank#dessert" }
      let target = try await browser.evaluateJavaScript("document.querySelector(':target').id")
      guard (target as? String) == "dessert" else { throw NSError(domain: "MissingAnchor", code: 1) }
      milestone = "back to inline document"
      browser.goBack()
      try await wait { self.browser.canGoForward && InlineWebDocument.displayURL(self.browser.url) == "about:blank" }
      milestone = "forward to inline fragment"
      browser.goForward()
      try await wait { self.browser.canGoBack && InlineWebDocument.displayURL(self.browser.url) == "about:blank#dessert" }
      milestone = "authored ink on a dark host"
      browser.overrideUserInterfaceStyle = .dark
      canvas.display(InlineWebDocument.address)
      document.load("""
        <!doctype html><html><head><style>body { color: #132031 }</style></head>
        <body>Trip details</body></html>
        """, in: browser)
      try await wait { self.browser.url == InlineWebDocument.address && !self.browser.isLoading }
      let readable = try await browser.evaluateJavaScript("""
        !document.querySelector('meta[name=color-scheme]') &&
        getComputedStyle(document.body).color === 'rgb(19, 32, 49)' &&
        getComputedStyle(document.documentElement).backgroundColor === 'rgb(255, 255, 255)'
        """)
      guard readable as? Bool == true else { throw NSError(domain: "AuthoredInk", code: 1) }
      let styled = InlineWebDocument.adaptiveHTML("<p style='COLOR:#123'>Details</p>")
      guard !styled.contains("light dark") else { throw NSError(domain: "InlineInk", code: 1) }
      finish("Passed transparent inline and default URI canvases, inline document, fragment scrolling, Back and Forward.", 0)
    } catch { finish("Failed \(milestone): \(error)", 1) }
  }

  private func finish(_ message: String, _ code: Int32) {
    print(message)
    try? message.write(to: FileManager.default.temporaryDirectory.appendingPathComponent("inline-document-result.txt"),
                       atomically: true, encoding: .utf8)
    exit(code)
  }
}
