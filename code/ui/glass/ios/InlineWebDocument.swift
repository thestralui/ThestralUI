import WebKit

/// A committed main document gives fragment links and subsequent pages a real WK back-list entry.
final class InlineWebDocument: NSObject, WKURLSchemeHandler {
  static let scheme = "thestral-document"
  static let address = URL(string: "thestral-document://local/")!
  private var data = Data()

  func load(_ html: String, in browser: WKWebView) {
    data = Data(Self.adaptiveHTML(html).utf8)
    browser.load(URLRequest(url: Self.address))
  }

  static func adaptiveHTML(_ html: String) -> String {
    // Keep authored color-scheme metadata and the document's doctype intact.
    if html.range(of: "color-scheme", options: .caseInsensitive) != nil { return html }
    let directive = #"<meta name="color-scheme" content="light dark">"#
    var document = html
    let head = html.range(of: #"<head(?:\s[^>]*)?>"#, options: [.regularExpression, .caseInsensitive])
    let doctype = html.range(of: #"<!doctype[^>]*>"#, options: [.regularExpression, .caseInsensitive])
    document.insert(contentsOf: directive, at: head?.upperBound ?? doctype?.upperBound ?? html.startIndex)
    return document
  }

  static func contains(_ url: URL) -> Bool {
    url.absoluteString.components(separatedBy: "#").first == address.absoluteString
  }

  static func displayURL(_ url: URL?) -> String {
    guard let url else { return "about:blank" }
    guard contains(url) else { return url.absoluteString }
    let fragment = URLComponents(url: url, resolvingAgainstBaseURL: false)?.percentEncodedFragment
    return "about:blank" + (fragment.map { "#" + $0 } ?? "")
  }

  func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
    guard let url = urlSchemeTask.request.url, Self.contains(url) else {
      urlSchemeTask.didFailWithError(URLError(.resourceUnavailable))
      return
    }
    let response = URLResponse(url: url, mimeType: "text/html", expectedContentLength: data.count,
                               textEncodingName: "utf-8")
    urlSchemeTask.didReceive(response)
    urlSchemeTask.didReceive(data)
    urlSchemeTask.didFinish()
  }

  func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}
}
