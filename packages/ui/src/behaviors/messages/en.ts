export const dialogMessages = {
  'dialog.close': 'Dialog Close',
}

export const alertDialogMessages = {
  'alertDialog.action': 'Confirm',
  'alertDialog.destructive': 'Delete',
  'alertDialog.cancel': 'Cancel',
  'alertDialog.ok': 'OK',
}

export const selectMessages = {
  'select.placeholder': 'Select an option',
  'select.valueSeparator': ', ',
}

export const popoverMessages = {
  'popover.close': 'Dismiss popover',
}

export const sheetMessages = {
  'sheet.close': 'Dismiss sheet',
  'sheet.handle': 'Adjust sheet position',
}

export const fieldMessages = {
  'field.required': 'Please fill out this field.',
}

export const checkboxMessages = {
  'checkbox.checked': 'Checked',
  'checkbox.unchecked': 'Unchecked',
  'checkbox.mixed': 'Partially checked',
}

export const sliderMessages = {
  'slider.minimum': 'Minimum',
  'slider.maximum': 'Maximum',
  'slider.value': 'Value {index} of {total}',
}

export const toastShortcutMessages = {
  'toast.shortcut': '{label} {shortcut}',
  'toast.alt': 'alt',
}

export const toastMessages = {
  'toast.region': 'Notifications',
  'toast.close': 'Close toast',
}

function englishCatalog() {
  return {
    'menu.open': 'Open',
    'menu.loading': 'Loading…',
    'menu.error': 'Unable to load menu.',
    'menu.copy': 'Copy',
    'menu.label': 'Menu',
    'menu.close': 'Dismiss menu',
    'anchor.error': 'Unable to open this link.',
    ...dialogMessages,
    ...alertDialogMessages,
    ...fieldMessages,
    'alert.dismiss': 'Dismiss',
    'badge.overflow': '99+',
    'breadcrumbs.label': 'Breadcrumbs',
    'breadcrumbs.overflow': 'Show more pages',
    'card.move': 'Move',
    'card.cancelMove': 'Cancel move',
    'card.dropHere': 'Drop here',
    'chip.remove': 'Remove {label}',
    'chip.removeTag': 'Remove tag',
    'skeleton.loading': 'Loading',
    ...toastShortcutMessages,
    ...checkboxMessages,
    ...selectMessages,
    ...popoverMessages,
    ...sheetMessages,
    ...sliderMessages,
    ...toastMessages,
    'chart.dataPoint': '{label} · {value}',
    'map.cluster': '{label} ({count})',
    'map.zoomIn': 'Zoom in',
    'map.zoomOut': 'Zoom out',
    'reader.back': 'Back',
    'reader.forward': 'Forward',
    'reader.loading': 'Loading…',
    'reader.error': 'Unable to load this page.',
    'reader.retry': 'Try again',
    'stepper.increase': '{label} +',
    'stepper.decrease': '{label} −',
    'stepper.increaseNative': '{label}, +',
    'stepper.decreaseNative': '{label}, −',
    'presentation.share': 'Share',
    'presentation.cancel': 'Cancel',
  }
}

const english = /* @__PURE__ */ englishCatalog()
export default english
