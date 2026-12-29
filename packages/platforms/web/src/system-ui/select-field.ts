export function selectField(host: unknown) {
  const view = (host as React.ComponentRef<'select'> | null)?.ownerDocument?.defaultView
  return view && host instanceof view.HTMLSelectElement ? host : null
}

export function restoreSelection(field: HTMLSelectElement, selected: readonly string[]) {
  for (const option of field.options) option.selected = selected.includes(option.value)
  return field.multiple
}

export function selectedLabel(field: HTMLSelectElement) {
  const labelled = Array.from(field.labels).some((label) => label !== field.parentElement)
  const text = labelled
    ? undefined
    : Array.from(field.selectedOptions, (option) => option.label).join(' ')
  return text || undefined
}

export function observeSelectedText(host: unknown) {
  const text = host as HTMLSpanElement | null
  if (!text) return
  const field = text.previousElementSibling as HTMLSelectElement
  const view = field.ownerDocument.defaultView!
  const style = view.getComputedStyle(field)
  if (field.size > 1 || style.whiteSpace !== 'nowrap') return

  // The collapsed field keeps its native chrome and input. The picker draws
  // its options separately, so indenting the single displayed value leaves
  // their labels visible while the adjacent text supplies the wrapping lines.
  const { textIndent } = field.style
  text.style.textIndent = style.textIndent
  field.style.textIndent = '100%'
  text.style.display = 'block'
  const update = () => {
    for (const property of [
      'font',
      'color',
      'direction',
      'letterSpacing',
      'textAlign',
      'textTransform',
      'padding',
      'borderWidth',
    ] as const) {
      text.style[property] = style[property]
    }
    text.style.lineHeight =
      style.lineHeight === 'normal' ? 'normal' : `max(1em, ${style.lineHeight})`
    text.textContent = field.selectedOptions[0]?.label ?? ''
  }
  const sizes = new view.ResizeObserver(update)
  sizes.observe(field)
  const options = new view.MutationObserver(update)
  options.observe(field, {
    attributes: true,
    childList: true,
    characterData: true,
    subtree: true,
  })
  const controller = new view.AbortController()
  const { signal } = controller
  field.addEventListener('input', update, { signal })
  field.form?.addEventListener('reset', () => queueMicrotask(update), { signal })
  update()
  return () => {
    controller.abort()
    sizes.disconnect()
    options.disconnect()
    field.style.textIndent = textIndent
  }
}

export function selectValue(field: HTMLSelectElement, multiple: boolean | undefined) {
  return multiple
    ? Array.from(field.selectedOptions, (option) => option.value)
    : field.value
}
