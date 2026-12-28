package com.thestralui.thestraluitestapp

import android.graphics.Canvas
import android.graphics.drawable.DrawableWrapper
import android.util.Log
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.ViewTreeObserver
import android.widget.ScrollView
import android.widget.TextView
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate

/** Only the benchmark screen samples input. The regular gallery runs without measurement callbacks. */
class FrameActivity : ReactActivity() {
  private var earliestPendingEvent = 0L
  private var gesture = 0
  private var downY = 0f

  private fun firstSampleNanos(event: MotionEvent): Long =
    if (event.historySize > 0) event.getHistoricalEventTimeNanos(0) else event.eventTimeNanos

  // Check the OS batching contract before the driver warms or measures this test-only activity.
  init {
    val probe = MotionEvent.obtain(10, 10, MotionEvent.ACTION_MOVE, 0f, 0f, 0)
    try {
      val first = probe.eventTimeNanos
      check(firstSampleNanos(probe) == first)
      probe.addBatch(26, 1f, 1f, 1f, 1f, 0)
      check(probe.eventTimeNanos > first && probe.historySize == 1 && firstSampleNanos(probe) == first) {
        "Frame probe did not use the first sample in a batched Android move"
      }
    } finally {
      probe.recycle()
    }
  }

  override fun getMainComponentName() = "AndroidFrameFixture"
  override fun createReactActivityDelegate(): ReactActivityDelegate =
    DefaultReactActivityDelegate(this, mainComponentName)

  // ACTION_DOWN can finish before JS even starts onPress. Include the first
  // frame actually presenting the updated label, timed from the release.
  private fun watchPress(releasedAt: Long, id: Int) {
    val root = window.decorView
    val label = checkNotNull(root.findViewWithTag<TextView>("frame-count"))
    val previous = label.text.toString()
    root.viewTreeObserver.addOnPreDrawListener(object : ViewTreeObserver.OnPreDrawListener {
      override fun onPreDraw(): Boolean {
        if (label.text.toString() != previous) {
          root.viewTreeObserver.removeOnPreDrawListener(this)
          root.viewTreeObserver.registerFrameCommitCallback {
            val latency = System.nanoTime() - releasedAt
            Log.i("UldFrameProbe", "presented=$id")
            Log.i("UldFrameProbe", "pressToFrameCommitNs=$latency")
          }
        }
        return true
      }
    })
  }

  // The timing journey uses real swipes. Their flings span a variable number
  // of vsyncs, so measure rendering work separately, one viewport at a time.
  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (event.keyCode != KeyEvent.KEYCODE_F9) return super.dispatchKeyEvent(event)
    if (event.action == KeyEvent.ACTION_UP) measureScrollFrames()
    return true
  }

  private fun measureScrollFrames() {
    val root = window.decorView
    val list = checkNotNull(root.findViewWithTag<ScrollView>("frame-scroll"))
    val distance = list.height
    check(distance > 0 && list.isHardwareAccelerated)
    list.isVerticalScrollBarEnabled = false // No scrollbar fade animation between moves.
    Log.i("UldFrameProbe", "scrollStart")

    // The observer belongs to the whole window. Mark only traversals in
    // which the scroll view renders, then wait for the buffer to commit.
    class Traversal { var drawn = false }
    val foreground = list.foreground
    val probe = object : DrawableWrapper(null), ViewTreeObserver.OnPreDrawListener, Runnable {
      var traversal: Traversal? = null
      var step = -3 // Settle the fling, align (-2), warm both directions (-1, 0).
      var target = 0
      var quiet = 0
      var pending = 0
      var frames = 0

      override fun draw(canvas: Canvas) {
        super.draw(canvas)
        traversal?.drawn = true
      }

      override fun onPreDraw(): Boolean {
        quiet = 0
        if (step > -3) {
          val token = Traversal()
          traversal = token
          pending++
          root.viewTreeObserver.registerFrameCommitCallback {
            if (token.drawn) frames++
            pending--
          }
        }
        return true
      }

      override fun run() {
        if (pending != 0 || (step > -3 && frames == 0) || ++quiet < 6) {
          root.postOnAnimation(this)
          return
        }
        // Start between vsyncs so a previous traversal cannot draw a new
        // offset before the invalidation scheduled by scrollTo.
        root.post {
          if (quiet >= 6 && pending == 0) {
            if (step > -3) check(list.scrollY == target)
            if (step > 0) Log.i("UldFrameProbe", "scroll=$step frames=$frames")
            if (step == 12) {
              root.viewTreeObserver.removeOnPreDrawListener(this)
              drawable = null
              list.foreground = foreground
              Log.i("UldFrameProbe", "scrollDone=$step")
              return@post
            }
            if (step == -3 && list.scrollY == distance) step = -2
            step++
            quiet = 0
            frames = 0
            target = if (step % 2 == 0) distance else 2 * distance
            check(list.scrollY != target)
            list.scrollTo(0, target)
            check(list.scrollY == target)
          }
          root.postOnAnimation(this)
        }
      }
    }
    list.foreground = probe
    probe.drawable = foreground
    root.viewTreeObserver.addOnPreDrawListener(probe)
    root.postOnAnimation(probe)
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      downY = event.y
      gesture++
      Log.i("UldFrameProbe", "gesture=$gesture")
    }
    if (event.actionMasked == MotionEvent.ACTION_UP && event.y == downY) {
      watchPress(event.eventTimeNanos, gesture)
    }
    // Coalesced moves share a frame. Retain the oldest event to avoid understating latency.
    if (earliestPendingEvent == 0L &&
        (event.actionMasked == MotionEvent.ACTION_DOWN || event.actionMasked == MotionEvent.ACTION_MOVE)) {
      earliestPendingEvent = firstSampleNanos(event)
      window.decorView.viewTreeObserver.registerFrameCommitCallback {
        val latencyNanos = System.nanoTime() - earliestPendingEvent
        earliestPendingEvent = 0L
        Log.i("UldFrameProbe", "inputToFrameCommitNs=" + latencyNanos)
      }
    }
    return super.dispatchTouchEvent(event)
  }
}
