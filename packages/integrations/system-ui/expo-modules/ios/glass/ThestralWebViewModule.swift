import ExpoModulesCore
import WebKit

public final class ThestralWebViewModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralWebView")
    View(DocumentWebView.self) {
      Events("onDocumentChange")
      Prop("documentTitle") { (view, title: String?) in view.documentTitle = title }
      Prop("labels") { (view, labels: [String: String]?) in view.labels = labels ?? [:] }
      Prop("identifier") { (view, value: String?) in view.identifier = value }
      Prop("allowRemoteJavaScript") { (view, allowed: Bool?) in view.allowRemoteJavaScript = allowed == true }
      Prop("source") { (view, source: [String: String]?) in view.pendingSource = source }
      OnViewDidUpdateProps { (view: DocumentWebView) in view.open(view.pendingSource); view.refreshControls() }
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
  var labels: [String: String] = [:]
  var identifier: String?
  var allowRemoteJavaScript = false
  var pendingSource: [String: String]?
  private let toolbar = UIToolbar()
  private let spinner = UIActivityIndicatorView(style: .medium)
  private let errorLabel = UILabel()
  private var hasDocument = false
  private var status = "loading"
  private lazy var back = item("back", symbol: "chevron.backward")
  private lazy var forward = item("forward", symbol: "chevron.forward")
  private lazy var retry = item("retry", symbol: "arrow.clockwise")

  private func item(_ action: String, symbol: String) -> UIBarButtonItem {
    UIBarButtonItem(image: UIImage(systemName: symbol), primaryAction: UIAction { [weak self] _ in self?.navigate(action) })
  }

  func refreshControls() {
    for (action, item) in [("back", back), ("forward", forward), ("retry", retry)] {
      item.accessibilityLabel = labels[action]
      item.accessibilityIdentifier = identifier.map { $0 + "-" + action }
    }
    back.isEnabled = browser.canGoBack
    forward.isEnabled = browser.canGoForward
    var items: [UIBarButtonItem] = []
    if back.isEnabled || forward.isEnabled { items += [back, forward] }
    if status == "error" { items += [.flexibleSpace(), retry] }
    toolbar.items = items
    toolbar.isHidden = items.isEmpty
    errorLabel.text = labels["error"]
    errorLabel.isHidden = status != "error" || hasDocument
    spinner.accessibilityLabel = labels["loading"]
    if status == "loading" && !hasDocument { spinner.startAnimating() }
    else { spinner.stopAnimating() }
    setNeedsLayout()
  }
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
    browser.navigationDelegate = self
    addSubview(browser)
    addSubview(toolbar)
    spinner.hidesWhenStopped = true
    spinner.isAccessibilityElement = true
    addSubview(spinner)
    errorLabel.numberOfLines = 0
    errorLabel.adjustsFontForContentSizeCategory = true
    errorLabel.font = .preferredFont(forTextStyle: .body)
    errorLabel.textAlignment = .center
    addSubview(errorLabel)
    observations = [
      browser.observe(\.canGoBack) { [weak self] _, _ in self?.publish() },
      browser.observe(\.canGoForward) { [weak self] _, _ in self?.publish() },
      browser.observe(\.url) { [weak self] _, _ in self?.publish() }
    ]
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    let height = toolbar.isHidden ? CGFloat.zero : min(bounds.height, toolbar.sizeThatFits(bounds.size).height)
    toolbar.frame = CGRect(x: .zero, y: .zero, width: bounds.width, height: height)
    browser.frame = CGRect(x: .zero, y: height, width: bounds.width, height: bounds.height - height)
    spinner.center = browser.center
    errorLabel.frame = browser.frame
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
    refreshControls()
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
               preferences: WKWebpagePreferences,
               decisionHandler: @escaping (WKNavigationActionPolicy, WKWebpagePreferences) -> Void) {
    let request = navigationAction.request
    guard let url = request.url else { decisionHandler(.cancel, preferences); return }
    let scheme = url.scheme?.lowercased() ?? ""
    let isMain = navigationAction.targetFrame?.isMainFrame == true
    let embedded = navigationAction.targetFrame?.isMainFrame == false && ["about", "data", "blob"].contains(scheme)
    guard isRemote(url) || embedded || (source?["html"] != nil && InlineWebDocument.contains(url)) else {
      decisionHandler(.cancel, preferences)
      if navigationAction.navigationType == .linkActivated,
         !["javascript", "data", "about", "file", "blob", InlineWebDocument.scheme].contains(scheme) {
        UIApplication.shared.open(url)
      }
      return
    }
    if navigationAction.targetFrame == nil {
      decisionHandler(.cancel, preferences)
      webView.load(request)
      return
    }
    if isMain {
      requestedURL = url
      preferences.allowsContentJavaScript = allowRemoteJavaScript && source?["html"] == nil && isRemote(url)
    }
    decisionHandler(.allow, preferences)
  }

  func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
    failedURL = nil
    setStatus("loading")
  }

  func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
    hasDocument = true
    canvas.display(webView.url)
    setStatus("ready")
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
    hasDocument = false
    failedURL = webView.url
    setStatus("error")
  }
}
