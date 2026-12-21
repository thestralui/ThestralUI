package ui.thestral.presentation

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class SheetStateTest {
  @Test fun savedDialogOwnsFirstDrawOnlyUntilReadyOrTheLaunchDeadline() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        var clock = 9000L
        val decor = activity.window.decorView
        val restoring = RestoredSheetWindow(decor) { clock }
        assertFalse(restoring.onPreDraw())
        clock += 300L
        assertFalse(restoring.onPreDraw())
        restoring.release()
        assertTrue(restoring.onPreDraw())
        val discarded = RestoredSheetWindow(decor) { clock }
        assertFalse(discarded.onPreDraw())
        clock += 1500L
        assertTrue(discarded.onPreDraw())
        discarded.release()
      }
    }
  }

  @Test fun onlyARestoredLauncherWaitsAndAReplacementLinkTakesPrecedence() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val original = activity.intent
        val saved = Bundle()
        val decor = activity.window.decorView
        try {
          activity.intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
          SheetState.write(activity, "sort", "price")
          SheetState.onActivitySaveInstanceState(activity, saved)
          SheetState.onActivityStarted(activity)
          assertFalse(decor.viewTreeObserver.dispatchOnPreDraw())
          SheetState.onActivityPreCreated(activity, saved)
          SheetState.onActivityStarted(activity)
          assertTrue(decor.viewTreeObserver.dispatchOnPreDraw())
          SheetState.finishRestoration(activity)
          assertFalse(decor.viewTreeObserver.dispatchOnPreDraw())
          SheetState.onActivityStarted(activity)
          assertFalse(decor.viewTreeObserver.dispatchOnPreDraw())
          SheetState.onActivityPreCreated(activity, saved)
          activity.intent = Intent(Intent.ACTION_VIEW)
          SheetState.onActivityStarted(activity)
          assertFalse(decor.viewTreeObserver.dispatchOnPreDraw())
        } finally {
          activity.intent = original
          SheetState.onActivityDestroyed(activity)
        }
      }
    }
  }

  @Test fun lateUnmountOfOldSurfaceCannotEraseTheNewWindowsSnapshot() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val saved = Bundle()
      var oldOwner = 0
      scenario.onActivity { activity ->
        oldOwner = requireNotNull(SheetState.owner(activity))
        SheetState.writeOwned(activity, oldOwner, "place", "true")
        SheetState.onActivitySaveInstanceState(activity, saved)
        SheetState.onActivityDestroyed(activity)
      }
      scenario.recreate()
      scenario.onActivity { activity ->
        SheetState.onActivityPreCreated(activity, saved)
        val current = requireNotNull(SheetState.owner(activity))
        SheetState.writeOwned(activity, oldOwner, "place", null)
        assertEquals("true", SheetState.read(activity, "place"))
        SheetState.writeOwned(activity, current, "place", null)
        assertNull(SheetState.read(activity, "place"))
        SheetState.onActivityDestroyed(activity)
      }
    }
  }

  @Test fun restoredActivitySeesOnlyTheSavedCopyEvenWhenReactSkipsFragmentState() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val saved = Bundle()
      scenario.onActivity { activity ->
        SheetState.write(activity, "first", "offer")
        SheetState.write(activity, "second", "draft")
        SheetState.onActivitySaveInstanceState(activity, saved)
        SheetState.write(activity, "first", "changed")
        SheetState.write(activity, "second", null)
        assertNull(SheetState.read(activity, "second"))
        SheetState.onActivityDestroyed(activity)
        assertNull(SheetState.read(activity, "first"))
      }
      scenario.recreate()
      scenario.onActivity { next ->
        assertNull(SheetState.read(next, "first"))
        SheetState.onActivityPreCreated(next, saved)
        SheetState.onActivityCreated(next, null)
        assertEquals("offer", SheetState.read(next, "first"))
        assertEquals("draft", SheetState.read(next, "second"))
        SheetState.write(next, "first", null)
        val closed = Bundle()
        SheetState.onActivitySaveInstanceState(next, closed)
        SheetState.onActivityDestroyed(next)
        SheetState.onActivityPreCreated(next, closed)
        assertNull(SheetState.read(next, "first"))
        assertEquals("draft", SheetState.read(next, "second"))
        SheetState.onActivityDestroyed(next)
      }
    }
  }

  @Test fun oversizedEditsCannotResurrectOldDataOrExhaustTheTaskBundle() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        SheetState.write(activity, "small", "saved")
        SheetState.write(activity, "editor", "stale")
        SheetState.write(activity, "editor", "x".repeat(8192))
        assertNull(SheetState.read(activity, "editor"))
        assertEquals("saved", SheetState.read(activity, "small"))
        SheetState.onActivityDestroyed(activity)
      }
    }
  }
}
