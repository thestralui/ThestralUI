package ui.thestral.presentation

import android.content.Context
import android.view.Menu
import android.view.View
import androidx.appcompat.widget.PopupMenu
import androidx.core.view.MenuCompat
import androidx.core.view.MenuItemCompat

/** The input's Material context supplies the menu theme, including forced appearances. */
internal fun materialChoiceDropdown(
  themed: Context,
  anchor: View,
  config: InputConfiguration,
  choose: (String) -> Unit,
): PopupMenu = PopupMenu(themed, anchor).apply {
  MenuCompat.setGroupDividerEnabled(menu, true)
  config.options.forEachIndexed { index, option ->
    val group = option.group ?: Menu.NONE
    val item = menu.add(group, index + 1, index, option.label)
    option.groupLabel?.let { MenuItemCompat.setContentDescription(item, "$it, ${option.label}") }
    item.isEnabled = !option.disabled
    item.isCheckable = true
    item.isChecked = option.value == config.value
    item.setOnMenuItemClickListener {
      if (!config.disabled && !option.disabled) choose(option.value)
      true
    }
  }
  config.options.map { it.group ?: Menu.NONE }.distinct().forEach { menu.setGroupCheckable(it, true, true) }
}
