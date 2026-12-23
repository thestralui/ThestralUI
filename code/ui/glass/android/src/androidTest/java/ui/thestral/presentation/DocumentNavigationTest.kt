package ui.thestral.presentation

import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.net.Uri
import android.view.View
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.core.view.doOnPreDraw
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class DocumentNavigationTest {
  private fun request(address: String, mainFrame: Boolean) = object : WebResourceRequest {
    override fun getUrl(): Uri = Uri.parse(address)
    override fun isForMainFrame() = mainFrame
    override fun isRedirect() = false
    override fun hasGesture() = false
    override fun getMethod() = "GET"
    override fun getRequestHeaders() = emptyMap<String, String>()
  }

  @Test fun remoteDocumentsKeepThePlatformCanvasAcrossInlineNavigation() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val browser = DocumentBrowser(runner.targetContext)
      try {
        fun paintedCanvas(): Int {
          val bitmap = Bitmap.createBitmap(40, 40, Bitmap.Config.ARGB_8888)
          try {
            bitmap.eraseColor(Color.MAGENTA)
            browser.draw(Canvas(bitmap))
            return bitmap.getPixel(20, 20)
          } finally { bitmap.recycle() }
        }
        val size = View.MeasureSpec.makeMeasureSpec(40, View.MeasureSpec.EXACTLY)
        browser.measure(size, size)
        browser.layout(0, 0, 40, 40)
        val canvas = paintedCanvas()
        assertEquals(Color.WHITE, canvas)
        browser.usePageCanvas(false)
        assertEquals(canvas, paintedCanvas())
        val client = DocumentNavigationClient({ true }) { _, _ -> }
        client.onPageStarted(browser, "about:blank", null)
        assertEquals(canvas, paintedCanvas())
        browser.blendsWithPage = true
        client.onPageStarted(browser, "about:blank", null)
        assertEquals(Color.MAGENTA, paintedCanvas())
        client.onPageStarted(browser, "https://menu.example/dinner", null)
        assertEquals(canvas, paintedCanvas())
        client.onPageStarted(browser, "about:blank#hours", null)
        assertEquals(Color.MAGENTA, paintedCanvas())
      } finally { browser.destroy() }
    }
  }

  @Test fun initialNavigationUsesMeasuredViewportAndLatestSourceOnly() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var browser: DocumentBrowser
      val loads = mutableListOf<Pair<Int, Int>>()
      val offscreenFrame = CountDownLatch(1)
      val visibleFrame = CountDownLatch(1)
      scenario.onActivity { activity ->
        val root = FrameLayout(activity)
        activity.setContentView(root)
        browser = DocumentBrowser(activity)
        browser.loadAtLayout { throw AssertionError("Superseded source opened") }
        browser.loadAtLayout { loads += browser.width to browser.height }
        browser.onPreDraw()
        assertTrue(loads.isEmpty())
        browser.translationY = activity.resources.displayMetrics.heightPixels.toFloat() * 2
        root.addView(browser, FrameLayout.LayoutParams(137, 2401))
        root.doOnPreDraw { offscreenFrame.countDown() }
      }
      assertTrue(offscreenFrame.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        assertEquals(137, browser.width)
        assertEquals("A measured reader loads before scrolling into view", listOf(137 to 2401), loads)
        browser.layoutParams = FrameLayout.LayoutParams(996, 830)
        browser.translationY = 0f
        browser.doOnPreDraw { visibleFrame.countDown() }
      }
      assertTrue(visibleFrame.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        browser.onPreDraw()
        assertEquals(listOf(137 to 2401), loads)
        browser.loadAtLayout { throw AssertionError("Disposed source opened") }
        browser.cancelLoad()
        browser.onPreDraw()
        (browser.parent as FrameLayout).removeView(browser)
        browser.destroy()
      }
    }
  }

  @Test fun httpErrorDocumentsCommitNormallyAndTheNextRequestClearsStatus() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val browser = WebView(runner.targetContext)
      try {
        val address = "https://menu.example/dinner"
        val events = mutableListOf<Pair<String, String?>>()
        val client = DocumentNavigationClient({ false }) { status, url -> events += status to url }
        val failure = WebResourceResponse("text/html", "UTF-8", 503, "Unavailable", emptyMap(), null)
        client.begin(address)
        client.onReceivedHttpError(browser, request(address, true), failure)
        client.onPageStarted(browser, address, null)
        client.doUpdateVisitedHistory(browser, address, false)
        client.onPageFinished(browser, address)
        assertEquals(listOf("loading", "loading", "loading", "ready"), events.map { it.first })
        assertEquals(503, client.httpStatus)
        assertEquals(null, client.failedUrl)

        client.begin(address)
        client.onPageStarted(browser, address, null)
        client.onReceivedHttpError(browser, request("https://menu.example/cover", false), failure)
        client.onPageFinished(browser, address)
        assertEquals("ready" to address, events.last())
        assertEquals(null, client.failedUrl)

        assertEquals(null, client.httpStatus)
        client.prepareTraversal()
        client.doUpdateVisitedHistory(browser, "$address#dessert", false)
        assertEquals("ready" to "$address#dessert", events.last())
      } finally { browser.destroy() }
    }
  }
}
