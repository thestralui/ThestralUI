package ui.thestral.presentation

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.VideoView
import com.google.android.material.R as M
import com.google.android.material.button.MaterialButton
import com.google.android.material.card.MaterialCardView
import com.google.android.material.color.MaterialColors
import com.google.android.material.textview.MaterialTextView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import java.io.IOException
import java.io.InputStream
import java.util.Locale
import kotlin.math.roundToInt

internal fun Context.systemColors(dark: Boolean): Map<String, String> {
  val palette = materialTheme(dark)
  fun token(attribute: Int) = String.format(Locale.ROOT, "#%06x",
    MaterialColors.getColor(palette, attribute, "Material colors") and 0xffffff)
  return mapOf(
    "systemLabel" to token(M.attr.colorOnSurface),
    "systemSecondaryLabel" to token(M.attr.colorOnSurfaceVariant),
    "systemSurface" to token(M.attr.colorSurface),
    "systemSecondarySurface" to token(M.attr.colorSurfaceContainer),
    "systemSeparator" to token(M.attr.colorOutlineVariant),
    "systemLink" to token(androidx.appcompat.R.attr.colorPrimary)
  )
}

class MaterialServiceButtonView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  private val onActivate by EventDispatcher<Map<String, String>>()
  var kind = "appleSignIn"
  var dark = false
  var actionEnabled = true
  var identifier: String? = null
  private var appearance: Boolean? = null

  fun update() {
    if (appearance != dark) {
      appearance = dark
      replace(MaterialButton(themed(dark)).apply {
        setOnClickListener { if (isEnabled && isAttachedToWindow) onActivate(emptyMap()) }
      })
    }
    (getChildAt(0) as MaterialButton).apply {
      setText(when (kind) {
        "applePay" -> R.string.thestral_apple_pay
        "appleWallet" -> R.string.thestral_apple_wallet
        else -> R.string.thestral_apple_sign_in
      })
      isEnabled = this@MaterialServiceButtonView.actionEnabled
      inputIdentifier(identifier)
    }
  }
}

@OptimizedRecord
class MaterialPlace : Record {
  @Field var id = ""
  @Field var title = ""
}

/** With no map SDK, keep places actionable without claiming to display a map. */
class MaterialMapView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  private val onSelectPlace by EventDispatcher<Map<String, String>>()
  var places: List<MaterialPlace> = emptyList()
  var label: String? = null
  var identifier: String? = null
  var dark: Boolean? = null

  fun update() {
    val palette = dark?.let { themed(it) } ?: context.materialTheme()
    val density = palette.resources.displayMetrics.density
    val inset = (PlatformLayout.cardContentInset * density).roundToInt()
    val gap = (PlatformLayout.cardContentGap * density).roundToInt()
    val card = MaterialCardView(palette).apply { inputIdentifier(identifier) }
    val column = LinearLayout(palette).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.START or Gravity.CENTER_VERTICAL
      setPadding(inset, inset, inset, inset)
    }
    if (!label.isNullOrBlank()) column.addView(MaterialTextView(palette).apply {
      text = label
      setTextAppearance(M.style.TextAppearance_Material3_TitleMedium)
      setTextColor(MaterialColors.getColor(this, M.attr.colorOnSurface))
    }, MATCH_PARENT, WRAP_CONTENT)
    for (place in places) {
      column.addView(MaterialButton(palette, null, M.attr.materialButtonOutlinedStyle).apply {
        text = place.title
        setOnClickListener { if (isAttachedToWindow) onSelectPlace(mapOf("id" to place.id)) }
      }, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply {
        if (column.childCount > 0) topMargin = gap
      })
    }
    card.addView(ScrollView(palette).apply {
      isFillViewport = true
      addView(column, MATCH_PARENT, WRAP_CONTENT)
    }, MATCH_PARENT, MATCH_PARENT)
    replace(card)
  }
}

/** React Native addresses APK assets as asset:/path, not file URIs. */
internal fun bundledPhoto(uri: Uri, open: (String) -> InputStream): Bitmap? {
  if (uri.scheme != "asset" || !uri.isHierarchical) return null
  val path = listOfNotNull(uri.authority?.takeIf { it.isNotEmpty() }, uri.path?.trimStart('/'))
    .joinToString("/")
  if (path.split('/').any { it.isEmpty() || it == ".." || it == "." }) return null
  return try {
    open(path).use { BitmapFactory.decodeStream(it) }
  } catch (_: IOException) {
    null
  }
}

/** Use Android's local image and video decoders. An Apple Photos identifier
 * cannot be resolved on Android, so the app's label is the accessible cover. */
class MaterialPhotoView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  private val onPhotoReady by EventDispatcher<Map<String, Boolean>>()
  private val card = MaterialCardView(context.materialTheme())
  private val title = MaterialTextView(card.context).apply {
    gravity = Gravity.CENTER
    setTextAppearance(M.style.TextAppearance_Material3_TitleMedium)
  }
  private val poster = ImageView(card.context).apply { scaleType = ImageView.ScaleType.CENTER_CROP }
  private val movie = VideoView(card.context)
  private var clip: Uri? = null
  private var bound: Map<String, String>? = null
  var source: Map<String, String>? = null
  var label: String? = null
  var identifier: String? = null

  init {
    val inset = (PlatformLayout.cardContentInset * resources.displayMetrics.density).roundToInt()
    title.setPadding(inset, inset, inset, inset)
    title.setTextColor(MaterialColors.getColor(card, M.attr.colorOnSurface))
    card.addView(title, MATCH_PARENT, MATCH_PARENT)
    card.addView(poster, MATCH_PARENT, MATCH_PARENT)
    card.addView(movie, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT, Gravity.CENTER))
    movie.visibility = View.GONE
    movie.setOnCompletionListener { stop() }
    movie.setOnErrorListener { _, _, _ -> stop(); true }
    card.setOnClickListener {
      val uri = clip ?: return@setOnClickListener
      if (movie.visibility == View.VISIBLE) stop() else {
        movie.visibility = View.VISIBLE
        movie.setVideoURI(uri)
        movie.start()
      }
    }
    replace(card)
  }

  private fun stop() {
    movie.stopPlayback()
    movie.visibility = View.GONE
  }

  private fun local(key: String): Uri? =
    source?.get(key)?.let(Uri::parse)?.takeIf { it.scheme == "file" || it.scheme == "content" }

  fun update() {
    title.text = label
    card.contentDescription = label
    card.inputIdentifier(identifier)
    if (bound == source) return
    stop()
    bound = source
    clip = local("videoURI")
    card.isClickable = clip != null
    card.isFocusable = clip != null
    val image = source?.get("imageURI")?.let(Uri::parse)
    if (image?.scheme == "asset") {
      val picture = bundledPhoto(image) { context.assets.open(it) }
      if (picture == null) poster.setImageDrawable(null) else poster.setImageBitmap(picture)
    } else {
      val localImage = local("imageURI")
      if (localImage == null) poster.setImageDrawable(null) else poster.setImageURI(localImage)
    }
    title.visibility = if (poster.drawable == null) View.VISIBLE else View.GONE
    val expected = bound
    post { if (isAttachedToWindow && bound === expected) onPhotoReady(mapOf("ready" to true)) }
  }

  override fun onDetachedFromWindow() {
    stop()
    super.onDetachedFromWindow()
  }
}
