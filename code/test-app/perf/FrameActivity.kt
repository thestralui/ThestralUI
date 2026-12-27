package com.thestralui.thestraluitestapp

import android.util.Log
import android.view.MotionEvent
import android.view.ViewTreeObserver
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
