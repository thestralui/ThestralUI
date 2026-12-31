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
    'field.required': 'Please fill out this field.',
    'alert.dismiss': 'Dismiss',
    'badge.overflow': '99+',
    'breadcrumbs.label': 'Breadcrumbs',
    'breadcrumbs.overflow': 'Show more pages',
    'chip.remove': 'Remove {label}',
    'chip.removeTag': 'Remove tag',
    'skeleton.loading': 'Loading',
    'toast.shortcut': '{label} {shortcut}',
    'toast.alt': 'alt',
    'checkbox.checked': 'Checked',
    'checkbox.unchecked': 'Unchecked',
    'checkbox.mixed': 'Partially checked',
    ...selectMessages,
    ...popoverMessages,
    ...sheetMessages,
    'slider.minimum': 'Minimum',
    'slider.maximum': 'Maximum',
    'slider.value': 'Value {index} of {total}',
    'toast.region': 'Notifications',
    'toast.close': 'Close toast',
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
