import ExpoModulesCore
import WebKit

public final class ThestralWebViewModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralWebView")
    View(DocumentWebView.self) {
      Events("onDocumentChange")
      Prop("documentTitle") { (view, title: String?) in view.documentTitle = title }
      Prop("source") { (view, source: [String: String]?) in view.open(source) }
      AsyncFunction("navigate") { (view: DocumentWebView, action: String) in view.navigate(action) }
    }
  }
}

final class DocumentWebView: ExpoView, WKNavigationDelegate {
  let onDocumentChange = EventDispatcher()
  private let inlineDocument = InlineWebDocument()
  private let browser: WKWebView
  private let canvas: DocumentWebCanvas
  private var observations: [NSKeyValueObservation] = []
  private var source: [String: String]?
  var documentTitle: String? { didSet { browser.accessibilityLabel = documentTitle } }
  private var status = "loading"
  private var requestedURL: URL?
  private var failedURL: URL?

  required init(appContext: AppContext? = nil) {
    let configuration = WKWebViewConfiguration()
    configuration.setURLSchemeHandler(inlineDocument, forURLScheme: InlineWebDocument.scheme)
    configuration.defaultWebpagePreferences.allowsContentJavaScript = false
    browser = WKWebView(frame: .zero, configuration: configuration)
    canvas = DocumentWebCanvas(browser)
    super.init(appContext: appContext)
    browser.scrollView.contentInsetAdjustmentBehavior = .never
    browser.allowsBackForwardNavigationGestures = true
    browser.navigationDelegate = self
    addSubview(browser)
    observations = [
      browser.observe(\.canGoBack) { [weak self] _, _ in self?.publish() },
      browser.observe(\.canGoForward) { [weak self] _, _ in self?.publish() },
      browser.observe(\.url) { [weak self] _, _ in self?.publish() }
    ]
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    browser.frame = bounds
  }

  func open(_ next: [String: String]?) {
    guard let next, next != source else { return }
    source = next
    loadSource()
  }

  private func loadSource() {
    failedURL = nil
    requestedURL = nil
    setStatus("loading")
    if let html = source?["html"] {
      inlineDocument.load(html, in: browser)
    } else if let uri = source?["uri"], let url = URL(string: uri), isRemote(url) {
      requestedURL = url
      browser.load(URLRequest(url: url))
    } else {
      setStatus("error")
    }
  }

  private func isRemote(_ url: URL) -> Bool {
    ["http", "https"].contains(url.scheme?.lowercased()) && url.host?.isEmpty == false
  }

  func navigate(_ action: String) {
    switch action {
    case "back" where browser.canGoBack: browser.goBack()
    case "forward" where browser.canGoForward: browser.goForward()
    case "retry":
      if let url = failedURL, isRemote(url) {
        failedURL = nil
        setStatus("loading")
        browser.load(URLRequest(url: url))
      } else { loadSource() }
    default: break
    }
  }

  private func publish() {
    guard source != nil else { return }
    onDocumentChange([
      "status": status,
      "url": InlineWebDocument.displayURL(failedURL ?? browser.url ?? requestedURL),
      "canGoBack": browser.canGoBack,
      "canGoForward": browser.canGoForward
    ])
  }

  private func setStatus(_ value: String) {
    status = value
    publish()
  }

  func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
               decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    let request = navigationAction.request
    guard let url = request.url,
          isRemote(url) || (source?["html"] != nil && InlineWebDocument.contains(url))
    else { decisionHandler(.cancel); return }
    if navigationAction.targetFrame == nil {
      decisionHandler(.cancel)
      webView.load(request)
      return
    }
    if navigationAction.targetFrame?.isMainFrame == true { requestedURL = url }
    decisionHandler(.allow)
  }

  func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
               decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
    if navigationResponse.isForMainFrame, let response = navigationResponse.response as? HTTPURLResponse,
       response.statusCode >= 400 {
      failedURL = response.url
      setStatus("error")
      decisionHandler(.cancel)
    } else {
      decisionHandler(.allow)
    }
  }

  func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
    failedURL = nil
    setStatus("loading")
  }

  func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
    canvas.display(webView.url)
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    setStatus("ready")
  }

  private func failed(_ error: Error) {
    let error = error as NSError
    guard !(error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled) else { return }
    failedURL = error.userInfo[NSURLErrorFailingURLErrorKey] as? URL ?? requestedURL
    setStatus("error")
  }

  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
               withError error: Error) { failed(error) }
  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!,
               withError error: Error) { failed(error) }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    failedURL = webView.url
    setStatus("error")
  }
}
