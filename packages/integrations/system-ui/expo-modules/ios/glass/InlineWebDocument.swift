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
    let options: String.CompareOptions = [.regularExpression, .caseInsensitive]
    var directive = ""
    if html.range(of: #"<meta\s[^>]*?\bname\s*=\s*(?:['"]viewport['"]|viewport(?=[\s/>]))"#, options: options) == nil {
      directive += #"<meta name="viewport" content="width=device-width, initial-scale=1">"#
    }
    if html.range(of: "color-scheme", options: .caseInsensitive) == nil {
      // Plain content can use the host's appearance. A document with its
      // own ink needs WebKit's light canvas unless it declares theme support.
      let ink = #"(?:^|[\s;{'\"])color\s*[:=]|<body\s[^>]*?\btext\s*="#
      if html.range(of: ink, options: options) == nil {
        directive += #"<meta name="color-scheme" content="light dark">"#
      } else {
        directive += "<style>:where(html){background-color:Canvas}</style>"
      }
    }
    guard !directive.isEmpty else { return html }
    var document = html
    let head = html.range(of: #"<head(?:\s[^>]*)?>"#, options: options)
    let doctype = html.range(of: #"<!doctype[^>]*>"#, options: options)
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
