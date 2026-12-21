package ui.thestral.presentation

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Rect
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.ViewTreeObserver
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeProvider
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebView.VisualStateCallback
import android.webkit.WebViewClient
import androidx.annotation.RequiresApi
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

  override fun onScaleChanged(view: WebView, oldScale: Float, newScale: Float) {
    (view as? DocumentBrowser)?.refreshTextLayout()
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
  private var reader: DocumentTextReader? = null
  private var namedProvider: NamedDocumentProvider? = null
  private var staticText = false
  private var generation = 0
  private var pendingReady: (() -> Unit)? = null
  private val releaseReady = Runnable {
    generation++
    val ready = pendingReady
    pendingReady = null
    ready?.invoke()
  }

  fun setTextDocument(enabled: Boolean, ready: () -> Unit) {
    // History and page-finished callbacks can report the same committed layout.
    // Replacing its provider would discard the current virtual accessibility focus.
    if (enabled && reader != null) {
      ready()
      return
    }
    pendingReady = ready
    staticText = enabled
    if (!enabled) namedProvider = null
    refreshTextLayout()
  }

  private fun fitsViewport() = !canScrollVertically(-1) && !canScrollVertically(1) &&
    !canScrollHorizontally(-1) && !canScrollHorizontally(1)

  fun refreshTextLayout() {
    val request = ++generation
    removeCallbacks(releaseReady)
    val previous = reader
    reader = null
    previous?.invalidateRoot()
    if (!staticText || Build.VERSION.SDK_INT < 26 || width <= 0 || height <= 0 ||
      (pendingReady == null && !fitsViewport())) {
      releaseReady.run()
      return
    }
    // A provider may decline the request. In that case reveal the page with Chromium's
    // normal reader. Do not leave a loading overlay waiting for a missing callback.
    postDelayed(releaseReady, 500)
    // onPageFinished can precede the first compositor frame. At that point even
    // an oversized document reports no scroll range, so an assist snapshot could
    // replace the browser's scrolling provider with only the first screen of text.
    postVisualStateCallback(request.toLong(), object : VisualStateCallback() {
      override fun onComplete(requestId: Long) {
        if (generation == request) readCommittedText(request)
      }
    })
  }

  @RequiresApi(26)
  private fun readCommittedText(request: Int) {
    onProvideVirtualStructure(DocumentTextSnapshot { document ->
      post {
        if (generation != request) return@post
        // Assist clips text to the viewport. Keep Chromium's scrolling and zoom actions
        // for any document that extends beyond the current frame.
        if (fitsViewport()) {
          val fields = document.fields(width)
          if (fields.isNotEmpty()) {
            reader = DocumentTextReader(this, fields)
            reader?.invalidateRoot()
          }
        }
        removeCallbacks(releaseReady)
        releaseReady.run()
      }
    })
  }

  override fun getAccessibilityNodeProvider(): AccessibilityNodeProvider? {
    val projected = reader?.getAccessibilityNodeProvider(this)?.provider
    if (projected is AccessibilityNodeProvider) return projected
    val original = super.getAccessibilityNodeProvider() ?: return null
    if (!staticText) return original
    return namedProvider?.takeIf { it.original === original }
      ?: NamedDocumentProvider(original).also { namedProvider = it }
  }

  private fun nameDocumentHost(info: AccessibilityNodeInfo) {
    if (staticText) ViewCompat.getAccessibilityPaneTitle(this)?.takeIf { it.isNotBlank() }?.let {
      info.contentDescription = it
    }
  }

  // Chromium copies only a few host attributes when constructing its virtual tree.
  // Restore the pane name on that final host and leave its descendants and actions intact.
  private inner class NamedDocumentProvider(val original: AccessibilityNodeProvider) : AccessibilityNodeProvider() {
    override fun createAccessibilityNodeInfo(id: Int) = original.createAccessibilityNodeInfo(id)?.also {
      if (id == HOST_VIEW_ID) nameDocumentHost(it)
    }
    override fun findFocus(focus: Int) = original.findFocus(focus)
    override fun findAccessibilityNodeInfosByText(text: String, id: Int) =
      original.findAccessibilityNodeInfosByText(text, id)
    override fun performAction(id: Int, action: Int, args: Bundle?) = original.performAction(id, action, args)
    override fun addExtraDataToAccessibilityNodeInfo(id: Int, node: AccessibilityNodeInfo, key: String, args: Bundle?) {
      original.addExtraDataToAccessibilityNodeInfo(id, node, key, args)
    }
  }

  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    nameDocumentHost(info)
    if (reader != null) {
      info.isClickable = false
      info.removeAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK)
    }
  }

  override fun dispatchHoverEvent(event: MotionEvent) =
    reader?.dispatchHoverEvent(event) == true || super.dispatchHoverEvent(event)

  override fun dispatchKeyEvent(event: KeyEvent) =
    reader?.dispatchKeyEvent(event) == true || super.dispatchKeyEvent(event)

  override fun onSizeChanged(w: Int, h: Int, oldW: Int, oldH: Int) {
    super.onSizeChanged(w, h, oldW, oldH)
    if (staticText) refreshTextLayout()
  }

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
    namedProvider = null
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
    generation++
    staticText = false
    namedProvider = null
    pendingReady = null
    reader = null
    removeCallbacks(releaseReady)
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
    if (disposed || source == null) return
    val text = status == "ready" && source?.get("html") != null &&
      source?.get("accessibility") == "staticText" && url == "about:blank"
    browser.setTextDocument(text) {
      onDocumentChange(mapOf(
        "status" to status,
        "url" to (url ?: "about:blank"),
        "canGoBack" to browser.canGoBack(),
        "canGoForward" to browser.canGoForward()
      ))
    }
  }

  fun dispose() {
    disposed = true
    browser.cancelLoad()
    removeView(browser)
    browser.stopLoading()
    browser.destroy()
  }
}
