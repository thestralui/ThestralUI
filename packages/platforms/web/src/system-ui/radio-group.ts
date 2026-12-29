type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>

export function observeFieldsets(
  frame: unknown,
  setFieldsetDisabled: (disabled: boolean) => void
) {
  const view = (frame as Host | null)?.ownerDocument?.defaultView
  if (!view || !(frame instanceof view.HTMLElement)) return
  const fieldsets: HTMLFieldSetElement[] = []
  let ancestor = frame.closest('fieldset')
  while (ancestor) {
    fieldsets.push(ancestor)
    ancestor = ancestor.parentElement?.closest('fieldset') ?? null
  }
  const sync = () =>
    setFieldsetDisabled(
      fieldsets.some(
        (fieldset) =>
          fieldset.disabled && !fieldset.querySelector(':scope > legend')?.contains(frame)
      )
    )
  sync()
  const observer = new view.MutationObserver(sync)
  for (const fieldset of fieldsets)
    observer.observe(fieldset, { attributes: true, attributeFilter: ['disabled'] })
  return () => observer.disconnect()
}

export function focusRadio(frame: unknown) {
  const view = (frame as Host | null)?.ownerDocument?.defaultView
  if (!view || !(frame instanceof view.HTMLElement)) return
  const choices = frame.querySelectorAll<Host>(
    '[role="radio"]:not([aria-disabled="true"]):not(:disabled),input[type="radio"]:not(:disabled)'
  )
  const selected = Array.from(choices).find(
    (item) => item.getAttribute('aria-checked') === 'true' || item.matches(':checked')
  )
  ;(selected ?? choices[0])?.focus()
}
