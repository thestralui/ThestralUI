package ui.thestral.presentation

// Older bridges only supplied the field and title. Don't add punctuation
// to an unnamed choice or repeat the placeholder when the field is empty.
internal fun pickerDescription(spoken: String?, label: String, title: String): String =
  spoken?.takeIf { it.isNotBlank() } ?: when {
    label.isBlank() || label == title -> title
    title.isBlank() -> label
    else -> "$label $title"
  }

internal inline fun stepperDescription(
  direction: Int, decrease: String?, increase: String?, resource: () -> String
): String = (if (direction < 0) decrease else increase)?.takeIf { it.isNotBlank() } ?: resource()

// A virtual id is a thumb index, not a position. In particular, two
// coincident thumbs must retain distinct names after a controlled edit.
internal fun thumbDescription(labels: List<String>, id: Int): String? =
  labels.getOrNull(id)?.takeIf { it.isNotBlank() }
