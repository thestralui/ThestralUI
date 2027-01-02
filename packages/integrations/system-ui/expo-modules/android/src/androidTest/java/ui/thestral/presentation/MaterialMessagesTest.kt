package ui.thestral.presentation

import android.app.Activity
import android.os.SystemClock
import android.view.Gravity
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.core.view.allViews
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R as M
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.android.material.color.MaterialColors
import com.google.android.material.snackbar.Snackbar
import expo.modules.kotlin.Promise
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialMessagesTest {
  private fun awaitWindowFrame(scenario: ActivityScenario<Activity>) {
    val frame = CountDownLatch(1)
    scenario.onActivity { it.window.decorView.postOnAnimation { frame.countDown() } }
    assertTrue("Activity window frame", frame.await(5, TimeUnit.SECONDS))
    InstrumentationRegistry.getInstrumentation().waitForIdleSync()
  }

  private class Result : Promise {
    val events = mutableListOf<Any?>()
    private val finished = CountDownLatch(1)
    override fun resolve(value: Any?) { events.add(value); finished.countDown() }
    fun awaitDismissal() = assertTrue("Snackbar dismissal callback", finished.await(5, TimeUnit.SECONDS))
    override fun reject(code: String?, message: String?, cause: Throwable?) = error(message ?: "Rejected")
  }

  @Test fun droppedPlainToastIsCancelledAndSettlesExactlyOnceWithoutAnyCallbacks() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val result = Result()
      val plain = PlainToasts()
      var cancels = 0
      scenario.onActivity { activity ->
        val dropped = object : Toast(activity) {
          override fun show() {}
          override fun cancel() { cancels++ }
        }
        plain.enqueue("save", dropped, result, queueTimeout = 0, legacyView = null)
        assertTrue(result.events.isEmpty())
      }
      result.awaitDismissal()
      scenario.onActivity {
        plain.close()
        assertEquals(1, cancels)
        assertEquals(listOf("dismissed"), result.events)
      }
    }
  }

  @Test fun legacyToastWaitsForItsOwnWindowToDetachEvenAfterTheQueueDeadline() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      awaitWindowFrame(scenario)
      val result = Result()
      val plain = PlainToasts()
      scenario.onActivity { activity ->
        val toast = object : Toast(activity) {
          override fun show() {}
          override fun cancel() = error("The visible toast must not time out")
        }
        val view = View(activity)
        plain.enqueue("saved", toast, result, queueTimeout = 0, legacyView = view)
        assertTrue(result.events.isEmpty())
        activity.setContentView(view)
        assertTrue(view.isAttachedToWindow)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity { activity ->
        assertTrue(result.events.isEmpty())
        activity.setContentView(View(activity))
        assertEquals(listOf("timeout"), result.events)
        plain.close()
        assertEquals(listOf("timeout"), result.events)
      }
    }
  }

  @Test fun visibleCancellationWaitsForRemovalAndCannotCompleteAReplacementWithTheSameId() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val first = Result()
      val next = Result()
      val plain = PlainToasts()
      awaitWindowFrame(scenario)
      scenario.onActivity { activity ->
        var cancels = 0
        fun enqueue(result: Result): View {
          val toast = object : Toast(activity) {
            override fun show() {}
            override fun cancel() { cancels++ }
          }
          val view = View(activity)
          plain.enqueue("save", toast, result, queueTimeout = 1000, legacyView = view)
          return view
        }
        activity.setContentView(enqueue(first))
        val replacement = enqueue(next)
        assertEquals(1, cancels)
        assertTrue(first.events.isEmpty())
        activity.setContentView(replacement)
        assertEquals(listOf("dismissed"), first.events)
        assertTrue(next.events.isEmpty())
        plain.close()
        assertEquals(2, cancels)
        assertTrue(next.events.isEmpty())
        activity.setContentView(View(activity))
        assertEquals(listOf("dismissed"), next.events)
        assertEquals(listOf("dismissed"), first.events)
      }
    }
  }

  @Test fun onlyATitleUsesAnAndroidToastAndReplacementSettlesOnce() {
    val note = MaterialToast().apply { id = "save"; title = "Saved" }
    assertTrue(note.isPlain)
    val first = Result()
    val next = Result()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val messages = MaterialMessages()
      scenario.onActivity { activity ->
        messages.show(activity, note, first)
        assertFalse(activity.window.decorView.allViews.any { it is TextView && it.text == note.title })
        note.description = "To Library"
        assertFalse(note.isPlain)
        messages.show(activity, note, next)
        assertEquals(listOf("dismissed"), first.events)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity { activity ->
        val label = activity.window.decorView.allViews.filterIsInstance<TextView>().single { it.text == "Saved\nTo Library" }
        assertEquals(2, label.lineCount)
        assertEquals(0, label.layout.getEllipsisCount(0))
        assertEquals(0, label.layout.getEllipsisCount(1))
        messages.dismiss(note.id)
        messages.close()
      }
      next.awaitDismissal()
      assertEquals(listOf("dismissed"), next.events)
      assertEquals(listOf("dismissed"), first.events)
    }
  }

  @Test fun rapidRichUpdatesSettleEveryMessageIncludingTheDisplacedOne() {
    val results = List(3) { Result() }
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val messages = MaterialMessages()
      scenario.onActivity { activity ->
        for ((index, result) in results.withIndex()) {
          val request = MaterialToast().apply {
            id = "$index"
            title = "Saving $index"
            loading = true
            duration = -2
          }
          assertFalse(request.isPlain)
          messages.show(activity, request, result)
        }
        assertEquals(listOf("dismissed"), results[1].events)
      }
      results.first().awaitDismissal()
      runner.waitForIdleSync()
      scenario.onActivity { activity ->
        assertTrue(activity.window.decorView.allViews.any { it is TextView && it.text == "Saving 2" })
        messages.close()
      }
      runner.waitForIdleSync()
      results.forEach { it.awaitDismissal() }
      results.forEach { assertEquals(listOf("dismissed"), it.events) }
    }
  }

  @Test fun actionsStayAboveTheFocusedDialog() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var dialog: AlertDialog
      val focused = CountDownLatch(1)
      val messages = MaterialMessages()
      scenario.onActivity { activity ->
        dialog = createMaterialContentDialog(activity.materialTheme(false), View(activity)) { _, _ -> }
        dialog.show()
        val decor = requireNotNull(dialog.window).decorView
        decor.viewTreeObserver.addOnWindowFocusChangeListener { if (it) focused.countDown() }
        if (decor.hasWindowFocus()) focused.countDown()
      }
      try {
        assertTrue(focused.await(5, TimeUnit.SECONDS))
        runner.waitForIdleSync()
        scenario.onActivity { activity ->
          assertTrue(focusedMaterialWindow(activity.window.decorView) === dialog.window!!.decorView)
          val note = MaterialToast().apply { title = "Saved"; action = "Undo" }
          messages.show(activity, note, Result())
        }
        awaitWindowFrame(scenario)
        scenario.onActivity { activity ->
          assertTrue(dialog.window!!.decorView.allViews.any { it is TextView && it.text == "Undo" })
          assertFalse(activity.window.decorView.allViews.any { it is TextView && it.text == "Undo" })
        }
      } finally {
        scenario.onActivity { messages.close(); dialog.dismiss() }
      }
    }
  }

  @Test fun snackbarFollowsTheActivityWhenItsFocusedDialogClosesDuringPresentation() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var dialog: AlertDialog
      val focused = CountDownLatch(1)
      val messages = MaterialMessages()
      val result = Result()
      scenario.onActivity { activity ->
        dialog = createMaterialContentDialog(activity.materialTheme(false), View(activity)) { _, _ -> }
        dialog.show()
        val decor = requireNotNull(dialog.window).decorView
        decor.viewTreeObserver.addOnWindowFocusChangeListener { if (it) focused.countDown() }
        if (decor.hasWindowFocus()) focused.countDown()
      }
      try {
        assertTrue(focused.await(5, TimeUnit.SECONDS))
        runner.waitForIdleSync()
        for (close in listOf(false, true)) {
          val cancelled = Result()
          scenario.onActivity { activity ->
            val note = MaterialToast().apply { id = "save"; title = "Old"; action = "Cancel" }
            messages.show(activity, note, cancelled)
            if (close) messages.close() else messages.dismiss(note.id)
          }
          awaitWindowFrame(scenario)
          assertEquals(listOf("dismissed"), cancelled.events)
          scenario.onActivity { activity ->
            for (decor in listOf(dialog.window!!.decorView, activity.window.decorView)) {
              assertFalse(decor.allViews.any { it is TextView && it.text == "Old" })
            }
          }
        }
        scenario.onActivity { activity ->
          assertTrue(focusedMaterialWindow(activity.window.decorView) === dialog.window!!.decorView)
          val note = MaterialToast().apply {
            id = "save"
            title = "Saved"
            description = "To Library"
            action = "Undo"
          }
          messages.show(activity, note, result)
          dialog.dismiss()
        }
        awaitWindowFrame(scenario)
        scenario.onActivity { activity ->
          assertTrue(result.events.isEmpty())
          val labels = activity.window.decorView.allViews.filterIsInstance<TextView>()
          assertTrue(labels.any { it.text == "Saved\nTo Library" })
          assertTrue(labels.single { it.text == "Undo" }.performClick())
        }
        result.awaitDismissal()
        assertEquals(listOf("action"), result.events)
      } finally {
        scenario.onActivity { messages.close(); dialog.dismiss() }
      }
    }
  }

  @Test fun snackbarLeavesVisibleTabsUncoveredWithAndWithoutAnAction() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val messages = MaterialMessages()
      lateinit var tabs: BottomNavigationView
      scenario.onActivity { activity ->
        tabs = BottomNavigationView(activity.materialTheme()).apply {
          menu.add("Inbox")
          menu.add("Library")
        }
        val page = FrameLayout(activity)
        page.addView(BottomNavigationView(tabs.context).apply { visibility = View.INVISIBLE })
        page.addView(tabs, FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM))
        activity.setContentView(page)
      }
      awaitWindowFrame(scenario)
      try {
        for (actionLabel in listOf("Undo", null)) {
          val result = Result()
          scenario.onActivity { activity ->
            messages.show(activity, MaterialToast().apply {
              id = "save"
              title = "Saved"
              description = "To Library"
              action = actionLabel
              duration = Snackbar.LENGTH_INDEFINITE
            }, result)
          }
          awaitWindowFrame(scenario)
          scenario.onActivity { activity ->
            val page = activity.window.decorView
            val bar = page.allViews.filterIsInstance<Snackbar.SnackbarLayout>().single()
            val origin = IntArray(2)
            tabs.getLocationInWindow(origin)
            val tabTop = origin[1]
            (bar.parent as View).getLocationInWindow(origin)
            val bottom = origin[1] + bar.bottom
            assertTrue("Snackbar bottom $bottom above tabs at $tabTop", bar.height > 0 && bottom <= tabTop)
            if (actionLabel == null) messages.dismiss("save")
            else {
              val button = bar.allViews.filterIsInstance<TextView>().single { it.text == actionLabel }
              val inversePrimary = MaterialColors.getColor(activity.materialTheme(), M.attr.colorPrimaryInverse, "Snackbar")
              assertEquals(button.javaClass.name, inversePrimary, button.currentTextColor)
              assertTrue(button.performClick())
            }
          }
          result.awaitDismissal()
          assertEquals(listOf(if (actionLabel == null) "dismissed" else "action"), result.events)
        }
      } finally {
        scenario.onActivity { messages.close() }
      }
    }
  }

  @Test fun actionWithoutDescriptionStillUsesAnInteractiveSnackbar() {
    val note = MaterialToast().apply { title = "Saved"; action = "Undo" }
    assertFalse(note.isPlain)
    val result = Result()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val messages = MaterialMessages()
      scenario.onActivity { messages.show(it, note, result) }
      val runner = InstrumentationRegistry.getInstrumentation()
      runner.waitForIdleSync()
      scenario.onActivity { activity ->
        val action = activity.window.decorView.allViews.filterIsInstance<TextView>().single { it.text == "Undo" }
        assertTrue(action.performClick())
      }
      runner.waitForIdleSync()
      result.awaitDismissal()
      assertEquals(listOf("action"), result.events)
    }
  }

  @Test fun snackbarTimeoutIsDistinctFromManualDismissal() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val messages = MaterialMessages()
      val result = Result()
      scenario.onActivity { activity ->
        messages.show(activity, MaterialToast().apply {
          title = "Saved"
          description = "Finished upload"
          duration = 100
        }, result)
      }
      result.awaitDismissal()
      assertEquals(listOf("timeout"), result.events)
    }
  }

  @Test fun bothAuthoredChoicesAreVisibleAndResolveTheirOwnToken() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val messages = MaterialMessages()
      for ((label, token) in listOf("Replace" to "action", "Keep" to "cancel")) {
        val result = Result()
        scenario.onActivity { activity ->
          messages.show(activity, MaterialToast().apply {
            title = "Conflict"
            action = "Replace"
            cancel = "Keep"
          }, result)
        }
        // Layout of the underlying Activity does not imply the separate
        // dialog has focus yet. Wait for its two actions in the active tree.
        val automation = InstrumentationRegistry.getInstrumentation().uiAutomation
        val deadline = SystemClock.uptimeMillis() + 5000
        var choices = emptyMap<String, AccessibilityNodeInfo>()
        val labels = listOf("Replace", "Keep")
        while (SystemClock.uptimeMillis() < deadline) {
          val root = automation.rootInActiveWindow
          if (root != null) {
            choices = labels.mapNotNull { name ->
              root.findAccessibilityNodeInfosByText(name).firstOrNull {
                it.text?.toString()?.equals(name, ignoreCase = true) == true &&
                  it.isVisibleToUser && it.isClickable && it.isEnabled
              }?.let { name to it }
            }.toMap()
            if (choices.keys.containsAll(labels)) break
          }
          awaitWindowFrame(scenario)
        }
        assertEquals("Visible, enabled dialog choices", labels.toSet(), choices.keys)
        assertTrue(choices.getValue(label).performAction(AccessibilityNodeInfo.ACTION_CLICK))
        result.awaitDismissal()
        assertEquals(listOf(token), result.events)
      }
    }
  }
}
