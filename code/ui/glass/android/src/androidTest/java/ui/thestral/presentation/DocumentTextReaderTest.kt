package ui.thestral.presentation

import android.app.Activity
import android.graphics.Rect
import android.view.MotionEvent
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeProvider
import android.widget.FrameLayout
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.filters.SdkSuppress
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
@SdkSuppress(minSdkVersion = 26)
class DocumentTextReaderTest {
  @Test fun renderedHeadingsAndPricesAreDistinctFocusTargetsOnFirstRead() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var browser: DocumentBrowser
      val ready = CountDownLatch(1)
      val html = """
        <!doctype html><html><head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>* { padding: 0; margin: 0; font-size: 14px; line-height: 24px } ul { list-style: none }</style>
        </head><body><main aria-label="Menu"><ul role="list">
        <li><h2>First dish</h2><p>₹100.8</p></li>
        <li><h2>Second dish</h2><p>₹134.4</p></li>
        </ul></main></body></html>
      """.trimIndent()
      scenario.onActivity { activity ->
        browser = DocumentBrowser(activity)
        val frame = FrameLayout(activity)
        frame.addView(browser, FrameLayout.LayoutParams(640, 640))
        activity.setContentView(frame)
        browser.documentName = "Menu"
        browser.settings.useWideViewPort = true
        browser.webViewClient = DocumentNavigationClient({ true }) { status, _ ->
          if (status == "ready") browser.setTextDocument(true) { ready.countDown() }
        }
        browser.loadAtLayout {
          browser.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", "about:blank")
        }
      }
      assertTrue(ready.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        try {
          assertFalse(browser.settings.javaScriptEnabled)
          val provider = requireNotNull(browser.accessibilityNodeProvider)
          val host = requireNotNull(provider.createAccessibilityNodeInfo(AccessibilityNodeProvider.HOST_VIEW_ID))
          assertEquals("Menu", host.contentDescription)
          assertFalse(host.isClickable)
          val labels = listOf("First dish", "₹100.8", "Second dish", "₹134.4")
          assertEquals(labels.size, host.childCount)
          var end = 0
          for ((index, label) in labels.withIndex()) {
            val field = requireNotNull(provider.createAccessibilityNodeInfo(index))
            assertEquals(label, field.text.toString())
            assertTrue(field.isImportantForAccessibility)
            assertFalse(field.isFocusable)
            assertEquals(index / 2, requireNotNull(field.collectionItemInfo).rowIndex)
            assertEquals(AccessibilityNodeInfo.MOVEMENT_GRANULARITY_CHARACTER or
              AccessibilityNodeInfo.MOVEMENT_GRANULARITY_WORD or AccessibilityNodeInfo.MOVEMENT_GRANULARITY_LINE, field.movementGranularities)
            assertEquals(index % 2 == 0, AccessibilityNodeInfoCompat.wrap(field).isHeading)
            assertTrue(field.actionList.contains(AccessibilityNodeInfo.AccessibilityAction.ACTION_ACCESSIBILITY_FOCUS))
            val box = Rect()
            field.getBoundsInParent(box)
            assertTrue(!box.isEmpty && box.top >= end && box.right <= browser.width)
            end = box.top + box.height()
          }
          assertTrue(end <= browser.height)
          // A second ready callback must not tear down the active focus targets.
          var reported = false
          browser.setTextDocument(true) { reported = true }
          assertTrue(reported)
          assertSame(provider, browser.accessibilityNodeProvider)
        } finally {
          browser.cancelLoad()
          (browser.parent as FrameLayout).removeView(browser)
          browser.destroy()
        }
      }
    }
  }

  @Test @SdkSuppress(minSdkVersion = 31)
  fun focusStrokeClearsPricesWithoutCrossingColumnsOrTheViewport() = withInputReader {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val browser = DocumentBrowser(activity)
        val frame = FrameLayout(activity)
        frame.addView(browser, FrameLayout.LayoutParams(640, 640))
        activity.setContentView(frame)
        browser.layout(0, 0, 640, 640)
        try {
          val stroke = activity.getSystemService(AccessibilityManager::class.java)!!.accessibilityFocusStrokeWidth
          val source = listOf(
            DocumentText("₹100.8", Rect(80, 20, 560, 90), false),
            DocumentText("١٣٤٫٤ ₹", Rect(80, 110, 560, 200), false),
            DocumentText("Left", Rect(0, 230, 315, 300), true),
            DocumentText("Right", Rect(325, 220, 640, 290), true),
            DocumentText("Right first", Rect(320, 320, 639, 400), false),
            DocumentText("Left second", Rect(1, 320, 320, 400), false)
          )
          val reader = DocumentTextReader(browser, source)
          val provider = requireNotNull(reader.getAccessibilityNodeProvider(browser)).provider as AccessibilityNodeProvider
          val boxes = source.indices.map { id ->
            val field = requireNotNull(provider.createAccessibilityNodeInfo(id))
            Rect().also { field.getBoundsInParent(it) }
          }
          for ((index, box) in boxes.withIndex()) {
            val text = source[index].bounds
            assertTrue(box.contains(text))
            assertTrue(box.left >= 0 && box.right <= browser.width)
            assertTrue(box.top >= 0 && box.bottom <= browser.height)
            for (other in boxes.take(index)) assertFalse(Rect.intersects(box, other))
          }
          for (box in boxes.take(2)) {
            assertTrue("Leave the leading glyph clear of the system stroke", box.left + stroke < 80)
            assertTrue("Leave the trailing glyph clear in RTL", box.right - stroke > 560)
          }
          assertEquals(80, source.first().bounds.left)
          assertEquals(560, source.first().bounds.right)
          assertEquals(320, boxes[4].left)
          assertEquals(320, boxes[5].right)
          val rows = listOf(
            DocumentText("Heading", Rect(40, 0, 600, 80), true),
            DocumentText("تشات بالخيار", Rect(40, 160, 600, 240), true),
            DocumentText("١٠٠٫٨ ₹", Rect(40, 320, 600, 400), false),
            DocumentText("Next", Rect(40, 400, 600, 490), true),
            DocumentText("Last", Rect(40, 498, 600, 640), false)
          )
          val stack = DocumentTextReader(browser, rows)
          val stacked = requireNotNull(stack.getAccessibilityNodeProvider(browser)).provider as AccessibilityNodeProvider
          val vertical = rows.indices.map { id ->
            val node = requireNotNull(stacked.createAccessibilityNodeInfo(id))
            assertEquals(rows[id].text, node.text.toString())
            Rect().also { node.getBoundsInParent(it) }
          }
          assertEquals(0, vertical.first().top)
          assertEquals(640, vertical.last().bottom)
          assertTrue("Leave the ascenders clear", vertical[1].top + stroke < 160)
          assertTrue("Leave the descenders clear", vertical[1].bottom - stroke > 240)
          assertEquals(400, vertical[2].bottom)
          assertEquals(400, vertical[3].top)
          assertEquals(494, vertical[3].bottom)
          assertEquals(494, vertical[4].top)
          fun hover(x: Float, y: Float): Boolean {
            val event = MotionEvent.obtain(0L, 0L, MotionEvent.ACTION_HOVER_MOVE, x, y, 0)
            return try { stack.dispatchHoverEvent(event) } finally { event.recycle() }
          }
          assertTrue(hover(320f, 200f))
          assertTrue(hover(320f, 159f))
          assertTrue(hover(39f, 200f))
          assertFalse(hover(320f, 120f))
          for (id in rows.indices) {
            assertTrue(vertical[id].contains(rows[id].bounds))
            if (id > 0) assertTrue(vertical[id - 1].bottom <= vertical[id].top)
          }
        } finally {
          frame.removeView(browser)
          browser.destroy()
        }
      }
    }
  }

  @Test fun pricesTransferVirtualFocusImmediatelyInEnglishAndArabic() = withInputReader {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      for ((direction, labels) in listOf(
        "ltr" to listOf("Cucumber chaat", "₹100.8", "Charred corn", "₹134.4"),
        "rtl" to listOf("سلطة الخيار", "١٠٠٫٨ ₹", "ذرة مشوية", "١٣٤٫٤ ₹")
      )) {
        val ready = CountDownLatch(1)
        lateinit var browser: DocumentBrowser
        scenario.onActivity { activity ->
          browser = DocumentBrowser(activity)
          val frame = FrameLayout(activity)
          frame.addView(browser, FrameLayout.LayoutParams(800, 1000))
          activity.setContentView(frame)
          browser.settings.useWideViewPort = true
          browser.settings.textZoom = 130
          browser.webViewClient = DocumentNavigationClient({ true }) { status, _ ->
            if (status == "ready") browser.setTextDocument(true) { ready.countDown() }
          }
          browser.loadAtLayout {
            val html = """
              <!doctype html><html dir="$direction"><head>
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <style>* { margin: 0; font-size: 20px; line-height: 36px }</style>
              </head><body><h2>${labels[0]}</h2><p>${labels[1]}</p>
              <h2>${labels[2]}</h2><p>${labels[3]}</p></body></html>
            """.trimIndent()
            browser.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", "about:blank")
          }
        }
        assertTrue(ready.await(5, TimeUnit.SECONDS))
        scenario.onActivity {
          try {
            val provider = requireNotNull(browser.accessibilityNodeProvider)
            repeat(3) {
              for ((index, label) in labels.withIndex()) {
                assertTrue(provider.performAction(index, AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null))
                // Check the native owner in the same UI turn, before a service can refresh its cache.
                val owner = requireNotNull(provider.findFocus(AccessibilityNodeInfo.FOCUS_ACCESSIBILITY))
                assertTrue(owner.isAccessibilityFocused)
                assertEquals(label, owner.text.toString())
                browser.setTextDocument(true) {}
                assertSame(provider, browser.accessibilityNodeProvider)
                for (id in labels.indices) {
                  val field = requireNotNull(provider.createAccessibilityNodeInfo(id))
                  assertEquals(labels[id], field.text.toString())
                  assertEquals(id == index, field.isAccessibilityFocused)
                }
              }
            }
          } finally {
            browser.cancelLoad()
            (browser.parent as FrameLayout).removeView(browser)
            browser.destroy()
          }
        }
      }
    }
  }

  @Test fun oversizedStaticPageRetainsItsAccessibleNameAndBrowserScrolling() = checkOversizedDocument()

  @Test fun scrollingDocumentKeepsItsNameWithAnActiveChromiumProvider() = withInputReader {
    checkOversizedDocument(activeReader = true)
  }

  private fun checkOversizedDocument(activeReader: Boolean = false) {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var browser: DocumentBrowser
      val ready = CountDownLatch(1)
      scenario.onActivity { activity ->
        browser = DocumentBrowser(activity)
        val frame = FrameLayout(activity)
        frame.addView(browser, FrameLayout.LayoutParams(640, 320))
        activity.setContentView(frame)
        browser.documentName = "Large menu"
        browser.settings.useWideViewPort = true
        browser.webViewClient = DocumentNavigationClient({ true }) { status, _ ->
          if (status == "ready") browser.setTextDocument(true) { ready.countDown() }
        }
        browser.loadAtLayout {
          val html = """
            <!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
            <p style="height:1600px">First dish</p><p>Last dish</p>
          """.trimIndent()
          browser.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", "about:blank")
        }
      }
      assertTrue(ready.await(5, TimeUnit.SECONDS))
      if (activeReader) {
        // Chromium creates its native provider lazily. Wait only for that path to
        // exist, then make the same first node and name request as the cold case.
        val available = CountDownLatch(1)
        scenario.onActivity {
          fun requestProvider() {
            if (browser.accessibilityNodeProvider != null) available.countDown()
            else if (browser.isAttachedToWindow) browser.postOnAnimation(::requestProvider)
          }
          requestProvider()
        }
        assertTrue("Expected Chromium's native provider", available.await(5, TimeUnit.SECONDS))
      }
      scenario.onActivity {
        try {
          assertTrue(
            "Expected a scrollable page at ready, content height ${browser.contentHeight}, viewport ${browser.width} × ${browser.height}",
            browser.canScrollVertically(1)
          )
          assertEquals("Large menu", browser.createAccessibilityNodeInfo().contentDescription)
          if (activeReader) {
            val provider = requireNotNull(browser.accessibilityNodeProvider)
            fun host() = requireNotNull(provider.createAccessibilityNodeInfo(AccessibilityNodeProvider.HOST_VIEW_ID))
            val named = host()
            assertEquals("Large menu", named.contentDescription)
            browser.documentName = "Updated menu"
            assertSame(provider, browser.accessibilityNodeProvider)
            assertEquals("Updated menu", host().contentDescription)
            browser.documentName = null
            assertTrue(host().contentDescription.isNullOrEmpty())
            browser.documentName = "Static title"
            browser.setTextDocument(false) {}
            val native = browser.createAccessibilityNodeInfo()
            assertEquals("Static title", native.contentDescription)
            assertEquals(null, ViewCompat.getAccessibilityPaneTitle(browser))
            assertEquals(native.childCount, named.childCount)
            assertEquals(native.actionList.map { it.id }, named.actionList.map { it.id })
            assertTrue(browser.canScrollVertically(1))
          }
        } finally {
          browser.cancelLoad()
          (browser.parent as FrameLayout).removeView(browser)
          browser.destroy()
        }
      }
    }
  }

  @Test fun inlineFormattingRetainsOneReadingTargetAndBlockLocale() {
    val page = DocumentTextSnapshot()
    page.newHtmlInfoBuilder("p")
    page.setDimens(0, 0, 0, 0, 500, 100)
    page.setLocaleList(android.os.LocaleList.forLanguageTags("fr"))
    page.setChildCount(3)
    for ((index, tag) in listOf("#text", "strong", "span").withIndex()) {
      page.newChild(index).apply {
        newHtmlInfoBuilder(tag)
        setText(listOf("Gare ", "du ", "Nord")[index])
        setDimens(index * 100, 0, 0, 0, 100, 100)
      }
    }
    val field = page.fields(250).single()
    assertEquals("Gare du Nord", field.text)
    assertEquals(Rect(0, 0, 250, 50), field.bounds)
    assertEquals("fr", field.locales?.toLanguageTags())
  }

  @Test fun anInteractiveDescendantRejectsTheEntireStaticProjection() {
    val page = DocumentTextSnapshot()
    page.newHtmlInfoBuilder("#document")
    page.setDimens(0, 0, 0, 0, 500, 100)
    page.setChildCount(2)
    val body = page.newChild(0)
    body.newHtmlInfoBuilder("p")
    body.setText("Price")
    body.setDimens(0, 0, 0, 0, 500, 50)
    val link = page.newChild(1)
    link.newHtmlInfoBuilder("a")
    link.setText("More")
    link.setDimens(0, 50, 0, 0, 500, 50)
    assertTrue(page.fields(250).isEmpty())
  }
}
