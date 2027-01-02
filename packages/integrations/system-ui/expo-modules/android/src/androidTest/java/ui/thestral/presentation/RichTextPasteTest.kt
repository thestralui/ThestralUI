package ui.thestral.presentation

import android.app.Activity
import android.content.ClipData
import android.graphics.Typeface
import android.text.SpannableString
import android.text.Spanned
import android.text.style.StyleSpan
import android.widget.EditText
import androidx.core.view.ContentInfoCompat
import androidx.core.view.ViewCompat
import androidx.test.core.app.ActivityScenario
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.ThemedReactContext
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class RichTextPasteTest {
  @Test fun pasteReplacesTheSelectionWithoutForwardingHtmlOrSpansToTheEditor() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        ReactNativeFeatureFlagsForTests.setUp()
        val provider = object : ModulesProvider {
          override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
        }
        val react: ReactApplicationContext = object : BridgeReactContext(activity) {
          override fun isBridgeless() = true
          override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
        }
        val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
        val host = RichTextView(ThemedReactContext(react, activity, null, 1), app)
        val editor = EditText(activity)
        ViewCompat.setOnReceiveContentListener(editor, arrayOf("text/*")) { _, _ ->
          error("The editor must not receive raw clipboard content")
        }
        host.editable = true
        host.addView(editor)
        editor.setText("before x after")
        editor.setSelection(7, 8)
        val plain = SpannableString("मेरा <b>literal</b>").apply {
          setSpan(StyleSpan(Typeface.BOLD), 0, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
        val html = """
          <html><p style="background:url(https://invalid.example/track)">
          <img src="https://invalid.example/track" onerror="alert(1)">
          <a href="javascript:alert(1)">bad</a><script>alert(1)</script></p></html>
        """.trimIndent()
        val clip = ClipData.newHtmlText("note", plain, html)
        val payload = ContentInfoCompat.Builder(clip, ContentInfoCompat.SOURCE_CLIPBOARD).build()
        assertNull(ViewCompat.performReceiveContent(editor, payload))
        assertEquals("before $plain after", editor.text.toString())
        assertTrue(editor.text.getSpans(0, editor.length(), StyleSpan::class.java).isEmpty())
        assertEquals(html, clip.getItemAt(0).htmlText)
        host.editable = false
        assertNull(ViewCompat.performReceiveContent(editor, payload))
        assertEquals("before $plain after", editor.text.toString())
      }
    }
  }
}
