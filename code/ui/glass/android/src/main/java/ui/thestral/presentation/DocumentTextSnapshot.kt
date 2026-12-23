package ui.thestral.presentation

import android.graphics.Matrix
import android.graphics.Rect
import android.os.Bundle
import android.os.LocaleList
import android.view.ViewStructure
import android.view.autofill.AutofillId
import android.view.autofill.AutofillValue
import androidx.annotation.RequiresApi
import kotlin.math.roundToInt

internal data class DocumentText(val text: String, val bounds: Rect, val heading: Boolean,
  val locales: LocaleList? = null, val listRow: Int? = null, val listSize: Int? = null)

/**
 * A single, committed WebView layout. Android's assist API returns the rendered text and
 * relative boxes together, without executing scripts or walking Chromium's lazy nodes.
 * Accept only plain text blocks. Leave links, forms and unfamiliar structures to WebView.
 */
@RequiresApi(26)
internal class DocumentTextSnapshot(
  private val parent: DocumentTextSnapshot? = null,
  private val complete: ((DocumentTextSnapshot) -> Unit)? = null
) : ViewStructure() {
  private val children = mutableListOf<DocumentTextSnapshot>()
  private var tag = ""
  private var interactive = false
  private var value = ""
  private var locales: LocaleList? = null
  private val bounds = Rect()
  private val metadata = Bundle()

  fun fields(viewportWidth: Int): List<DocumentText> {
    if (bounds.width() <= 0 || viewportWidth <= 0) return emptyList()
    // Some WebView versions report physical coordinates with device density applied twice.
    // The root viewport spans the full reader, so normalize every box by the same ratio.
    val scale = viewportWidth.toFloat() / bounds.width()
    val result = mutableListOf<DocumentText>()
    fun inline(node: DocumentTextSnapshot): String? {
      if (node.interactive) return null
      if (node.children.any { it.tag !in inlineTags }) return null
      if (node.tag == "br") return "\n"
      if (node.children.isEmpty()) return node.value
      return buildString { for (child in node.children) append(inline(child) ?: return null) }
    }
    fun collect(node: DocumentTextSnapshot, left: Int, top: Int, heading: Boolean): Boolean {
      if (node.interactive || node.tag !in plainTags) return false
      val isHeading = heading || node.tag in headings
      // Use the entire block as the reading target for a single heading or paragraph.
      val text = if (node.children.isNotEmpty() && (node.tag in blocks || node.tag in headings)) {
        inline(node)
      } else null
      val label = text ?: node.value.takeIf { node.children.isEmpty() }
      if (!label.isNullOrBlank()) {
        if (node.bounds.isEmpty) return false
        val rect = Rect(
          (left * scale).roundToInt(), (top * scale).roundToInt(),
          ((left + node.bounds.width()) * scale).roundToInt(),
          ((top + node.bounds.height()) * scale).roundToInt()
        )
        if (rect.isEmpty) return false
        val ancestors = generateSequence(node) { it.parent }
        val row = ancestors.firstOrNull { it.tag == "li" }
        val list = row?.parent?.children?.filter { it.tag == "li" }
        val language = ancestors.mapNotNull { it.locales }.firstOrNull { !it.isEmpty }
        result.add(DocumentText(label, rect, isHeading, language, list?.indexOf(row), list?.size))
        return true
      }
      return node.children.all { collect(it, left + it.bounds.left, top + it.bounds.top, isHeading) }
    }
    return if (collect(this, 0, 0, false)) result else emptyList()
  }

  override fun setDimens(left: Int, top: Int, scrollX: Int, scrollY: Int, w: Int, h: Int) {
    bounds.set(left, top, left + w, top + h)
  }

  override fun newHtmlInfoBuilder(tagName: String): HtmlInfo.Builder? {
    tag = tagName.lowercase()
    return null
  }

  override fun getExtras() = metadata
  override fun hasExtras() = !metadata.isEmpty
  override fun setText(text: CharSequence?) { value = text?.toString().orEmpty() }
  override fun setText(text: CharSequence?, start: Int, end: Int) = setText(text)
  override fun getText() = value
  override fun getChildCount() = children.size
  override fun setChildCount(count: Int) {
    children.clear()
    addChildCount(count)
  }
  override fun addChildCount(count: Int): Int {
    val start = children.size
    repeat(count) { children.add(DocumentTextSnapshot(this)) }
    return start
  }
  override fun newChild(index: Int) = children[index]
  override fun asyncNewChild(index: Int) = newChild(index)
  override fun asyncCommit() { parent?.complete?.invoke(this) }

  // ViewStructure also accepts form state, selection and paint. None are needed for reading.
  override fun getHint(): CharSequence? = null
  override fun getTextSelectionStart() = -1
  override fun getTextSelectionEnd() = -1
  override fun getAutofillId(): AutofillId? = null
  override fun setAccessibilityFocused(value: Boolean) {}
  override fun setActivated(value: Boolean) {}
  override fun setAlpha(value: Float) {}
  override fun setAutofillHints(hints: Array<out String>?) {}
  override fun setAutofillId(id: AutofillId) {}
  override fun setAutofillId(parent: AutofillId, virtualId: Int) {}
  override fun setAutofillOptions(options: Array<out CharSequence>?) {}
  override fun setAutofillType(type: Int) {}
  override fun setAutofillValue(value: AutofillValue?) {}
  override fun setCheckable(value: Boolean) {}
  override fun setChecked(value: Boolean) {}
  override fun setClassName(value: String?) {
    if (value in controlClasses) interactive = true
  }
  override fun setClickable(value: Boolean) { if (value) interactive = true }
  override fun setContentDescription(value: CharSequence?) {}
  override fun setContextClickable(value: Boolean) {}
  override fun setDataIsSensitive(value: Boolean) {}
  override fun setElevation(value: Float) {}
  override fun setEnabled(value: Boolean) {}
  override fun setFocusable(value: Boolean) {}
  override fun setFocused(value: Boolean) {}
  override fun setHint(value: CharSequence?) {}
  override fun setHtmlInfo(value: HtmlInfo) {}
  override fun setId(id: Int, pkg: String?, type: String?, entry: String?) {}
  override fun setInputType(type: Int) {}
  override fun setLocaleList(value: LocaleList?) { locales = value }
  override fun setLongClickable(value: Boolean) {}
  override fun setOpaque(value: Boolean) {}
  override fun setSelected(value: Boolean) {}
  override fun setTextLines(offsets: IntArray?, baselines: IntArray?) {}
  override fun setTextStyle(size: Float, ink: Int, background: Int, style: Int) {}
  override fun setTransformation(value: Matrix?) {}
  override fun setVisibility(value: Int) {}
  override fun setWebDomain(value: String?) {}

  companion object {
    private val controlClasses = setOf(
      "android.widget.Button", "android.widget.EditText", "android.widget.CheckBox",
      "android.widget.RadioButton", "android.widget.Spinner", "android.widget.SeekBar"
    )
    private val blocks = setOf("p", "div", "li")
    private val inlineTags = setOf("", "#text", "span", "em", "strong", "b", "i", "small", "br")
    private val headings = setOf("h1", "h2", "h3", "h4", "h5", "h6")
    private val plainTags = headings + setOf(
      "", "#document", "#text", "html", "body", "main", "section", "article", "div",
      "ul", "ol", "li", "p", "span", "em", "strong", "b", "i", "small", "br"
    )
  }
}
