package ui.thestral.presentation

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Rect
import android.net.Uri
import android.view.ViewTreeObserver
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.view.ViewCompat
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

class ThestralWebViewModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThestralWebView")
    View(DocumentWebView::class) {
      Events("onDocumentChange")
      Prop("documentTitle") { view: DocumentWebView, title: String? -> view.setDocumentTitle(title) }
      Prop("source") { view: DocumentWebView, source: Map<String, String>? -> view.open(source) }
      AsyncFunction("navigate") { view: DocumentWebView, action: String -> view.navigate(action) }
      OnViewDestroys { view: DocumentWebView -> view.dispose() }
    }
  }
}

private fun isRemote(uri: Uri) =
  (uri.scheme.equals("https", true) || uri.scheme.equals("http", true)) && !uri.host.isNullOrEmpty()

internal class DocumentNavigationClient(
  private val inline: () -> Boolean,
  private val report: (String, String?) -> Unit
) : WebViewClient() {
  var failedUrl: String? = null
    private set
  private var status = "loading"

  fun begin(url: String?) {
    failedUrl = null
    status = "loading"
    report(status, url)
  }

  fun prepareTraversal() {
    // A visit between fragments can deliver only the history callback.
    failedUrl = null
    status = "ready"
  }

  fun fail(url: String) {
    failedUrl = url
    status = "error"
    report(status, url)
  }

  override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
    val url = request.url
    return !(isRemote(url) || (inline() && url.toString().substringBefore('#') == "about:blank"))
  }

  override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
    (view as? DocumentBrowser)?.usePageCanvas(inline() && url?.substringBefore('#') == "about:blank")
    // Chromium can report the HTTP failure before it commits the response's error document.
    if (failedUrl != null) return
    status = "loading"
    report(status, url)
  }

  override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
    report(status, failedUrl ?: url)
  }

  override fun onPageFinished(view: WebView, url: String?) {
    if (failedUrl != null) return
    status = "ready"
    report(status, url)
  }

  override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
    if (request.isForMainFrame) fail(request.url.toString())
  }

  override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
    if (request.isForMainFrame && response.statusCode >= 400) fail(request.url.toString())
  }
}

/** Let Chromium resolve the page viewport against the mounted reader's first usable size. */
internal class DocumentBrowser(context: Context) : WebView(context), ViewTreeObserver.OnPreDrawListener {
  private var pending: (() -> Unit)? = null
  private val visibleBounds = Rect()
  private val windowBounds = Rect()
  private val screenOrigin = IntArray(2)

  private var transparentCanvas = false

  fun usePageCanvas(inline: Boolean) {
    if (inline == transparentCanvas) return
    transparentCanvas = inline
    // Opaque white is Chromium’s default base canvas; the page can select its own color scheme.
    setBackgroundColor(if (inline) Color.TRANSPARENT else Color.WHITE)
  }

  fun loadAtLayout(load: () -> Unit) {
    pending = load
    if (isAttachedToWindow) observeLayout()
  }

  private fun observeLayout() {
    viewTreeObserver.removeOnPreDrawListener(this)
    viewTreeObserver.addOnPreDrawListener(this)
    invalidate()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    if (pending != null) observeLayout()
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(this)
    super.onDetachedFromWindow()
  }

  override fun onPreDraw(): Boolean {
    if (width <= 0 || height <= 0 || isLayoutRequested || !getLocalVisibleRect(visibleBounds)) return true
    // A presenting sheet can measure its reader below the window at a temporary narrow width.
    // Chromium preserves the resulting zoom when the sheet expands, even on a device-width page.
    getLocationOnScreen(screenOrigin)
    visibleBounds.offset(screenOrigin[0], screenOrigin[1])
    getWindowVisibleDisplayFrame(windowBounds)
    if (!Rect.intersects(visibleBounds, windowBounds)) return true
    val load = pending
    pending = null
    viewTreeObserver.removeOnPreDrawListener(this)
    load?.invoke()
    return true
  }

  fun cancelLoad() {
    pending = null
    if (viewTreeObserver.isAlive) viewTreeObserver.removeOnPreDrawListener(this)
  }
}

class DocumentWebView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  private val onDocumentChange by EventDispatcher()
  private val browser = DocumentBrowser(context)
  private var source: Map<String, String>? = null
  private val navigation = DocumentNavigationClient({ source?.get("html") != null }, ::publish)
  private var disposed = false

  init {
    browser.settings.apply {
      allowFileAccess = false
      allowContentAccess = false
      useWideViewPort = true
      loadWithOverviewMode = true
      builtInZoomControls = true
      displayZoomControls = false
    }
    browser.webViewClient = navigation
    addView(browser, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  fun setDocumentTitle(title: String?) { ViewCompat.setAccessibilityPaneTitle(browser, title) }

  fun open(next: Map<String, String>?) {
    if (next == null || next == source || disposed) return
    source = next
    browser.loadAtLayout(::loadSource)
  }

  private fun loadSource() {
    val html = source?.get("html")
    val uri = source?.get("uri")
    browser.usePageCanvas(html != null)
    navigation.begin(uri)
    when {
      html != null -> browser.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", "about:blank")
      uri != null && isRemote(Uri.parse(uri)) -> browser.loadUrl(uri)
      else -> navigation.fail(uri ?: "")
    }
  }

  fun navigate(action: String) {
    if (disposed) return
    when (action) {
      "back" -> if (browser.canGoBack()) {
        navigation.prepareTraversal()
        browser.goBack()
      }
      "forward" -> if (browser.canGoForward()) {
        navigation.prepareTraversal()
        browser.goForward()
      }
      "retry" -> {
        val url = navigation.failedUrl
        if (url != null && isRemote(Uri.parse(url))) {
          navigation.begin(url)
          if (browser.url == url) browser.reload() else browser.loadUrl(url)
        } else browser.loadAtLayout(::loadSource)
      }
    }
  }

  private fun publish(status: String, url: String?) {
    if (!disposed && source != null) onDocumentChange(mapOf(
      "status" to status,
      "url" to (url ?: "about:blank"),
      "canGoBack" to browser.canGoBack(),
      "canGoForward" to browser.canGoForward()
    ))
  }

  fun dispose() {
    disposed = true
    browser.cancelLoad()
    removeView(browser)
    browser.stopLoading()
    browser.destroy()
  }
}
