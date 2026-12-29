package ui.thestral.presentation

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.content.Intent
import android.content.ActivityNotFoundException
import android.view.View
import android.view.ViewGroup
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.FrameLayout
import com.google.android.material.button.MaterialButton
import com.google.android.material.progressindicator.CircularProgressIndicator
import com.google.android.material.textview.MaterialTextView
import com.google.android.material.R as M
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.net.Uri
import android.os.Build
import android.os.Bundle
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
      Prop("labels") { view: DocumentWebView, value: Map<String, String>? -> view.labels = value.orEmpty() }
      Prop("identifier") { view: DocumentWebView, value: String? -> view.identifier = value }
      Prop("allowRemoteJavaScript") { view: DocumentWebView, value: Boolean -> view.allowRemoteJavaScript = value }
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
  private val rendererLost: (WebView) -> Unit = { lost ->
    (lost.parent as? ViewGroup)?.removeView(lost)
    lost.destroy()
  },
  private val report: (String, String?) -> Unit
) : WebViewClient() {
  var failedUrl: String? = null
    private set
  var httpStatus: Int? = null
    private set
  private var status = "loading"

  fun begin(url: String?) {
    failedUrl = null
    httpStatus = null
    status = "loading"
    report(status, url)
  }

  fun prepareTraversal() {
    // A visit between fragments can deliver only the history callback.
    failedUrl = null
    httpStatus = null
    status = "ready"
  }

  fun fail(url: String) {
    failedUrl = url
    status = "error"
    report(status, url)
  }

  override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
    val url = request.url
    if (isRemote(url) || !request.isForMainFrame ||
      (inline() && url.toString().substringBefore('#') == "about:blank")) return false
    // Only a direct user action may leave the app. Never forward arbitrary
    // intent:, file: or content: links from an untrusted document.
    if (request.hasGesture() && url.scheme?.lowercase() in setOf("tel", "mailto", "geo", "sms")) {
      try {
        view.context.startActivity(Intent(Intent.ACTION_VIEW, url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      } catch (_: ActivityNotFoundException) {
        // The device has no handler for this scheme.
      } catch (_: SecurityException) {
        // The chosen handler is private or disabled by device policy.
      }
    }
    return true
  }

  @RequiresApi(26)
  override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
    // A dead renderer cannot be queried, navigated, or reused. Every WebView
    // sharing that process receives this callback and must retire its own host.
    rendererLost(view)
    return true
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
    // A server-provided error document is still a valid navigation. Chromium
    // does not expose its body to this callback, even for a non-empty response.
    if (request.isForMainFrame && response.statusCode >= 400) httpStatus = response.statusCode
  }
}

