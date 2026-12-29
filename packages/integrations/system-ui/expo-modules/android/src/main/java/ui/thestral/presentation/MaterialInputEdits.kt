package ui.thestral.presentation

/** Compare gestures to the last native edit until React applies the owner's next value. */
internal class MaterialInputEdits {
  private var current = ""
  private var controlled = ""
  private var inputID: String? = null

  fun reconcile(value: String, id: String? = null) {
    inputID = id
    controlled = value
    current = value
  }

  fun change(value: String, dialog: Boolean = false): Map<String, String>? {
    val previous = current
    if (previous == value) return null
    current = value
    return buildMap {
      inputID?.let { put("inputID", it) }
      put("value", value)
      put("previousValue", previous)
      // A second dialog can close before React acknowledges the first.
      // Keep its owner value separate from the last native edit.
      if (dialog) put("dialogValue", controlled)
    }
  }
}