/** Let Chromium resolve the page viewport against the mounted reader's first usable size. */
internal class DocumentBrowser(context: Context) : WebView(context), ViewTreeObserver.OnPreDrawListener {
  private var pending: (() -> Unit)? = null
  var blendsWithPage = false
  var documentName: String? = null
    set(value) {
      field = value
      contentDescription = value
    }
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
    refreshTextLayout()
  }

  private fun fitsViewport() = !canScrollVertically(-1) && !canScrollVertically(1) &&
    !canScrollHorizontally(-1) && !canScrollHorizontally(1)

  fun refreshTextLayout() {
    val request = ++generation
    removeCallbacks(releaseReady)
    if (!staticText || (pendingReady == null && !fitsViewport())) {
      reader?.invalidateRoot()
      reader = null
    }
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
            if (reader?.updateLayout(fields) != true) {
              reader = DocumentTextReader(this, fields)
              reader?.invalidateRoot()
            }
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
    if (documentName.isNullOrBlank()) return original
    return namedProvider?.takeIf { it.original === original }
      ?: NamedDocumentProvider(original).also { namedProvider = it }
  }

  private fun nameDocumentHost(info: AccessibilityNodeInfo) {
    documentName?.takeIf { it.isNotBlank() }?.let {
      info.contentDescription = it
    }
  }

  // Chromium copies only a few host attributes when constructing its virtual tree.
  // Restore the document name on that final host and leave its descendants and actions intact.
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

  override fun onSizeChanged(w: Int, h: Int, oldW: Int, oldH: Int) {
    super.onSizeChanged(w, h, oldW, oldH)
    if (staticText) refreshTextLayout()
  }

  fun usePageCanvas(inline: Boolean) {
    val blend = inline && blendsWithPage
    if (blend == transparentCanvas) return
    transparentCanvas = blend
    // Opaque white is Chromium’s default base canvas; the page can select its own color scheme.
    setBackgroundColor(if (blend) Color.TRANSPARENT else Color.WHITE)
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
    if (width <= 0 || height <= 0 || isLayoutRequested) return true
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
  private var source: Map<String, String>? = null
  private var title: String? = null
  private var disposed = false
  private var current: DocumentBrowser? = null
  private val browser get() = checkNotNull(current)
  private val theme = context.materialTheme()
  private val viewport = FrameLayout(theme)
  private val toolbar = LinearLayout(theme)
  private val errorPanel = LinearLayout(theme).apply {
    orientation = VERTICAL
    gravity = Gravity.CENTER
    visibility = GONE
  }
  private val errorText = MaterialTextView(theme).apply { accessibilityLiveRegion = ACCESSIBILITY_LIVE_REGION_POLITE }
  private val progress = CircularProgressIndicator(theme).apply {
    isIndeterminate = true
    accessibilityLiveRegion = ACCESSIBILITY_LIVE_REGION_POLITE
  }
  private fun action(name: String) = MaterialButton(theme, null, androidx.appcompat.R.attr.borderlessButtonStyle).apply {
    setOnClickListener { navigate(name) }
  }
  private val back = action("back")
  private val forward = action("forward")
  private val retry = action("retry")
  var labels: Map<String, String> = emptyMap()
    set(value) {
      field = value
      back.text = value["back"]
      forward.text = value["forward"]
      retry.text = value["retry"]
      progress.contentDescription = value["loading"]
      errorText.text = value["error"]
    }
  var identifier: String? = null
    set(value) {
      field = value
      inputIdentifier(value)
      back.inputIdentifier(value?.let { "$it-back" })
      forward.inputIdentifier(value?.let { "$it-forward" })
      retry.inputIdentifier(value?.let { "$it-retry" })
    }
  var allowRemoteJavaScript = false
    set(value) {
      field = value
      if (!value) current?.settings?.javaScriptEnabled = false
    }
  private val navigation = DocumentNavigationClient({ source?.get("html") != null }, ::retireRenderer, ::publish)
  private val chrome = object : WebChromeClient() {
    private var fullscreen: View? = null
    private var callback: CustomViewCallback? = null

    override fun onShowCustomView(view: View, done: CustomViewCallback) {
      val decor = appContext.currentActivity?.window?.decorView as? ViewGroup
      if (disposed || fullscreen != null || decor == null) {
        done.onCustomViewHidden()
        return
      }
      fullscreen = view
      callback = done
      decor.addView(view, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    }

    override fun onHideCustomView() {
      val view = fullscreen ?: return
      fullscreen = null
      (view.parent as? ViewGroup)?.removeView(view)
      val done = callback
      callback = null
      done?.onCustomViewHidden()
    }
  }

  init {
    orientation = VERTICAL
    toolbar.visibility = GONE
    toolbar.addView(back)
    toolbar.addView(forward)
    addView(toolbar, LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT)
    addView(viewport, LayoutParams(LayoutParams.MATCH_PARENT, PlatformLayout.zero, 1f))
    errorPanel.addView(errorText)
    errorPanel.addView(retry)
    viewport.addView(errorPanel, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    viewport.addView(progress, FrameLayout.LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, Gravity.CENTER))
    attachBrowser()
  }

  private fun attachBrowser() {
    val next = DocumentBrowser(context)
    current = next
    next.documentName = title
    next.settings.apply {
      allowFileAccess = false
      allowContentAccess = false
      useWideViewPort = true
      loadWithOverviewMode = true
      builtInZoomControls = true
      displayZoomControls = false
    }
    next.webViewClient = navigation
    next.webChromeClient = chrome
    viewport.addView(next, 0, FrameLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  private fun releaseBrowser() {
    val retired = current ?: return
    current = null
    chrome.onHideCustomView()
    retired.cancelLoad()
    viewport.removeView(retired)
    retired.destroy()
  }

  internal fun retireRenderer(view: WebView) {
    if (view !== current) return
    releaseBrowser()
    if (!disposed) navigation.fail(source?.get("uri").orEmpty())
  }

  fun setDocumentTitle(title: String?) {
    this.title = title
    current?.documentName = title
  }

  fun open(next: Map<String, String>?) {
    if (next == null || next == source || disposed) return
    source = next
    if (current == null) attachBrowser()
    browser.loadAtLayout(::loadSource)
  }

  private fun loadSource() {
    val html = source?.get("html")
    val uri = source?.get("uri")
    // A transparent embed must describe how its ink adapts to the host.
    // Unstyled HTML keeps the WebView's opaque browser canvas.
    browser.settings.javaScriptEnabled = allowRemoteJavaScript && html == null && uri != null && isRemote(Uri.parse(uri))
    browser.blendsWithPage = html?.contains("color-scheme", ignoreCase = true) == true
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
    if (current == null) {
      if (action == "retry" && source != null) {
        attachBrowser()
        browser.loadAtLayout(::loadSource)
      }
      return
    }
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
    val active = current
    active?.setTextDocument(text) {}
    back.isEnabled = active?.canGoBack() == true
    forward.isEnabled = active?.canGoForward() == true
    toolbar.visibility = if (back.isEnabled || forward.isEnabled) VISIBLE else GONE
    progress.visibility = if (status == "loading") VISIBLE else GONE
    errorPanel.visibility = if (status == "error") VISIBLE else GONE
    active?.visibility = if (status == "error") INVISIBLE else VISIBLE
    // Assist snapshots are asynchronous and must never delay the first paint.
    onDocumentChange(mapOf(
      "status" to status,
      "url" to (url ?: "about:blank"),
      "canGoBack" to back.isEnabled,
      "canGoForward" to forward.isEnabled
    ) + (navigation.httpStatus?.let { mapOf("httpStatus" to it) } ?: emptyMap()))
  }

  fun dispose() {
    disposed = true
    releaseBrowser()
  }
}
